# Explainable Audit Guard for OpenClaw

This plugin connects OpenClaw's `before_tool_call` hook to the Python audit service in this repository.

## Run

Start the audit service first:

```powershell
$env:MOCK_MODE='1'
python financial_agent.py
```

Then install this plugin from the local folder or package it for ClawHub/npm according to OpenClaw's plugin workflow.

```powershell
openclaw plugins install .\openclaw-plugin-explainable-audit
```

Optional environment variable:

```powershell
$env:EXPLAINABLE_AUDIT_URL='http://127.0.0.1:8000'
```

## Behavior

- `allow`: OpenClaw continues the tool call.
- `block` / `revise`: the plugin returns `block: true`.
- `require_approval`: the plugin returns OpenClaw `requireApproval` with timeout-deny semantics.

This matches OpenClaw's documented `before_tool_call` policy hook.
