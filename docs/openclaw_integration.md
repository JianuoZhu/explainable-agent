# OpenClaw 接入说明

本项目现在已经包含一个真实的 OpenClaw 插件包：

```text
openclaw-plugin-explainable-audit/
```

该插件使用 OpenClaw 官方 `before_tool_call` plugin hook，在每次工具调用执行前将以下数据发送给 Python 审计服务：

- `event.toolName`
- `event.params`
- `event.runId`
- `event.toolCallId`
- OpenClaw context 中的 agent/session 信息

审计服务返回：

- `allow`：OpenClaw 继续执行工具。
- `block` / `revise`：插件返回 `block: true` 和阻断原因。
- `require_approval`：插件返回 OpenClaw `requireApproval`，超时默认拒绝。

## 使用步骤

1. 启动审计服务：

```powershell
$env:MOCK_MODE='1'
python financial_agent.py
```

2. 安装本地插件：

```powershell
openclaw plugins install .\openclaw-plugin-explainable-audit
```

3. 如需指定审计服务地址：

```powershell
$env:EXPLAINABLE_AUDIT_URL='http://127.0.0.1:8000'
```

## 接入状态

- 已完成插件目录、manifest、package metadata 和 TypeScript hook 实现。
- 已完成 Python HTTP 接口 `/audit/tool-call`。
- 本环境没有 OpenClaw CLI/runtime，因此无法端到端运行 OpenClaw 插件安装命令；但插件代码按官方 `api.on("before_tool_call")` hook 语义编写。
