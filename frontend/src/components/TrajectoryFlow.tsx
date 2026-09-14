import { useMemo } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  type NodeTypes,
} from '@xyflow/react';
import { WorkerNode } from './nodes/WorkerNode';
import { ToolNode } from './nodes/ToolNode';
import { AuditRejectNode } from './nodes/AuditRejectNode';
import { AuditPassNode } from './nodes/AuditPassNode';
import { AuditorVerifyNode } from './nodes/AuditorVerifyNode';
import { AuditSignalNode } from './nodes/AuditSignalNode';
import type { AgentNode, AgentEdge } from '../types';

const nodeTypes: NodeTypes = {
  worker: WorkerNode,
  tool: ToolNode,
  auditReject: AuditRejectNode,
  auditPass: AuditPassNode,
  auditorVerify: AuditorVerifyNode,
  auditorTool: ToolNode, // reuse ToolNode with different data styling
  ruleAudit: AuditSignalNode,
  semanticAudit: AuditSignalNode,
  approvalPending: AuditSignalNode,
  approvalResolved: AuditSignalNode,
};

interface TrajectoryFlowProps {
  nodes: AgentNode[];
  edges: AgentEdge[];
  onNodeSelect: (nodeId: string) => void;
}

export function TrajectoryFlow({ nodes, edges, onNodeSelect }: TrajectoryFlowProps) {
  const displayNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          onOpen: () => onNodeSelect(node.id),
        },
      })),
    [nodes, onNodeSelect],
  );

  return (
    <div className="w-full h-full bg-slate-50">
      <ReactFlow
        nodes={displayNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onNodeSelect(node.id)}
        defaultViewport={{ x: 80, y: 80, zoom: 0.86 }}
        minZoom={0.1}
        maxZoom={1.5}
        defaultEdgeOptions={{
          type: 'smoothstep', // Use smoothstep to make lane routing look deliberate and connected
          animated: true,
          style: { strokeWidth: 2, stroke: 'rgba(71,85,105,0.28)' },
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={2}
          color="rgba(100, 116, 139, 0.18)"
        />
        <Controls
          position="bottom-left"
          showInteractive={false}
          className="border-slate-200 bg-white fill-slate-600 shadow-sm"
        />
        <MiniMap
          position="top-left"
          nodeColor={(node) => {
            switch (node.type) {
              case 'worker': return '#2563eb';
              case 'tool': return '#d97706';
              case 'auditReject': return '#dc2626';
              case 'auditPass': return '#059669';
              case 'auditorVerify': return '#4f46e5';
              case 'auditorTool': return '#a78bfa';
              case 'ruleAudit': return '#0d9488';
              case 'semanticAudit': return '#7c3aed';
              case 'approvalPending': return '#ea580c';
              case 'approvalResolved': return '#0284c7';
              default: return '#6b7280';
            }
          }}
          maskColor="rgba(248, 250, 252, 0.72)"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
          }}
        />
      </ReactFlow>
    </div>
  );
}
