import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

type AuditDecision = {
  action: "allow" | "block" | "revise" | "require_approval";
  risk_level: "info" | "low" | "medium" | "high" | "critical";
  reason: string;
  decision_id?: string;
  findings?: Array<{
    rule_id: string;
    title: string;
    reason: string;
    evidence: string;
  }>;
};

function severityForOpenClaw(risk: AuditDecision["risk_level"]) {
  if (risk === "critical" || risk === "high") return "critical";
  if (risk === "medium") return "warning";
  return "info";
}

function findingSummary(decision: AuditDecision) {
  const findings = decision.findings ?? [];
  if (findings.length === 0) return decision.reason;
  return findings
    .map((finding) => `${finding.rule_id}: ${finding.reason} (${finding.evidence})`)
    .join("\n");
}

type PluginConfig = {
  auditUrl?: string;
};

async function auditToolCall(event: any, ctx: any, config: PluginConfig): Promise<AuditDecision> {
  const baseUrl = config.auditUrl ?? "http://127.0.0.1:8000";
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/audit/tool-call`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      tool_name: event.toolName,
      args: event.params ?? {},
      user_query: ctx?.trace?.prompt ?? "",
      context: JSON.stringify({
        runId: event.runId,
        toolCallId: event.toolCallId,
        agentId: ctx?.agentId,
        sessionId: ctx?.sessionId,
        sessionKey: ctx?.sessionKey,
      }),
      framework: "openclaw",
      domain_tags: [],
    }),
  });

  if (!response.ok) {
    return {
      action: "require_approval",
      risk_level: "medium",
      reason: `Audit service unavailable: HTTP ${response.status}`,
    };
  }

  return (await response.json()) as AuditDecision;
}

export default definePluginEntry({
  id: "explainable-audit-guard",
  name: "Explainable Audit Guard",
  register(api) {
    api.on(
      "before_tool_call",
      async (event, ctx) => {
        const decision = await auditToolCall(event, ctx, api.pluginConfig as PluginConfig);

        if (decision.action === "block" || decision.action === "revise") {
          return {
            block: true,
            blockReason: `${decision.reason}\n${findingSummary(decision)}`,
          };
        }

        if (decision.action === "require_approval") {
          return {
            requireApproval: {
              title: `Audit approval: ${event.toolName}`,
              description: `${decision.reason}\n\n${findingSummary(decision)}`,
              severity: severityForOpenClaw(decision.risk_level),
              timeoutMs: 30_000,
              timeoutBehavior: "deny",
              pluginId: "explainable-audit-guard",
            },
          };
        }

        return { block: false };
      },
      { priority: 100 },
    );
  },
});
