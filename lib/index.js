/**
 * dsh-media-studio — 纯净版 AI 绘图与视频插件（本地 ComfyUI / 云端 API）。
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  defaultStatePath, loadState, publicState, normalizeState,
  localStatus, localRefresh, localUpdate, setDefaultBackend,
  providerAdd, providerUpdate, providerRemove, providerSelectModel, providerRefreshModels,
  styleAdd, styleUpdate, styleRemove, styleActivate, listStyles,
  workflowAdd, workflowRemove, workflowList,
  generateMedia, resolveOutputDir
} from "./media/engine.js";

export const name = "media-studio";
export const inject = ["tools"];

// dsh-plugin-picker 会话级开关（contract v1）：关闭本插件时固定风格提示 section 返回空串。
const PICKER_GATE_KEY = Symbol.for("dsh-plugin-picker.gate.v1");
const PICKER_GATE_VERSION = 1;
const PICKER_PLUGIN_IDS = Object.freeze(["dsh-media-studio", "plugin-media", "media-studio"]);
function pickerAllowsPrompt(assembleContext) {
  let gate;
  try { gate = globalThis[PICKER_GATE_KEY]; } catch { return true; }
  if (gate === undefined || gate === null) return true;
  if (typeof gate !== "object" || gate.version !== PICKER_GATE_VERSION || typeof gate.isPluginEnabled !== "function") return false;
  try { return gate.isPluginEnabled(PICKER_PLUGIN_IDS, assembleContext) === true; } catch { return false; }
}

const SKILL_NAME = "media-studio";
const SKILL_DESCRIPTION = "纯净版 AI 绘图与视频（dsh-media-studio）：通过 media_generate 调本地 ComfyUI 或云端图像/视频 API；用 media_style 管理固定风格提示词，media_config 切换模型与平台，media_workflow 管理自定义本地 API 工作流。";
const SKILL_WHEN_TO_USE = "用户要画图、生成图片或视频、配图、做封面/设定图分镜，或提到 ComfyUI、云端生图/生视频 API、切换绘图模型、固定风格提示词时";
const SKILL_BODY_URL = new URL("../skills/media-studio/SKILL.md", import.meta.url);
const SKILL_RESOURCE_BASE = { kind: "directory", path: fileURLToPath(new URL("../skills/media-studio/", import.meta.url)) };
const SKILL_INVOCATION = { modelInvocable: true, userInvocable: true };
function stripFrontmatter(md) { const t = String(md); if (!t.startsWith("---")) return t; const e = t.indexOf("\n---", 3); return e === -1 ? t : t.slice(e + 4).replace(/^\s*\n/, ""); }
const skillProvider = {
  name: "media-studio",
  list: () => Promise.resolve([{ name: SKILL_NAME, description: SKILL_DESCRIPTION, whenToUse: SKILL_WHEN_TO_USE, invocation: SKILL_INVOCATION, source: "custom", provider: "media-studio", rank: 600, resourceBase: SKILL_RESOURCE_BASE, locator: SKILL_BODY_URL }]),
  async get() { return { name: SKILL_NAME, description: SKILL_DESCRIPTION, whenToUse: SKILL_WHEN_TO_USE, invocation: SKILL_INVOCATION, source: "custom", provider: "media-studio", resourceBase: SKILL_RESOURCE_BASE, content: stripFrontmatter(await readFile(SKILL_BODY_URL, "utf8")) }; }
};

function textBlock(text) { return [{ type: "text", text }]; }
function pretty(v) { try { return JSON.stringify(v, null, 2); } catch { return String(v); } }

function makeActionRunner(statePath) {
  return async function runAction(body, signal) {
    const action = String(body?.action || "");
    switch (action) {
      case "local_status": return await localStatus(loadState(statePath), signal);
      case "local_refresh": return await localRefresh(statePath, signal);
      case "local_save": return localUpdate(statePath, body);
      case "provider_add": return providerAdd(statePath, body.provider || body);
      case "provider_update": return providerUpdate(statePath, String(body.id || body.provider?.id || ""), body.patch || body);
      case "provider_remove": return providerRemove(statePath, String(body.id || ""));
      case "provider_select_model": return providerSelectModel(statePath, String(body.id || ""), String(body.model || ""));
      case "provider_refresh_models": return await providerRefreshModels(statePath, String(body.id || ""), signal);
      case "style_list": return listStyles(loadState(statePath));
      case "style_add": return styleAdd(statePath, { ...body, ...(body.style || {}) });
      case "style_update": return styleUpdate(statePath, String(body.id || ""), body.patch || body);
      case "style_remove": return styleRemove(statePath, String(body.id || ""));
      case "style_activate": return styleActivate(statePath, String(body.id || ""));
      case "workflow_list": return { workflows: workflowList(loadState(statePath)) };
      case "workflow_add": return workflowAdd(statePath, body.workflow || body);
      case "workflow_remove": return workflowRemove(statePath, String(body.id || ""));
      case "default_set": setDefaultBackend(statePath, String(body.kind || ""), String(body.target || "")); return { ok: true };
      case "state": { const st = loadState(statePath); return { state: publicState(st), status: await localStatus(st, signal) }; }
      default: throw new Error("未知 action：" + action);
    }
  };
}

async function readJsonBody(req, limit = 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) throw new Error("请求体过大"); chunks.push(chunk); }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
function isLoopback(req) { const a = req?.socket?.remoteAddress || ""; return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1"; }
function writeJson(res, status, value) { res.statusCode = status; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(value)); }

export function apply(ctx, config = {}) {
  const statePath = typeof config.statePath === "string" && config.statePath.trim() ? config.statePath.trim() : defaultStatePath();
  const runAction = makeActionRunner(statePath);

  ctx.tools.register({
    name: "media_generate",
    description: "生成图片或视频。本地默认走 ComfyUI 的当前 checkpoint 通用文生图链路（也可用 media_workflow 指定的 API 工作流）；云端走所选平台与模型。生成前会自动套用当前激活的固定风格提示词（可用 styleId 指定其他风格，或 \"none\" 跳过）。返回保存到本地的文件绝对路径。",
    parameters: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["image", "video"], description: "生成类型；省略为 image。" },
        prompt: { type: "string", description: "画面/视频描述。" },
        negative: { type: "string", description: "负向提示词（可选）。" },
        provider: { type: "string", description: "平台 ID 或 local；省略用该类型的默认后端（默认 local）。" },
        workflowId: { type: "string", description: "本地 ComfyUI 自定义 API 工作流 ID（media_workflow）。" },
        styleId: { type: "string", description: "固定风格提示词集 ID；省略用当前激活风格；\"none\" 跳过风格。" },
        seed: { type: "integer", description: "随机种子；省略随机。" },
        width: { type: "integer" },
        height: { type: "integer" },
        steps: { type: "integer" },
        cfg: { type: "number" },
        sampler: { type: "string" },
        scheduler: { type: "string" },
        duration: { type: "number", description: "视频时长（秒，传给云端/工作流模板的 {{duration}}）。" },
        image: { type: "string", description: "输入图片路径（图生图/视频参考图，可选）。" },
        outputDir: { type: "string", description: "保存目录；省略为工作区 media-output/<日期>/。" },
        filenamePrefix: { type: "string" }
      },
      required: ["prompt"],
      additionalProperties: false
    },
    output: { schema: { type: "object", additionalProperties: true }, render: (_a, v) => textBlock(`已生成 ${v.kind}（后端 ${v.backend}${v.providerName ? " / " + v.providerName : ""}${v.model ? " / " + v.model : ""}，风格 ${v.style?.name || "无"}，seed ${v.seed}）\n` + (v.files || []).map((f) => "- " + f).join("\n") + `\n保存目录：${v.outputDir}`) },
    async execute(args, exec) {
      const cwd = exec?.agent?.session?.header?.cwd ?? process.cwd();
      const outputDir = resolveOutputDir(args.outputDir, cwd, "media-output");
      return await generateMedia(statePath, { ...args, outputDir, filenamePrefix: args.filenamePrefix || `media-${args.kind || "image"}` }, exec?.signal);
    }
  });

  ctx.tools.register({
    name: "media_style",
    description: "管理固定风格提示词集（类似词表）：list 列出；add/update/delete 增删改；use 设置当前激活风格（空字符串/\"none\" 取消）。激活后 media_generate 会自动把它套在每个 prompt 上。style.prompt 可包含 {{prompt}} 占位符决定拼接位置；不含时作为前缀。",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "add", "update", "delete", "use"] },
        id: { type: "string", description: "风格 ID（update/delete/use 用）或 use 传空字符串取消激活。" },
        name: { type: "string" }, prompt: { type: "string", description: "固定风格正向提示词；可含 {{prompt}}。" }, negative: { type: "string" }, note: { type: "string" },
        enabled: { type: "boolean" }, activate: { type: "boolean", description: "add 时是否立即激活。" }
      },
      required: ["action"],
      additionalProperties: false
    },
    output: { schema: { type: "object", additionalProperties: true }, render: (_a, v) => textBlock(pretty(v)) },
    async execute(args) {
      const action = args.action;
      if (action === "list") return { ...listStyles(loadState(statePath)), usage: "media_generate 会自动套用激活的风格；可用 styleId 指定其他风格或 none。" };
      if (action === "add") return styleAdd(statePath, args);
      if (action === "update") return styleUpdate(statePath, String(args.id || ""), args);
      if (action === "delete") return styleRemove(statePath, String(args.id || ""));
      if (action === "use") return styleActivate(statePath, args.id === "none" ? "" : String(args.id || ""));
      throw new Error("不支持的 action");
    }
  });

  ctx.tools.register({
    name: "media_config",
    description: "管理本地 ComfyUI 与云端平台配置：state 查看全部状态；local_status/local_refresh/local_save 管理本地地址、发现并切换模型、保存默认参数；provider_add/update/remove/select_model/refresh_models 管理云端平台与切换生成模型；default_set 设置 image/video 的默认后端。provider 的协议：openai-images（图片，POST /images/generations）或 async-task（提交-轮询，图片或视频）。",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["state", "local_status", "local_refresh", "local_save", "provider_add", "provider_update", "provider_remove", "provider_select_model", "provider_refresh_models", "default_set"] },
        id: { type: "string", description: "平台 ID（provider_* 需要）。" },
        model: { type: "string", description: "模型 ID（local_save / provider_select_model / provider_add/update）。" },
        modelKind: { type: "string", enum: ["checkpoint", "unet"] },
        baseUrl: { type: "string" }, apiKey: { type: "string" }, kind: { type: "string", enum: ["image", "video"] },
        name: { type: "string" }, protocol: { type: "string", enum: ["openai-images", "async-task"] },
        models: { type: "array", items: { type: "string" } }, extra: { type: "object", additionalProperties: true },
        params: { type: "object", additionalProperties: true, description: "local_save 用：steps/cfg/sampler/scheduler/width/height" },
        target: { type: "string", description: "default_set 用：local 或平台 ID。" },
        provider: { type: "object", additionalProperties: true, description: "provider_add 可传完整 platform 对象。" },
        patch: { type: "object", additionalProperties: true, description: "provider_update 的改动字段；provider_update 传空字符串 apiKey 不会清空，清空传 clearApiKey:true。" }
      },
      required: ["action"],
      additionalProperties: false
    },
    output: { schema: { type: "object", additionalProperties: true }, render: (_a, v) => textBlock(pretty(v)) },
    async execute(args, exec) {
      if (args.action === "provider_add") return providerAdd(statePath, args.provider || args);
      if (args.action === "provider_update") return providerUpdate(statePath, String(args.id || ""), args.patch || args);
      const body = { ...args }; delete body.action;
      return await runAction({ ...body, action: args.action }, exec?.signal);
    }
  });

  ctx.tools.register({
    name: "media_workflow",
    description: "管理本地 ComfyUI 自定义 API 格式工作流（不内置任何工作流）：list/add/remove。graph 必须是 API 格式节点对象；可用占位符 {{prompt}} {{negative}} {{seed}} {{steps}} {{cfg}} {{sampler}} {{scheduler}} {{width}} {{height}} {{model}} {{duration}} {{image}} {{filenamePrefix}}。本地视频生成必须通过自定义工作流。",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["list", "add", "remove"] },
        id: { type: "string" }, name: { type: "string" }, kind: { type: "string", enum: ["image", "video"] },
        graph: { type: "object", additionalProperties: true, description: "ComfyUI API 格式工作流对象；也可传 JSON 字符串。" },
        note: { type: "string" }
      },
      required: ["action"],
      additionalProperties: false
    },
    output: { schema: { type: "object", additionalProperties: true }, render: (_a, v) => textBlock(pretty(v)) },
    async execute(args) {
      if (args.action === "list") return { workflows: workflowList(loadState(statePath)) };
      if (args.action === "add") return workflowAdd(statePath, args);
      if (args.action === "remove") return workflowRemove(statePath, String(args.id || ""));
      throw new Error("不支持的 action");
    }
  });

  try {
    ctx.inject(["webServer"], (wctx) => {
      const registerRoute = wctx?.webServer?.register;
      if (typeof registerRoute !== "function") return;
      const mount = () => {
        const unsubs = [];
        const getRoute = { kind: "exact", path: "/api/dsh-media-studio/state", handler: async (req, res) => {
          if (!isLoopback(req)) return writeJson(res, 403, { error: "forbidden: loopback-only" });
          if ((req.method || "GET") !== "GET") return writeJson(res, 405, { error: "method not allowed" });
          try { const st = loadState(statePath); writeJson(res, 200, { ok: true, state: publicState(st), status: await localStatus(st), statePath }); } catch (e) { writeJson(res, 500, { ok: false, error: String(e?.message ?? e) }); }
        } };
        const postRoute = { kind: "exact", path: "/api/dsh-media-studio/action", handler: async (req, res) => {
          if (!isLoopback(req)) return writeJson(res, 403, { error: "forbidden: loopback-only" });
          if ((req.method || "GET") !== "POST") return writeJson(res, 405, { error: "method not allowed" });
          try { const body = await readJsonBody(req); const result = await runAction(body); const st = loadState(statePath); writeJson(res, 200, { ok: true, result, state: publicState(st), status: await localStatus(st) }); } catch (e) { writeJson(res, 400, { ok: false, error: String(e?.message ?? e) }); }
        } };
        try { unsubs.push(registerRoute.call(wctx.webServer, getRoute)); unsubs.push(registerRoute.call(wctx.webServer, postRoute)); } catch (e) { for (const fn of unsubs) try { fn?.(); } catch {} throw e; }
        return () => { for (const fn of unsubs) try { typeof fn === "function" && fn(); } catch {} };
      };
      if (typeof wctx.effect === "function") wctx.effect(mount, "dsh-media-studio: routes"); else mount();
    });
  } catch { /* headless: tools only */ }

  if (ctx && typeof ctx.inject === "function") {
    ctx.inject(["systemPrompt"], (sctx) => {
      if (!sctx || !sctx.systemPrompt || typeof sctx.systemPrompt.section !== "function") return;
      try {
        sctx.systemPrompt.section({
          name: "media-studio-style",
          order: 154,
          text: (assembleContext) => {
            try {
              if (!pickerAllowsPrompt(assembleContext)) return "";
              const st = loadState(statePath);
              const style = st.styles.find((x) => x.id === st.activeStyleId && x.enabled !== false);
              if (!style) return "";
              const lines = ["【固定风格提示词】当前激活的固定风格，给文章配图/生成图片时必须遵守："];
              lines.push("正向：" + style.prompt);
              if (style.negative) lines.push("固定负面：" + style.negative);
              lines.push("生成时 media_generate 会自动套用；可用 styleId 指定其他风格或 none 跳过。");
              return lines.join("\n");
            } catch { return ""; }
          }
        });
      } catch { /* systemPrompt section optional */ }
    });
  }
  if (ctx && typeof ctx.inject === "function") {
    ctx.inject(["skills"], (sctx) => {
      if (!sctx || !sctx.skills || typeof sctx.skills.registerProvider !== "function") return;
      try { sctx.skills.registerProvider(() => skillProvider); } catch (e) { console.warn("[dsh-media-studio] skill provider failed:", e?.message ?? e); }
    });
  }
}
