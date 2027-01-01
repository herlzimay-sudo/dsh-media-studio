---
name: media-studio
description: 纯净版 AI 绘图与视频：用 media_generate 调本地 ComfyUI 或云端图像/视频 API；用 media_style 管理固定风格提示词，media_config 管理本地/云端模型，media_workflow 管理自定义本地 API 工作流。
---

# 纯净版 AI 绘图与视频（dsh-media-studio）

用户要画图、生成图片/视频、配图、封面或分镜时，直接调用工具生成，不要只给提示词让用户手动操作。

## 固定风格提示词（必须先看）

- 调用 `media_style({ action: "list" })` 查看所有固定风格与当前激活项。
- 当前激活的风格会在 `media_generate` 时**自动**加到 prompt 上（作为前缀或替换 `{{prompt}}` 占位符），并自动附加固定负面词。
- 给文章配图时，提示词要顺着激活风格的设定写，不要与固定风格冲突。若用户明确要另一套风格，传 `styleId`；明确不要风格，传 `styleId: "none"`。
- 用户要改/加/切换固定风格时，用 `media_style` 的 add/update/delete/use。

## 生成

1. 用 `media_config({ action: "state" })` 看当前默认后端（image/video）、本地模型与云端平台模型。
2. 本地：`media_config local_refresh` 可发现模型；`local_save` 切模型（checkpoint/unet）和默认采样参数。默认本地图片走当前 checkpoint 的通用文生图链路（无任何内置提示词/预设）。
3. 云端：`media_config provider_select_model` 切换某个平台的当前模型；`provider_refresh_models` 从 `/models` 拉取模型列表；`provider_add/update/remove` 管理平台。
4. 调用 `media_generate`：
   - `kind: "image" | "video"`
   - `prompt`、可选 `negative`、`seed`、`width`、`height`、`steps`、`cfg`、`sampler`、`scheduler`、`duration`
   - `provider`：平台 ID 或 `local`；省略用该类型默认后端
   - `workflowId`：本地自定义 API 工作流（视频必须用工作流）
   - `styleId`：覆盖当前风格或 `none`
   - `outputDir`、`filenamePrefix`：保存位置与文件名前缀
5. 返回本地文件绝对路径，把路径告诉用户。未成功调用工具不要声称已生成。

## 本地自定义工作流（自带你自己的 ComfyUI API JSON）

- 纯净版不自带任何工作流。用户可在侧边栏「工作流」或 `media_workflow` 添加：`{ action:"add", name, kind:"image"|"video", graph:{...API格式...} }`。
- graph 里可用占位符：`{{prompt}}`、`{{negative}}`、`{{seed}}`、`{{steps}}`、`{{cfg}}`、`{{sampler}}`、`{{scheduler}}`、`{{width}}`、`{{height}}`、`{{model}}`、`{{duration}}`、`{{image}}`、`{{filenamePrefix}}`。
- `media_generate({ workflowId, prompt, ... })` 会替换占位符后提交并等待输出。

## 云端平台配置（协议）

- `openai-images`：POST `<baseUrl>/images/generations`（可改 `extra.endpoint`），Bearer apiKey；返回 `data[].url` 或 `data[].b64_json`。`extra.body` 可追加请求字段。
- `async-task`：提交后轮询。`extra` 可配置 `submitUrl`、`submitMethod`、`submitBody`（对象/字符串模板，支持 `{{prompt}} {{negative}} {{model}} {{width}} {{height}} {{duration}} {{seed}} {{image}} {{apiKey}}`）、`taskIdPath`（如 `id` 或 `data.task_id`）、`pollUrl`（可含 `{{taskId}}`）、`healthPath`?（不使用）、`statusPath`、`successValues`、`failValues`、`resultPath`、`pollIntervalMs`、`timeoutSeconds`。
- 切换模型只影响后续生成；当前模型在 provider.model。
