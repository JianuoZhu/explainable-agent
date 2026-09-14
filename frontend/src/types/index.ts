import type { Node, Edge } from '@xyflow/react';

// =============================================
// 聊天相关类型
// =============================================
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  status?: 'sending' | 'sent' | 'error';
}

// =============================================
// Agent 节点类型
// =============================================
export type AgentType =
  | 'worker'
  | 'tool'
  | 'audit-reject'
  | 'audit-pass'
  | 'auditor-verify'
  | 'auditor-tool'
  | 'rule-audit'
  | 'semantic-audit'
  | 'llm'
  | 'approval-pending'
  | 'approval-resolved';

export type RiskLevel = 'info' | 'low' | 'medium' | 'high' | 'critical' | '';
export type AuditDecision = 'allow' | 'block' | 'revise' | 'require_approval' | 'approve' | 'reject' | '';

export interface RuleFinding {
  rule_id: string;
  title: string;
  category: string;
  severity: RiskLevel;
  action: AuditDecision;
  reason: string;
  evidence: string;
  recommendation?: string;
  domains?: string[];
}

export interface AgentNodeData {
  label: string;
  description: string;
  agentType: AgentType;
  timestamp: string;
  details?: string;
  toolName?: string;
  toolArgs?: string;
  riskLevel?: RiskLevel;
  decision?: AuditDecision;
  findings?: RuleFinding[];
  approvalId?: string;
  icon?: string;
  onOpen?: () => void;
  [key: string]: unknown;
}

export type AgentNode = Node<AgentNodeData>;
export type AgentEdge = Edge;

// =============================================
// 仪表板统计数据
// =============================================
export interface DashboardStats {
  totalNodes: number;
  workerSteps: number;
  toolCalls: number;
  auditRejects: number;
  auditPasses: number;
  revisionRounds: number;
  auditVerifications: number;
  ruleFindings: number;
  semanticAudits: number;
  llmCalls: number;
  approvals: number;
  preExecutionBlocks: number;
}

export interface PolicyRuleSummary {
  id: string;
  title: string;
  category: string;
  severity: RiskLevel;
  action: AuditDecision;
  domains: string[];
}

export interface PolicyInfo {
  version: string;
  domains: string[];
  semanticAuditEnabled: boolean;
  approvalTimeoutSeconds: number;
  ruleCount: number;
  rules: PolicyRuleSummary[];
}

export interface ApprovalRequestData {
  approval_id: string;
  timeout_seconds: number;
  created_at: string;
  status: string;
  tool_call: {
    tool_name: string;
    args: Record<string, unknown>;
    user_query: string;
    context: string;
    framework: string;
    call_id: string;
    domain_tags: string[];
  };
  decision: {
    action: AuditDecision;
    risk_level: RiskLevel;
    reason: string;
    findings: RuleFinding[];
    recommendations: string[];
    latency_ms: number;
    policy_version: string;
    layer: string;
  };
}
