# Pi Chinese Reasoning Summary

让 Pi 中 OpenAI Responses 模型生成的英文行动摘要（`reasoning summary`）以简体中文显示。

```text
生成中  →  正在生成中文行动摘要…
完成后  →  检查 provider 配置
```

翻译由 `openai-codex/gpt-5.6-luna` 完成，主会话模型不会被修改。

## 安装

```bash
pi install git:github.com/baobao2333/pi-chinese-reasoning-summary
```

已运行的 Pi 会话执行：

```text
/reload
```

新会话会自动加载扩展。也可以不安装直接试用：

```bash
pi -e git:github.com/baobao2333/pi-chinese-reasoning-summary
```

## 要求

- Pi `0.84.4` 或更新版本
- 已登录 `openai-codex`
- 当前模型目录包含 `openai-codex/gpt-5.6-luna`

主模型可以继续使用 `gpt-5.6-sol` 等模型，不需要切换。

## 工作方式

```text
主模型流式生成英文 summary
            │
            ├─ TUI 暂时显示中文占位文案
            │
            └─ message_end
                  │
                  └─ GPT-5.6 Luna 翻译
                           │
                           └─ TUI 显示中文摘要
```

- 仅翻译 OpenAI Responses 系列 API 的 thinking block。
- 已包含中文的摘要不会触发翻译。
- 同一会话内缓存相同摘要，避免重复请求。
- 翻译失败时保留英文原文并显示 warning。
- 翻译只发生在 Markdown 显示层；原始 thinking 和 `thinkingSignature` 不变，不影响会话持久化或多轮推理连续性。

## Luna 参数

```ts
{
  reasoningEffort: "minimal", // 当前目录映射为 provider 的 low
  reasoningSummary: "concise",
  serviceTier: "priority",
  textVerbosity: "low",
  toolChoice: "none",
  cacheRetention: "none"
}
```

当前 Codex 后端不接受 SDK 类型中声明的 `reasoningSummary: "off"`，因此使用服务端实际支持的最短值 `concise`。

## 数据与成本说明

- 每条需要汉化的英文行动摘要会额外发送给同一 `openai-codex` provider 的 GPT-5.6 Luna。
- `serviceTier: "priority"` 用于 fast 路径；Pi 会按当前 provider 规则统计可能的成本倍率。
- 用户正文、完整会话和隐藏推理不会被发送给翻译调用；输入仅包含待翻译的 reasoning summary 文本。
- 扩展只改 Pi TUI 显示。JSON/RPC 输出与 session 文件仍保留服务端原文。
- 重启或 `/reload` 后不会追溯翻译历史摘要，只处理之后新生成的摘要。

## 更新与卸载

```bash
pi update git:github.com/baobao2333/pi-chinese-reasoning-summary
pi remove git:github.com/baobao2333/pi-chinese-reasoning-summary
```

## 开发

```bash
npm install
npm test
```

测试覆盖连续 thinking block 合并、翻译 JSON 解析、流式占位、最终显示替换、Luna 请求参数，以及 signed thinking 不被修改。

## License

[MIT](LICENSE)
