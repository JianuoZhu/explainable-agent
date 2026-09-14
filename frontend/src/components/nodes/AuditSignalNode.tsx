import { useMemo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { CheckCircle2, CircleAlert, FileWarning, Gavel, ListChecks, PanelRightOpen, Sparkles } from 'lucide-react';
import type { AgentNodeData } from '../../types';

const toneMap = {
  rule: {
    border: 'border-teal-200',
    bg: 'bg-white',
    iconBg: 'border border-teal-100 bg-teal-50 text-teal-600',
    text: 'text-slate-950',
    muted: 'text-teal-600',
    line: 'via-teal-300',
  },
  semantic: {
    border: 'border-violet-200',
    bg: 'bg-white',
    iconBg: 'border border-violet-100 bg-violet-50 text-violet-600',
    text: 'text-slate-950',
    muted: 'text-violet-600',
    line: 'via-violet-300',
  },
  approval: {
    border: 'border-orange-200',
    bg: 'bg-white',
    iconBg: 'border border-orange-100 bg-orange-50 text-orange-600',
    text: 'text-slate-950',
    muted: 'text-orange-600',
    line: 'via-orange-300',
  },
  resolved: {
    border: 'border-sky-200',
    bg: 'bg-white',
    iconBg: 'border border-sky-100 bg-sky-50 text-sky-600',
    text: 'text-slate-950',
    muted: 'text-sky-600',
    line: 'via-sky-300',
  },
};

export function AuditSignalNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;

  const toneKey = useMemo(() => {
    if (nodeData.agentType === 'semantic-audit' || nodeData.agentType === 'llm') return 'semantic';
    if (nodeData.agentType === 'approval-pending') return 'approval';
    if (nodeData.agentType === 'approval-resolved') return 'resolved';
    return 'rule';
  }, [nodeData.agentType]);
  const tone = toneMap[toneKey];

  const icon = useMemo(() => {
    if (nodeData.agentType === 'llm') return <Sparkles size={18} />;
    if (nodeData.agentType === 'semantic-audit') return <Gavel size={18} />;
    if (nodeData.agentType === 'approval-pending') return <CircleAlert size={18} />;
    if (nodeData.agentType === 'approval-resolved') return <CheckCircle2 size={18} />;
    return <ListChecks size={18} />;
  }, [nodeData.agentType]);

  const title = nodeData.agentType === 'llm' ? 'DeepSeek LLM Worker' : 'Pre-execution Audit';

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-cyan-300 !border-cyan-700 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className={`
        ${tone.bg}
        border ${tone.border}
        nodrag nopan relative h-[208px] w-[380px] overflow-hidden rounded-lg px-7 py-6
        shadow-sm shadow-slate-200/70 hover:shadow-md
        cursor-pointer transition-all duration-300
      `}
      >
        <div className={`absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent ${tone.line} to-transparent`} />

        <div className="flex items-center gap-3 mb-4">
          <div className={`flex items-center justify-center w-9 h-9 rounded-lg ${tone.iconBg}`}>
            {icon}
          </div>
          <div className="flex-1">
            <div className={`text-xs font-semibold tracking-wide uppercase ${tone.muted}`}>{title}</div>
          </div>
          <div className="text-xs font-mono text-slate-400">{nodeData.timestamp}</div>
        </div>

        <div className={`line-clamp-1 text-sm font-semibold mb-2.5 ${tone.text}`}>
          {nodeData.label}
        </div>

        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {nodeData.riskLevel && (
            <span className="text-[11px] px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-600 uppercase">
              {nodeData.riskLevel}
            </span>
          )}
          {nodeData.decision && (
            <span className="text-[11px] px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-600">
              {nodeData.decision}
            </span>
          )}
          {nodeData.approvalId && (
            <span className="text-[11px] px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-600 font-mono">
              {nodeData.approvalId}
            </span>
          )}
        </div>

        <div className="line-clamp-3 min-h-[4rem] text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-lg px-4 py-3 border border-slate-100">
          {nodeData.description}
        </div>

        {nodeData.findings && nodeData.findings.length > 0 && (
          <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">
            <FileWarning size={14} className="mt-0.5 shrink-0" />
            <span>{nodeData.findings.length} 条规则命中</span>
          </div>
        )}

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className={`nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs ${tone.muted} hover:text-slate-700 transition-colors`}
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-cyan-300 !border-cyan-700 !w-3 !h-3" />
    </div>
  );
}
