from __future__ import annotations

from typing import Any

from audit_core import AuditDecision, AuditInterceptor, ToolCallEnvelope


class LangGraphAuditAdapter:
    """Thin adapter that keeps the audit core independent from LangGraph.

    LangGraph tool-call payloads usually contain a tool name plus an args
    object. This adapter converts that shape into the framework-neutral
    ToolCallEnvelope used by AuditInterceptor.
    """

    def __init__(self, interceptor: AuditInterceptor | None = None):
        self.interceptor = interceptor or AuditInterceptor()

    def before_tool_call(
        self,
        tool_call: dict[str, Any],
        *,
        user_query: str = "",
        context: str = "",
        domain_tags: list[str] | None = None,
    ) -> AuditDecision:
        envelope = ToolCallEnvelope(
            tool_name=str(tool_call.get("name", tool_call.get("tool_name", "unknown_tool"))),
            args=dict(tool_call.get("args", {})),
            user_query=user_query,
            context=context,
            framework="langgraph",
            call_id=str(tool_call.get("id", "")) or None or "langgraph-call",
            domain_tags=domain_tags or [],
        )
        return self.interceptor.before_tool_call(envelope)
