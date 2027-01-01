# dsh-media-studio（纯净版）

DeepSeek Harness 的通用 AI 绘图 / 视频插件。**可独立于写作助手存在**，不绑定任何本地路径或模型预设。

- 可接本地 ComfyUI API，也可接云端图像 / 视频生成 API。
- 在 DSH 侧边栏有与写作助手同位置的按钮，可管理本地服务、模型、云端平台和固定风格提示词。
- 不含任何内置提示词、模型参数预设或工作流；本地使用你在面板/工具里选定的模型和自己的 API 工作流。

## 安装

```powershell
dsh plugin --profile desktop add github:herlzimay-sudo/dsh-media-studio#main
```

或本地开发：

```powershell
dsh plugin --profile desktop add link:D:\修复用工作区\dsh-media-studio
```

安装后在 DSH 左侧栏出现 **AI 绘图** 按钮。新会话可使用 `media_generate`、`media_style`、`media_config`、`media_workflow` 工具。

## 工具

| 工具 | 作用 |
| --- | --- |
| `media_generate` | 生成图片或视频；自动套用当前固定风格提示词；返回本地文件绝对路径。 |
| `media_style` | 固定风格提示词集：list / add / update / delete / use（激活）。 |
| `media_config` | 本地 ComfyUI 状态/模型发现与切换/默认参数；云端平台增删改、模型切换/刷新；设置默认后端。 |
| `media_workflow` | 本地自定义 ComfyUI API 格式工作流 list / add / remove。 |

## 本地 ComfyUI

侧边栏「本地 API」填写 `baseUrl`（默认 `http://127.0.0.1:8188`）→ 保存并连接/刷新模型列表 → 选择 checkpoint（或 unet）→ 保存。

- 通用自动链路（仅 checkpoint）：`CheckpointLoaderSimple → CLIPSetLastLayer(-2) → CLIPTextEncode ×2 → EmptyLatentImage → KSampler → VAEDecode → SaveImage`，采样参数取面板默认值或调用参数。
- 本地视频或不支持的模型/链路：在「工作流」里粘贴自己的 API 格式 JSON。不内置任何工作流。
- 占位符：`{{prompt}} {{negative}} {{seed}} {{steps}} {{cfg}} {{sampler}} {{scheduler}} {{width}} {{height}} {{model}} {{duration}} {{image}} {{filenamePrefix}}`。整个字符串等于占位符时保留类型。

## 云端平台

在「云端平台」添加，或 `media_config provider_add`：

```json
{
  "name": "SiliconFlow 图片",
  "kind": "image",
  "protocol": "openai-images",
  "baseUrl": "https://api.siliconflow.cn/v1",
  "apiKey": "sk-...",
  "model": "Kwai-Kolors/Kolors",
  "models": ["Kwai-Kolors/Kolors", "black-forest-labs/FLUX.1-schnell"]
}
```

- `openai-images`：POST `<baseUrl>/images/generations`，Bearer 鉴权；`extra.endpoint` 可覆盖路径；`extra.body` 追加字段；`extra.negativeField` 指定负向词字段；`extra.includeSize:false` 不发送 `size`。返回 `data[].url` 或 `data[].b64_json`。
- `async-task`（图片或视频）：先提交再轮询。`extra` 关键字段：
  - `submitUrl`（可相对 baseUrl 或绝对 URL）、`submitBody`（对象/字符串模板）、`taskIdPath`（如 `id` / `data.task_id`）
  - `pollUrl`（可含 `{{taskId}}` 或 `{{id}}`）、`statusPath`、`successValues`、`failValues`、`resultPath`
  - `pollIntervalMs`、`timeoutSeconds`
  - 提交模板占位符：`{{prompt}} {{negative}} {{model}} {{width}} {{height}} {{duration}} {{seed}} {{image}} {{apiKey}}`
  - 示例：

```json
{
  "name": "某视频平台",
  "kind": "video",
  "protocol": "async-task",
  "baseUrl": "https://api.example.com",
  "apiKey": "sk-...",
  "model": "video-model-X",
  "extra": {
    "submitUrl": "/v1/videos/generations",
    "submitBody": { "model": "{{model}}", "prompt": "{{prompt}}", "duration": "{{duration}}", "size": "{{width}}x{{height}}" },
    "taskIdPath": "data.task_id",
    "pollUrl": "/v1/tasks/{{taskId}}",
    "statusPath": "data.status",
    "successValues": ["succeeded", "completed"],
    "failValues": ["failed", "error"],
    "resultPath": "data.video_url"
  }
}
```

- 模型切换：每个平台卡片上的下拉框或「手动添加模型 ID」；`provider_refresh_models` 会请求 `<baseUrl>/models`（或 `extra.modelsUrl`）并合并模型列表。
- 默认后端：图片/视频各自可选 local 或某个平台；`provider_update` 里传空 `apiKey` 不会清空，清空用 `clearApiKey: true`。

## 固定风格提示词集

「固定风格」页签或 `media_style`。每条：`name`、`prompt`、`negative`、`note`、`enabled`。当前激活项会在每次 `media_generate` 自动应用：

- `prompt` 含 `{{prompt}}`：替换到该位置；否则作为前缀与 prompt 用逗号连接。
- `negative` 追加到调用方 negative 前面。
- 调用时可传 `styleId` 覆盖；`styleId: "none"` 完全跳过。

状态保存在 `~/.dsh/dsh-media-studio/state.json`（可用环境变量 `DSH_MEDIA_STUDIO_STATE` 覆盖）；API Key 以明文存于该文件，请自行保护。

## 测试

```powershell
node test/engine.test.mjs
```

## 边界

- 只做文生图/文生视频及用户自定义工作流的调用；不自带提示词、模型预设、工作流。
- `async-task` 各平台字段差异很大，按平台文档在 `extra` 中配置；本插件只实现通用提交/轮询。

## 许可

MIT
