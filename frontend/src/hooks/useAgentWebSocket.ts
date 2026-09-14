import { useState, useRef, useCallback, useEffect } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type {
  ApprovalRequestData,
  ChatMessage,
  AgentNode,
  AgentEdge,
  DashboardStats,
  AgentType,
  PolicyInfo,
  RuleFinding,
  RiskLevel,
  AuditDecision,
} from '../types';

interface RuntimeInfo {
  mockMode?: boolean;
  llmProvider?: string;
  model?: string;
  baseUrlConfigured?: boolean;
  apiKeyConfigured?: boolean;
  llmEnabled?: boolean;
  policyPath?: string;
  eventDelayMs?: number;
}

interface WebSocketMessageData {
  type: string;
  id?: string;
  agentType?: AgentType;
  label?: string;
  description?: string;
  timestamp?: string;
  details?: string;
  toolName?: string;
  toolArgs?: string;
  finalReport?: string;
  message?: string;
  riskLevel?: RiskLevel;
  decision?: AuditDecision;
  findings?: RuleFinding[];
  approvalId?: string;
  approvalRequest?: ApprovalRequestData;
  policy?: PolicyInfo;
  runtime?: RuntimeInfo;
  query?: string;
}

const initialStats = (): DashboardStats => ({
  totalNodes: 0,
  workerSteps: 0,
  toolCalls: 0,
  auditRejects: 0,
  auditPasses: 0,
  revisionRounds: 0,
  auditVerifications: 0,
  ruleFindings: 0,
  semanticAudits: 0,
  llmCalls: 0,
  approvals: 0,
  preExecutionBlocks: 0,
});

function nodeTypeFor(agentType: AgentType | undefined) {
  switch (agentType) {
    case 'tool':
    case 'auditor-tool':
      return 'tool';
    case 'audit-reject':
      return 'auditReject';
    case 'audit-pass':
      return 'auditPass';
    case 'auditor-verify':
      return 'auditorVerify';
    case 'rule-audit':
      return 'ruleAudit';
    case 'semantic-audit':
    case 'llm':
      return 'semanticAudit';
    case 'approval-pending':
      return 'approvalPending';
    case 'approval-resolved':
      return 'approvalResolved';
    default:
      return 'worker';
  }
}

function edgeColorFor(agentType: AgentType | undefined) {
  switch (agentType) {
    case 'tool':
    case 'auditor-tool':
      return 'rgba(245, 158, 11, 0.85)';
    case 'rule-audit':
      return 'rgba(20, 184, 166, 0.85)';
    case 'semantic-audit':
    case 'llm':
    case 'auditor-verify':
      return 'rgba(139, 92, 246, 0.85)';
    case 'approval-pending':
      return 'rgba(249, 115, 22, 0.85)';
    case 'approval-resolved':
      return 'rgba(14, 165, 233, 0.85)';
    case 'audit-pass':
      return 'rgba(34, 197, 94, 0.85)';
    case 'audit-reject':
      return 'rgba(239, 68, 68, 0.9)';
    default:
      return 'rgba(59, 130, 246, 0.8)';
  }
}

function nodePositionFor(nodeType: string | undefined, index: number) {
  let x = 0;
  switch (nodeType) {
    case 'worker':
    case 'tool':
      x = 0;
      break;
    case 'auditPass':
    case 'auditReject':
    case 'ruleAudit':
    case 'approvalPending':
    case 'approvalResolved':
      x = 460;
      break;
    case 'auditorVerify':
    case 'auditorTool':
    case 'semanticAudit':
      x = 920;
      break;
    default:
      x = 0;
  }

  return { x, y: 72 + index * 250 };
}

function addEventNode(
  data: WebSocketMessageData,
  setNodes: Dispatch<SetStateAction<AgentNode[]>>,
  setEdges: Dispatch<SetStateAction<AgentEdge[]>>,
  setStats: Dispatch<SetStateAction<DashboardStats>>,
  lastNodeIdRef: MutableRefObject<string | null>,
) {
  const newNodeId = data.id ?? `node-${Date.now()}`;
  const prevId = lastNodeIdRef.current;
  lastNodeIdRef.current = newNodeId;

  setNodes(prevNodes => {
    const nodeType = nodeTypeFor(data.agentType);
    const newNode: AgentNode = {
      id: newNodeId,
      type: nodeType,
      position: nodePositionFor(nodeType, prevNodes.length),
      data: {
        label: data.label ?? '',
        description: data.description ?? '',
        agentType: data.agentType ?? 'worker',
        timestamp: data.timestamp ?? '',
        details: data.details,
        toolName: data.toolName,
        toolArgs: data.toolArgs,
        riskLevel: data.riskLevel,
        decision: data.decision,
        findings: data.findings,
        approvalId: data.approvalId,
      },
    };
    return [...prevNodes, newNode];
  });

  if (prevId) {
    setEdges(prevEdges => [
      ...prevEdges,
      {
        id: `e-${prevId}-${newNodeId}`,
        source: prevId,
        target: newNodeId,
        animated: true,
        style: { strokeWidth: 2, stroke: edgeColorFor(data.agentType) },
      },
    ]);
  }

  setStats(prev => {
    const next = { ...prev };
    next.totalNodes += 1;
    if (data.agentType === 'worker') next.workerSteps += 1;
    if (data.agentType === 'tool' || data.agentType === 'auditor-tool') next.toolCalls += 1;
    if (data.agentType === 'rule-audit') next.ruleFindings += data.findings?.length ?? 0;
    if (data.agentType === 'semantic-audit') next.semanticAudits += 1;
    if (data.agentType === 'llm') next.llmCalls += 1;
    if (data.agentType === 'approval-pending') next.approvals += 1;
    if (data.agentType === 'audit-reject') {
      next.auditRejects += 1;
      next.revisionRounds += 1;
      if (data.decision === 'block') next.preExecutionBlocks += 1;
    }
    if (data.agentType === 'audit-pass') next.auditPasses += 1;
    if (
      data.agentType === 'auditor-verify'
      || data.agentType === 'auditor-tool'
      || data.type === 'data_audit_result'
      || data.type === 'output_audit_result'
    ) {
      next.auditVerifications += 1;
    }
    return next;
  });
}

