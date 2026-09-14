import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Network, Brain, Wrench, ShieldAlert, ShieldCheck, Search, ListChecks, CircleAlert, Gavel, X } from 'lucide-react';
import { TrajectoryFlow } from './TrajectoryFlow';
import { StatsBar } from './StatsBar';
import { PolicyPanel } from './PolicyPanel';
import type { AgentNodeData, DashboardStats, PolicyInfo, RuleFinding } from '../types';
import type { AgentNode, AgentEdge } from '../types';

interface DashboardPanelProps {
  nodes: AgentNode[];
  edges: AgentEdge[];
  stats: DashboardStats;
  policy: PolicyInfo | null;
}

export function DashboardPanel({ nodes, edges, stats, policy }: DashboardPanelProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  useEffect(() => {
    if (nodes.length === 0) setSelectedNodeId(null);
  }, [nodes.length]);

  return (
    <div className="flex h-full flex-col bg-[var(--color-bg-primary)]">
      <div className="flex items-center gap-3 border-b border-[var(--color-border-subtle)] bg-white/70 px-6 py-4 backdrop-blur">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
          <Network size={18} />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">审计轨迹可视化</h2>
          <p className="text-xs text-[var(--color-text-muted)]">Multi-Agent 决策执行树</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-[var(--color-text-muted)] font-mono">
            {nodes.length > 0 ? `${nodes.length} 个节点` : '等待查询...'}
          </span>
        </div>
      </div>

      <div className="border-b border-[var(--color-border-subtle)]">
        <StatsBar stats={stats} />
      </div>

      <PolicyPanel policy={policy} />

      <div className="flex-1 relative">
        <TrajectoryFlow nodes={nodes} edges={edges} onNodeSelect={setSelectedNodeId} />
        <NodeDetailsDrawer node={selectedNode} onClose={() => setSelectedNodeId(null)} />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 border-t border-[var(--color-border-subtle)] bg-white/80 px-5 py-3">
        <LegendItem icon={<Brain size={13} />} color="text-blue-600" bgColor="bg-blue-50" label="Worker Agent" />
        <LegendItem icon={<Wrench size={13} />} color="text-amber-600" bgColor="bg-amber-50" label="工具调用" />
        <LegendItem icon={<ListChecks size={13} />} color="text-teal-600" bgColor="bg-teal-50" label="规则审计" />
        <LegendItem icon={<Gavel size={13} />} color="text-violet-600" bgColor="bg-violet-50" label="语义审计" />
        <LegendItem icon={<CircleAlert size={13} />} color="text-orange-600" bgColor="bg-orange-50" label="人工审批" />
        <LegendItem icon={<Search size={13} />} color="text-indigo-600" bgColor="bg-indigo-50" label="审计验证" />
        <LegendItem icon={<ShieldAlert size={13} />} color="text-red-600" bgColor="bg-red-50" label="审计驳回" />
        <LegendItem icon={<ShieldCheck size={13} />} color="text-emerald-600" bgColor="bg-emerald-50" label="审计通过" />
      </div>
    </div>
  );
}

function NodeDetailsDrawer({ node, onClose }: { node: AgentNode | null; onClose: () => void }) {
  const data = node?.data as AgentNodeData | undefined;

  if (!node || !data) return null;

  return (
    <aside className="
      absolute right-4 top-4 bottom-4 z-20 flex w-[430px] max-w-[calc(100%-32px)]
      flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl shadow-slate-200/80
    ">
      <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
          <Search size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {data.agentType} · {data.timestamp}
          </div>
          <h3 className="mt-1 text-sm font-semibold leading-5 text-slate-950">{data.label}</h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          title="关闭详情"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <Section title="节点摘要">
          <p className="text-sm leading-6 text-slate-700">{data.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.riskLevel && <Badge label={`risk: ${data.riskLevel}`} />}
            {data.decision && <Badge label={`decision: ${data.decision}`} />}
            {data.approvalId && <Badge label={data.approvalId} />}
          </div>
        </Section>

        {(data.toolName || data.toolArgs) && (
          <Section title="工具调用">
            {data.toolName && (
              <code className="mb-3 inline-flex rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                {data.toolName}
              </code>
            )}
            {data.toolArgs && <CodeBlock value={data.toolArgs} />}
          </Section>
        )}

        {data.findings && data.findings.length > 0 && (
          <Section title={`审计发现 (${data.findings.length})`}>
            <div className="space-y-3">
              {data.findings.map((finding, index) => (
                <FindingCard finding={finding} key={`${finding.rule_id}-${index}`} />
              ))}
            </div>
          </Section>
        )}

        {data.details && (
          <Section title="完整详情">
            <CodeBlock value={data.details} />
          </Section>
        )}
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
      {children}
    </section>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600">
      {label}
    </span>
  );
}

function FindingCard({ finding }: { finding: RuleFinding }) {
  return (
    <div className="rounded-lg border border-red-100 bg-red-50/60 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs font-semibold text-red-700">{finding.rule_id}</div>
        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-red-600">
          {finding.severity}
        </span>
      </div>
      <div className="mt-2 text-sm font-medium text-slate-900">{finding.title}</div>
      <p className="mt-1 text-xs leading-5 text-slate-600">{finding.reason}</p>
      {finding.recommendation && (
        <p className="mt-2 text-xs leading-5 text-slate-500">建议：{finding.recommendation}</p>
      )}
    </div>
  );
}

function CodeBlock({ value }: { value: string }) {
  return (
    <pre className="
      max-h-[360px] overflow-auto rounded-lg border border-slate-200 bg-slate-950
      p-3 text-xs leading-5 text-slate-100 shadow-inner
      whitespace-pre-wrap break-words
    ">
      {value}
    </pre>
  );
}

function LegendItem({ icon, color, bgColor, label }: { icon: ReactNode; color: string; bgColor: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-6 w-6 items-center justify-center rounded border border-slate-200 ${bgColor} ${color}`}>
        {icon}
      </div>
      <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
    </div>
  );
}
