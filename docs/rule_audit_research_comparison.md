# 规则审计实现调研与本项目对比

## 调研对象

1. **Semgrep**
   - 规则包含 `id`、`message`、`severity`、`languages` 和 `pattern/patterns/pattern-either/pattern-regex`。
   - 支持逻辑 AND/OR/NOT、正则、元变量和 taint mode。
   - taint mode 使用 source、sink、sanitizer 追踪不可信数据是否流向危险调用。

2. **Open Policy Agent (OPA)**
   - 将策略决策建模为对 JSON input 的查询。
   - 支持将决策记录为日志，包含 queried policy、input、bundle metadata 等，方便审计与离线复盘。
   - 优点是策略与业务运行时解耦，服务可以通过统一输入输出接入多个系统。

3. **NVIDIA NeMo Guardrails**
   - 将护栏分为 input rails、output rails、dialog rails、retrieval rails 和 execution rails。
   - execution rails 关注 action/tool 调用前后的控制，适合 Agent 工具调用审计。

4. **OpenClaw Plugin Hooks**
   - `before_tool_call` 可以检查工具调用，返回 `block`、改写 `params` 或 `requireApproval`。
   - `block: true` 是终止决策；`requireApproval` 会暂停 Agent run，等待用户审批。

## 当前实现吸收的优点

- 借鉴 Semgrep：新增规则 `rule_type`、`match_mode`、`args_not_patterns`、`context_not_patterns`、taint `sources/sinks/sanitizers`、结构化 `severity/action/evidence/recommendation`。
- 借鉴 OPA：工具调用统一为 `ToolCallEnvelope` JSON 输入，审计结果统一为 `AuditDecision`，并新增 `decision_id` 和 `decision_log_entry(...)`。
- 借鉴 NeMo Guardrails：系统流程分为输入理解、预执行审计、工具执行、输出审计和数据/计算审计。
- 借鉴 OpenClaw：新增本地插件 `openclaw-plugin-explainable-audit`，使用 `api.on("before_tool_call")` 接入审计服务。

## 与成熟工具的差距和本项目定位

- Semgrep/CodeQL 更适合静态代码扫描；本项目面向 Agent 运行时工具调用，强调低延迟预执行拦截和可视化轨迹。
- OPA/Rego 表达力更强；本项目使用 JSON 规则，牺牲部分复杂表达能力，换取毕业设计复现简单、前端可解释和低依赖。
- NeMo Guardrails 有完整对话护栏 DSL；本项目只实现与毕设目标直接相关的 execution/output/data audit。
- OpenClaw 原生审批能力已存在；本项目通过插件把审计策略外置为独立服务，便于跨 LangGraph/OpenClaw 复用。