export function useAgentWebSocket() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [nodes, setNodes] = useState<AgentNode[]>([]);
  const [edges, setEdges] = useState<AgentEdge[]>([]);
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [policy, setPolicy] = useState<PolicyInfo | null>(null);
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [pendingApproval, setPendingApproval] = useState<ApprovalRequestData | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const lastNodeIdRef = useRef<string | null>(null);
  const connectRef = useRef<() => void>(() => {});

  const handleMessage = useCallback((data: WebSocketMessageData) => {
    switch (data.type) {
      case 'policy_snapshot':
        setPolicy(data.policy ?? null);
        setRuntime(data.runtime ?? null);
        break;

      case 'run_start':
        setIsProcessing(true);
        setNodes([]);
        setEdges([]);
        setStats(initialStats());
        lastNodeIdRef.current = null;
        setPolicy(data.policy ?? null);
        setRuntime(data.runtime ?? null);
        setPendingApproval(null);
        setMessages(prev => [...prev, {
          id: `sys-start-${Date.now()}`,
          role: 'system',
          content: `通用审计平台已启动，正在处理：${data.query ?? ''}`,
          timestamp: new Date(),
        }]);
        break;

      case 'worker_tool_proposed':
      case 'worker_plan':
      case 'worker_report':
      case 'llm_draft':
      case 'rule_audit_result':
      case 'semantic_audit_result':
      case 'llm_report':
      case 'llm_revision':
      case 'data_audit_result':
      case 'output_audit_result':
      case 'auditor_verify':
      case 'tool_executed':
      case 'audit_pass':
      case 'audit_reject':
      case 'approval_resolved':
        addEventNode(data, setNodes, setEdges, setStats, lastNodeIdRef);
        if (data.type === 'approval_resolved') setPendingApproval(null);
        break;

      case 'approval_requested':
        setPendingApproval(data.approvalRequest ?? null);
        addEventNode(data, setNodes, setEdges, setStats, lastNodeIdRef);
        break;

      case 'run_done':
      case 'done':
        setIsProcessing(false);
        setPendingApproval(null);
        if (data.finalReport) {
          setMessages(prev => [...prev, {
            id: `assistant-report-${Date.now()}`,
            role: 'assistant',
            content: data.finalReport ?? '',
            timestamp: new Date(),
          }]);
        }
        break;

      case 'error':
        setIsProcessing(false);
        setMessages(prev => [...prev, {
          id: `sys-error-${Date.now()}`,
          role: 'system',
          content: `系统错误: ${data.message}`,
          timestamp: new Date(),
          status: 'error',
        }]);
        break;
    }
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket('ws://localhost:8000/ws/agent');

      ws.onopen = () => setIsConnected(true);
      ws.onclose = () => {
        setIsConnected(false);
        reconnectTimeoutRef.current = window.setTimeout(() => connectRef.current(), 3000);
      };
      ws.onerror = (error) => console.error('WebSocket error:', error);
      ws.onmessage = (event) => {
        try {
          handleMessage(JSON.parse(event.data));
        } catch (err) {
          console.error('Failed to parse websocket message:', err);
        }
      };

      wsRef.current = ws;
    } catch (err) {
      console.error('Failed to connect WebSocket:', err);
    }
  }, [handleMessage]);

  useEffect(() => {
    connectRef.current = connect;
  });

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendMessage = (content: string) => {
    if (!content.trim() || isProcessing) return;

    setMessages(prev => [...prev, {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
    }]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'query', query: content }));
    } else {
      setMessages(prev => [...prev, {
        id: `sys-error-${Date.now()}`,
        role: 'system',
        content: 'WebSocket 未连接，请确保后端服务已启动。',
        timestamp: new Date(),
        status: 'error',
      }]);
    }
  };

  const sendApproval = (approvalId: string, decision: 'approve' | 'reject', reason = '') => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      type: 'approval_response',
      approvalId,
      decision,
      reason,
    }));
  };

  const clearMessages = () => {
    setMessages([]);
    setNodes([]);
    setEdges([]);
    setStats(initialStats());
    setPendingApproval(null);
  };

  return {
    messages,
    nodes,
    edges,
    stats,
    isProcessing,
    isConnected,
    policy,
    runtime,
    pendingApproval,
    sendMessage,
    sendApproval,
    clearMessages,
    setNodes,
  };
}
