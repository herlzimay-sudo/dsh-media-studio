window.__ModuleLoader__.load({
id: "dsh-media-studio",
factory(require) {
  const React = require("react");
  const h = React.createElement;
  const { useState, useEffect } = React;
  const PANEL_ID = "dsh-media-studio";
  const API_STATE = "/api/dsh-media-studio/state";
  const API_ACTION = "/api/dsh-media-studio/action";

  async function getState() {
    const r = await fetch(API_STATE, { headers: { accept: "application/json" } });
    const j = await r.json(); if (!r.ok || j.ok === false) throw new Error(j.error || ("HTTP " + r.status)); return j;
  }
  async function postAction(body) {
    const r = await fetch(API_ACTION, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json(); if (!r.ok || j.ok === false) throw new Error(j.error || ("HTTP " + r.status)); return j;
  }

  const CSS = `
  .dmsRoot{height:100%;overflow:auto;padding:20px 24px 60px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:13px;line-height:1.55;box-sizing:border-box}
  .dmsHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
  .dmsTitle{font-size:20px;font-weight:700;margin:0}
  .dmsSub{color:var(--dsw-alias-label-tertiary);font-size:12px;margin:0 0 16px}
  .dmsTabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}
  .dmsTab{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:10px;padding:6px 14px;cursor:pointer;font-size:13px}
  .dmsTab[data-active]{background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary-foreground);border-color:transparent;font-weight:600}
  .dmsCard{border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);padding:16px;margin-bottom:14px}
  .dmsCardHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
  .dmsCardTitle{font-weight:700;font-size:14px}
  .dmsLabel{display:block;font-size:12px;color:var(--dsw-alias-label-secondary);margin:10px 0 4px}
  .dmsInput,.dmsSelect,.dmsArea{width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);padding:7px 9px;font-size:12px;font-family:inherit}
  .dmsArea{min-height:70px;resize:vertical}
  .dmsRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
  .dmsGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
  .dmsBtn{border:1px solid var(--dsw-alias-border-l2);border-radius:9px;padding:6px 12px;font-size:12px;cursor:pointer;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
  .dmsBtnPrimary{background:var(--dsw-alias-state-business-primary);border-color:transparent;color:var(--dsw-alias-label-primary-foreground);font-weight:600}
  .dmsBtnDanger{color:var(--dsw-alias-label-error)}
  .dmsTag{display:inline-flex;align-items:center;border-radius:999px;padding:1px 8px;font-size:11px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-secondary)}
  .dmsBadgeOk{background:var(--dsw-alias-state-success-tertiary);color:var(--dsw-alias-state-success-primary)}
  .dmsBadgeBad{background:var(--dsw-alias-state-danger-tertiary);color:var(--dsw-alias-state-error-primary)}
  .dmsMuted{color:var(--dsw-alias-label-tertiary);font-size:12px}
  .dmsErr{color:var(--dsw-alias-label-error);font-size:12px;margin-top:8px;white-space:pre-wrap;word-break:break-word}
  .dmsOk{color:var(--dsw-alias-state-success-primary);font-size:12px;margin-top:8px;white-space:pre-wrap}
  .dmsStyleRow{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .dmsProvider{border:1px dashed var(--dsw-alias-border-l3);border-radius:12px;padding:12px;margin-top:10px}
  .dmsList{margin:6px 0 0;padding-left:18px}
  `;

  function Tag(props) { return h("span", { className: "dmsTag " + (props.ok ? "dmsBadgeOk" : props.bad ? "dmsBadgeBad" : "") }, props.children); }
  function Btn(props) { return h("button", { type: "button", className: "dmsBtn " + (props.primary ? "dmsBtnPrimary " : "") + (props.danger ? "dmsBtnDanger " : ""), disabled: props.disabled, onClick: props.onClick }, props.children); }
  function Field(props) { return h("div", { style: props.style }, h("label", { className: "dmsLabel" }, props.label), props.children); }

  function LocalSection(props) {
    const { state, status, run, busy } = props;
    const loc = state.local;
    const [baseUrl, setBaseUrl] = useState(loc.baseUrl || "");
    const [model, setModel] = useState(loc.model || "");
    const [kind, setKind] = useState(loc.modelKind || "checkpoint");
    const [params, setParams] = useState(loc.params || {});
    useEffect(() => { setBaseUrl(loc.baseUrl || ""); setModel(loc.model || ""); setKind(loc.modelKind || "checkpoint"); setParams(loc.params || {}); }, [loc.baseUrl, loc.model, loc.modelKind, JSON.stringify(loc.params)]);
    const list = kind === "unet" ? (loc.available?.unets || []) : (loc.available?.checkpoints || []);
    const setP = (k, v) => setParams(Object.assign({}, params, { [k]: v }));
    return h("div", null,
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "本地 ComfyUI API"), status?.online ? h(Tag, { ok: true }, "在线" + (status.comfyuiVersion ? " v" + status.comfyuiVersion : "")) : h(Tag, { bad: true }, "离线")),
        h(Field, { label: "服务地址（例如 http://127.0.0.1:8188）" }, h("input", { className: "dmsInput", value: baseUrl, onChange: (e) => setBaseUrl(e.target.value) })),
        h("div", { className: "dmsRow" },
          h(Btn, { primary: true, disabled: busy, onClick: () => run({ action: "local_save", baseUrl }).then(() => run({ action: "local_refresh" })) }, "保存并连接/刷新模型"),
          h(Btn, { disabled: busy, onClick: () => run({ action: "local_refresh" }) }, "刷新模型列表")),
        status && !status.online ? h("div", { className: "dmsMuted", style: { marginTop: 8 } }, "本地服务未连接：" + (status.error || "")) : null,
        h("div", { className: "dmsGrid" },
          h(Field, { label: "模型类型" }, h("select", { className: "dmsSelect", value: kind, onChange: (e) => setKind(e.target.value) }, h("option", { value: "checkpoint" }, "checkpoint（自动文生图）"), h("option", { value: "unet" }, "unet（仅自定义工作流）"))),
          h(Field, { label: "当前模型" }, h("select", { className: "dmsSelect", value: model, onChange: (e) => setModel(e.target.value) }, h("option", { value: "" }, list.length ? "请选择…" : "（先刷新模型列表）"), list.map((m) => h("option", { key: m, value: m }, m))))),
        list.length ? h("div", { className: "dmsMuted", style: { marginTop: 6 } }, `发现 ${list.length} 个模型` + (kind === "checkpoint" ? `，LoRA ${(loc.available?.loras || []).length} 个` : "")) : h("div", { className: "dmsMuted", style: { marginTop: 6 } }, "先连接本地服务并刷新模型列表。"),
        h("div", { className: "dmsLabel" }, "默认采样参数（comfy_draw 自动链 / 同名占位符）"),
        h("div", { className: "dmsGrid" },
          ["steps", "cfg", "sampler", "scheduler", "width", "height"].map((k) => h(Field, { key: k, label: k }, h("input", { className: "dmsInput", value: params[k] ?? "", onChange: (e) => setP(k, k === "steps" || k === "width" || k === "height" ? Number(e.target.value) : k === "cfg" ? Number(e.target.value) : e.target.value) })))),
        h("div", { className: "dmsRow" }, h(Btn, { primary: true, disabled: busy || !model, onClick: () => run({ action: "local_save", baseUrl, model, modelKind: kind, params }) }, "保存所选模型与参数")),
        h("div", { className: "dmsMuted", style: { marginTop: 8 } }, "纯净版只在本地用当前 checkpoint 走通用文生图链路（无内置提示词/预设）；视频或特殊链路请在「工作流」里导入自己的 API 格式 JSON，用 {{prompt}} 等占位符。"),
      )
    );
  }

  function CloudSection(props) {
    const { state, run, busy } = props;
    const [form, setForm] = useState({ name: "", kind: "image", protocol: "openai-images", baseUrl: "", apiKey: "", model: "" });
    const [extraText, setExtraText] = useState("");
    const [edits, setEdits] = useState({});
    const set = (k, v) => setForm(Object.assign({}, form, { [k]: v }));
    const editOf = (p) => edits[p.id] || { baseUrl: p.baseUrl || "", apiKey: "", model: p.model || "" };
    const setEdit = (id, patch) => setEdits(Object.assign({}, edits, { [id]: Object.assign({}, editOf({ id, baseUrl: state.providers.find((x) => x.id === id)?.baseUrl }), patch) }));
    async function addProvider() {
      let extra = {}; if (extraText.trim()) { try { extra = JSON.parse(extraText); } catch (e) { alert("extra JSON 不合法：" + e.message); return; } }
      await run({ action: "provider_add", provider: Object.assign({}, form, { extra }) });
      setForm({ name: "", kind: "image", protocol: "openai-images", baseUrl: "", apiKey: "", model: "" }); setExtraText("");
    }
    function renderProvider(p) {
      const ed = editOf(p);
      const isDefault = state.defaults[p.kind] === p.id;
      return h("div", { key: p.id, className: "dmsProvider" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, p.name + "  "), h("span", null, h(Tag, null, p.kind === "image" ? "图片" : "视频"), " ", h(Tag, null, p.protocol), " ", isDefault ? h(Tag, { ok: true }, "默认") : null)),
        h("div", { className: "dmsGrid" },
          h(Field, { label: "当前模型（可切换）" }, h("select", { className: "dmsSelect", value: p.model || "", onChange: (e) => run({ action: "provider_select_model", id: p.id, model: e.target.value }) }, h("option", { value: "" }, "请选择模型…"), (p.models || []).map((m) => h("option", { key: m, value: m }, m)))),
          h(Field, { label: "手动添加模型 ID" }, h("input", { className: "dmsInput", placeholder: "回车加入", onKeyDown: (e) => { if (e.key === "Enter" && e.target.value.trim()) { run({ action: "provider_select_model", id: p.id, model: e.target.value.trim() }); e.target.value = ""; } } }))),
        p.protocol === "async-task" && !p.extra?.submitUrl ? h("div", { className: "dmsMuted", style: { marginTop: 6 } }, "async-task 需要在 extra 里配置 submitUrl / submitBody / taskIdPath / pollUrl / statusPath / successValues / resultPath（见 README）。") : null,
        h("div", { className: "dmsRow" },
          h(Btn, { disabled: busy, onClick: () => run({ action: "provider_refresh_models", id: p.id }) }, "刷新模型列表"),
          h(Btn, { disabled: busy || isDefault, onClick: () => run({ action: "default_set", kind: p.kind, target: p.id }) }, "设为默认"),
          h(Btn, { danger: true, disabled: busy, onClick: () => run({ action: "provider_remove", id: p.id }) }, "删除"),
          state.defaults[p.kind] !== "local" && state.defaults[p.kind] !== p.id ? h(Btn, { onClick: () => run({ action: "default_set", kind: p.kind, target: "local" }) }, "默认改回本地") : null),
        h("div", { className: "dmsGrid" },
          h(Field, { label: "服务地址 baseUrl" }, h("input", { className: "dmsInput", value: ed.baseUrl || "", onChange: (e) => setEdit(p.id, { baseUrl: e.target.value }) })),
          h(Field, { label: "API Key（留空=不修改）" }, h("input", { className: "dmsInput", type: "password", value: ed.apiKey || "", onChange: (e) => setEdit(p.id, { apiKey: e.target.value }), placeholder: p.hasApiKey ? "已设置，输入新 Key 可替换" : "未设置" }))),
        h("div", { className: "dmsRow" }, h(Btn, { disabled: busy, onClick: () => run({ action: "provider_update", id: p.id, patch: { baseUrl: ed.baseUrl, apiKey: ed.apiKey || undefined, model: ed.model || undefined } }) }, "保存平台设置")),
      );
    }
    return h("div", null,
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "云端平台与模型"), h("span", { className: "dmsMuted" }, "每个平台可独立切换当前模型；默认后端：图片=" + (state.defaults.image === "local" ? "本地" : state.defaults.image) + "，视频=" + (state.defaults.video === "local" ? "本地" : state.defaults.video))),
        (state.providers || []).length === 0 ? h("div", { className: "dmsMuted" }, "还没有云端平台。下面添加一个，例如 OpenAI 兼容的图片 API。") : state.providers.map(renderProvider),
      ),
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "添加云端平台")),
        h("div", { className: "dmsGrid" },
          h(Field, { label: "名称" }, h("input", { className: "dmsInput", value: form.name, onChange: (e) => set("name", e.target.value) })),
          h(Field, { label: "类型" }, h("select", { className: "dmsSelect", value: form.kind, onChange: (e) => set("kind", e.target.value) }, h("option", { value: "image" }, "image"), h("option", { value: "video" }, "video"))),
          h(Field, { label: "协议" }, h("select", { className: "dmsSelect", value: form.protocol, onChange: (e) => set("protocol", e.target.value) }, h("option", { value: "openai-images" }, "openai-images（图片，同步）"), h("option", { value: "async-task" }, "async-task（提交-轮询，图片/视频）"))),
          h(Field, { label: "baseUrl" }, h("input", { className: "dmsInput", value: form.baseUrl, placeholder: "https://api.example.com/v1", onChange: (e) => set("baseUrl", e.target.value) })),
          h(Field, { label: "API Key" }, h("input", { className: "dmsInput", type: "password", value: form.apiKey, onChange: (e) => set("apiKey", e.target.value) })),
          h(Field, { label: "模型 ID" }, h("input", { className: "dmsInput", value: form.model, onChange: (e) => set("model", e.target.value) }))),
        h(Field, { label: "extra（JSON，可选；图片：endpoint/body/negativeField/includeSize；async-task：submitUrl/submitBody/taskIdPath/pollUrl/statusPath/successValues/failValues/resultPath/resultType/modelsUrl 等）" }, h("textarea", { className: "dmsArea", value: extraText, onChange: (e) => setExtraText(e.target.value), placeholder: "{\"submitUrl\":\"/v1/generate\"}" })),
        h("div", { className: "dmsRow" }, h(Btn, { primary: true, disabled: busy || !form.name || !form.baseUrl, onClick: addProvider }, "添加平台")),
      )
    );
  }

  function StyleSection(props) {
    const { state, run, busy } = props;
    const [form, setForm] = useState({ name: "", prompt: "", negative: "", note: "" });
    const [edits, setEdits] = useState({});
    const set = (k, v) => setForm(Object.assign({}, form, { [k]: v }));
    const editOf = (s) => edits[s.id] || { name: s.name, prompt: s.prompt, negative: s.negative, note: s.note };
    const setEdit = (id, patch) => setEdits(Object.assign({}, edits, { [id]: Object.assign({}, editOf(state.styles.find((x) => x.id === id)), patch) }));
    return h("div", null,
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "固定风格提示词集"), h("span", { className: "dmsMuted" }, "激活后 media_generate 自动套用；也可在调用时用 styleId 指定或 none 跳过")),
        (state.styles || []).length === 0 ? h("div", { className: "dmsMuted" }, "还没有风格提示词。添加一套固定风格（例如画风前缀 + 固定负面词）。") : null,
        (state.styles || []).map((s) => {
          const ed = editOf(s); const active = state.activeStyleId === s.id;
          return h("div", { key: s.id, className: "dmsProvider" },
            h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, s.name), h("span", null, active ? h(Tag, { ok: true }, "当前激活") : null, " ", s.enabled === false ? h(Tag, { bad: true }, "已禁用") : null)),
            h("div", { className: "dmsGrid" }, h(Field, { label: "名称" }, h("input", { className: "dmsInput", value: ed.name, onChange: (e) => setEdit(s.id, { name: e.target.value }) }))),
            h(Field, { label: "正向风格提示词（可含 {{prompt}}；不含则作为前缀）" }, h("textarea", { className: "dmsArea", value: ed.prompt, onChange: (e) => setEdit(s.id, { prompt: e.target.value }) })),
            h(Field, { label: "固定负面提示词" }, h("textarea", { className: "dmsArea", value: ed.negative, onChange: (e) => setEdit(s.id, { negative: e.target.value }) })),
            h(Field, { label: "备注" }, h("input", { className: "dmsInput", value: ed.note, onChange: (e) => setEdit(s.id, { note: e.target.value }) })),
            h("div", { className: "dmsRow" },
              h(Btn, { primary: true, disabled: busy, onClick: () => run({ action: "style_update", id: s.id, patch: ed }).then(() => setEdits(Object.assign({}, edits, { [s.id]: undefined }))) }, "保存"),
              active ? h(Btn, { disabled: busy, onClick: () => run({ action: "style_activate", id: "" }) }, "取消激活") : h(Btn, { disabled: busy, onClick: () => run({ action: "style_activate", id: s.id }) }, "激活"),
              h(Btn, { danger: true, disabled: busy, onClick: () => run({ action: "style_remove", id: s.id }) }, "删除")),
          );
        }),
      ),
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "添加风格")),
        h("div", { className: "dmsGrid" }, h(Field, { label: "名称" }, h("input", { className: "dmsInput", value: form.name, onChange: (e) => set("name", e.target.value) }))),
        h(Field, { label: "正向风格提示词" }, h("textarea", { className: "dmsArea", value: form.prompt, onChange: (e) => set("prompt", e.target.value), placeholder: "例如：studio ghibli style, soft pastel colors, {{prompt}}" })),
        h(Field, { label: "固定负面提示词" }, h("textarea", { className: "dmsArea", value: form.negative, onChange: (e) => set("negative", e.target.value) })),
        h("div", { className: "dmsRow" }, h(Btn, { primary: true, disabled: busy || (!form.prompt.trim() && !form.negative.trim()), onClick: () => run({ action: "style_add", style: form, activate: true }).then(() => setForm({ name: "", prompt: "", negative: "", note: "" })) }, "添加并激活")),
      )
    );
  }

  function WorkflowSection(props) {
    const { state, run, busy } = props;
    const [form, setForm] = useState({ name: "", kind: "image", graph: "" });
    const set = (k, v) => setForm(Object.assign({}, form, { [k]: v }));
    return h("div", null,
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "本地自定义 API 工作流"), h("span", { className: "dmsMuted" }, "纯净版不内置任何工作流")),
        (state.workflows || []).length === 0 ? h("div", { className: "dmsMuted" }, "在 ComfyUI 里导出 API 格式 JSON，把提示词/种子等改成 {{prompt}}、{{seed}} 等占位符后粘贴到下面。") : null,
        (state.workflows || []).map((w) => h("div", { key: w.id, className: "dmsProvider" },
          h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, w.name), h("span", null, h(Tag, null, w.kind === "video" ? "视频" : "图片"), " ", h("span", { className: "dmsMuted" }, w.id))),
          w.note ? h("div", { className: "dmsMuted" }, w.note) : null,
          h("div", { className: "dmsRow" }, h(Btn, { danger: true, disabled: busy, onClick: () => run({ action: "workflow_remove", id: w.id }) }, "删除")),
        )),
      ),
      h("div", { className: "dmsCard" },
        h("div", { className: "dmsCardHead" }, h("span", { className: "dmsCardTitle" }, "添加工作流")),
        h("div", { className: "dmsGrid" },
          h(Field, { label: "名称" }, h("input", { className: "dmsInput", value: form.name, onChange: (e) => set("name", e.target.value) })),
          h(Field, { label: "类型" }, h("select", { className: "dmsSelect", value: form.kind, onChange: (e) => set("kind", e.target.value) }, h("option", { value: "image" }, "image"), h("option", { value: "video" }, "video")))),
        h(Field, { label: "API 格式工作流 JSON（对象）；占位符：{{prompt}} {{negative}} {{seed}} {{steps}} {{cfg}} {{sampler}} {{scheduler}} {{width}} {{height}} {{model}} {{duration}} {{image}} {{filenamePrefix}}" }, h("textarea", { className: "dmsArea", style: { minHeight: 140, fontFamily: "monospace" }, value: form.graph, onChange: (e) => set("graph", e.target.value), placeholder: "{\"1\":{\"class_type\":\"CheckpointLoaderSimple\",\"inputs\":{\"ckpt_name\":\"{{model}}\"}}, ...}" })),
        h("div", { className: "dmsRow" }, h(Btn, { primary: true, disabled: busy || !form.name || !form.graph.trim(), onClick: async () => { try { const g = JSON.parse(form.graph); await run({ action: "workflow_add", workflow: { name: form.name, kind: form.kind, graph: g } }); setForm({ name: "", kind: "image", graph: "" }); } catch (e) { alert("JSON 不合法：" + e.message); } } }, "添加工作流")),
      )
    );
  }

  function MediaPanel() {
    const [snap, setSnap] = useState({ state: null, status: null });
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");
    const [okMsg, setOkMsg] = useState("");
    const [tab, setTab] = useState("local");
    async function refresh() {
      try { const j = await getState(); setSnap({ state: j.state, status: j.status }); setErr(""); } catch (e) { setErr(String(e.message || e)); } finally { setLoading(false); }
    }
    useEffect(() => { refresh(); }, []);
    async function run(body) {
      setBusy(true); setErr(""); setOkMsg("");
      try { const j = await postAction(body); setSnap({ state: j.state, status: j.status }); setOkMsg("已更新"); return j; }
      catch (e) { setErr(String(e.message || e)); return null; }
      finally { setBusy(false); }
    }
    if (loading) return h("div", { className: "dmsRoot" }, h("style", null, CSS), h("div", { className: "dmsMuted" }, "加载中…"));
    if (!snap.state) return h("div", { className: "dmsRoot" }, h("style", null, CSS), h("div", { className: "dmsErr" }, err || "无法读取状态"));
    const tabs = [ ["local", "本地 API"], ["cloud", "云端平台"], ["styles", "固定风格"], ["workflows", "工作流"] ];
    return h("div", { className: "dmsRoot" },
      h("style", null, CSS),
      h("div", { className: "dmsHead" }, h("h1", { className: "dmsTitle" }, "AI 绘图与视频（纯净版）"), h(Btn, { disabled: busy, onClick: refresh }, "刷新")),
      h("p", { className: "dmsSub" }, "本地 ComfyUI 或云端图像/视频生成 API 的统一入口；模型管理与切换、固定风格提示词都在这里。"),
      h("div", { className: "dmsTabs" }, tabs.map(([k, label]) => h("button", { key: k, type: "button", className: "dmsTab", "data-active": tab === k ? "1" : undefined, onClick: () => setTab(k) }, label))),
      err ? h("div", { className: "dmsErr" }, err) : null,
      okMsg ? h("div", { className: "dmsOk" }, okMsg) : null,
      tab === "local" ? h(LocalSection, { state: snap.state, status: snap.status, run, busy }) : null,
      tab === "cloud" ? h(CloudSection, { state: snap.state, run, busy }) : null,
      tab === "styles" ? h(StyleSection, { state: snap.state, run, busy }) : null,
      tab === "workflows" ? h(WorkflowSection, { state: snap.state, run, busy }) : null,
    );
  }

  function SidebarIcon(props) {
    const size = typeof props.size === "number" && props.size > 0 ? props.size : 16;
    return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
      h("rect", { x: 3, y: 4, width: 18, height: 13, rx: 2.5 }),
      h("circle", { cx: 8.5, cy: 9, r: 1.5 }),
      h("path", { d: "M5 15l4-4 3 3 2.5-2.5L19 15" }),
      h("path", { d: "M12 20v2M8 22h8" }));
  }

  function registerPanel(ctx, disposers) {
    let slots = ctx?.slots; if (!slots || typeof slots.inject !== "function") return false;
    const has = (n) => { try { return typeof slots.specDynamic === "function" ? !!slots.specDynamic(n) : typeof slots.spec === "function" ? !!slots.spec(n) : false; } catch { return false; } };
    if (!has("sidebar.panellist") || !has("main")) return false;
    try {
      const layout = (() => { try { return ctx.get ? ctx.get("layout") : ctx.layout; } catch { return null; } })();
      const onClose = layout && typeof layout.selectPanel === "function" ? () => { try { layout.selectPanel(null); } catch {} } : null;
      const page = slots.inject("main", () => slots.register({ name: "main", key: PANEL_ID, inject: () => ({ onClose }) }, function MainPage() { return h(MediaPanel, { onClose }); }));
      const row = slots.inject("sidebar.panellist", () => slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 26, label: () => "AI 绘图" }, SidebarIcon));
      if (typeof row === "function") disposers.push(row); if (typeof page === "function") disposers.push(page);
      return true;
    } catch (e) { console.warn("[dsh-media-studio] panel seat failed:", e); return false; }
  }

  return {
    inject: ["slots", "locale"],
    apply(ctx) {
      const disposers = [];
      try { registerPanel(ctx, disposers); } catch (e) { console.warn("[dsh-media-studio] panel failed:", e); }
      ctx.effect?.(() => () => { for (const fn of disposers) { try { fn(); } catch {} } }, "dsh-media-studio: ui");
    },
  };
}
});
