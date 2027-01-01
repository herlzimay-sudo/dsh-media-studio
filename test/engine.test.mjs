import assert from "node:assert/strict";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import * as eng from "../lib/media/engine.js";

const dir = mkdtempSync(path.join(os.tmpdir(), "dsh-media-test-"));
const statePath = path.join(dir, "state.json");

let base = "";
const server = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks).toString("utf8");
  const json = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  if (req.url === "/v1/images/generations" && req.method === "POST") {
    const b = JSON.parse(body);
    if (!b.prompt.includes("fixed_style")) return json(400, { error: "style prompt missing: " + b.prompt });
    if (!b.model) return json(400, { error: "model missing" });
    return json(200, { data: [{ url: base + "/file.png" }], echoed: b });
  }
  if (req.url === "/v1/models") return json(200, { data: [{ id: "m1" }, { id: "m2" }] });
  if (req.url === "/v1/generate" && req.method === "POST") {
    const b = JSON.parse(body);
    if (b.model !== "vid-model") return json(400, { error: "wrong model " + b.model });
    return json(200, { data: { task_id: "task-1" } });
  }
  if (req.url === "/v1/tasks/task-1") return json(200, { data: { status: "succeeded", video_url: base + "/file.mp4" } });
  if (req.url === "/file.png") { res.writeHead(200, { "content-type": "image/png" }); return res.end(Buffer.from("PNGDATA")); }
  if (req.url === "/file.mp4") { res.writeHead(200, { "content-type": "video/mp4" }); return res.end(Buffer.from("MP4DATA")); }
  json(404, { error: "not found " + req.url });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
base = `http://127.0.0.1:${server.address().port}`;

try {
  // styles
  const st = eng.styleAdd(statePath, { name: "固定画风", prompt: "fixed_style, soft light, {{prompt}}", negative: "lowres", activate: true });
  assert.ok(st.id);
  const listed = eng.listStyles(eng.loadState(statePath));
  assert.equal(listed.activeStyleId, st.id);
  assert.equal(listed.styles.length, 1);
  const applied = eng.applyStyle(eng.loadState(statePath), { prompt: "a cat", negative: "blurry" });
  assert.equal(applied.prompt, "fixed_style, soft light, a cat");
  assert.equal(applied.negative, "lowres, blurry");
  const skip = eng.applyStyle(eng.loadState(statePath), { prompt: "a cat", negative: "blurry", styleId: "none" });
  assert.equal(skip.prompt, "a cat");
  assert.equal(skip.style, null);

  // cloud openai-images provider + model switching
  const p = eng.providerAdd(statePath, { name: "本地云测试", kind: "image", protocol: "openai-images", baseUrl: base + "/v1", apiKey: "k", model: "m1" });
  const refreshed = await eng.providerRefreshModels(statePath, p.id);
  assert.deepEqual(refreshed.models, ["m1", "m2"]);
  eng.providerSelectModel(statePath, p.id, "m2");
  const pub = eng.publicState(eng.loadState(statePath));
  assert.equal(pub.providers[0].model, "m2");
  assert.equal(pub.providers[0].hasApiKey, true);
  assert.equal(pub.providers[0].apiKey, undefined);
  const img = await eng.generateMedia(statePath, { kind: "image", provider: p.id, prompt: "a cat", outputDir: path.join(dir, "out"), filenamePrefix: "cat" });
  assert.equal(img.backend, "cloud");
  assert.equal(img.model, "m2");
  assert.equal(img.style.name, "固定画风");
  assert.ok(img.files[0].endsWith("cat.png"));
  assert.equal(readFileSync(img.files[0], "utf8"), "PNGDATA");

  // cloud async-task video provider
  const vp = eng.providerAdd(statePath, { name: "视频平台", kind: "video", protocol: "async-task", baseUrl: base, apiKey: "k", model: "vid-model", extra: { submitUrl: "/v1/generate", submitBody: { model: "{{model}}", prompt: "{{prompt}}", duration: "{{duration}}" }, taskIdPath: "data.task_id", pollUrl: "/v1/tasks/{{taskId}}", statusPath: "data.status", successValues: ["succeeded"], resultPath: "data.video_url", pollIntervalMs: 1000 } });
  const vid = await eng.generateMedia(statePath, { kind: "video", provider: vp.id, prompt: "a running horse", duration: 5, outputDir: path.join(dir, "out"), filenamePrefix: "horse" });
  assert.equal(vid.backend, "cloud");
  assert.ok(vid.files[0].endsWith("horse.mp4"));
  assert.equal(readFileSync(vid.files[0], "utf8"), "MP4DATA");

  // workflows CRUD
  const wf = eng.workflowAdd(statePath, { name: "my workflow", kind: "video", graph: { "1": { class_type: "X", inputs: { text: "{{prompt}}" } } } });
  assert.equal(eng.workflowList(eng.loadState(statePath)).length, 1);
  eng.workflowRemove(statePath, wf.id);
  assert.equal(eng.workflowList(eng.loadState(statePath)).length, 0);
  assert.throws(() => eng.workflowAdd(statePath, { name: "bad", graph: [] }));

  console.log("dsh-media-studio engine tests passed");
} finally {
  server.close();
}
