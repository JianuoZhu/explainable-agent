import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Search, PanelRightOpen } from 'lucide-react';
import type { AgentNodeData } from '../../types';

export function AuditorVerifyNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-violet-400 !border-violet-600 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className="
        nodrag nopan relative h-[190px] w-[370px] overflow-hidden rounded-lg border border-indigo-200
        bg-white px-7 py-6 shadow-sm shadow-slate-200/70
        hover:border-indigo-300 hover:shadow-md
        cursor-pointer transition-all duration-300
      "
      >
        <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-indigo-300 to-transparent" />

        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-indigo-400 animate-ping opacity-60" />
        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-indigo-500" />

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
            <Search size={18} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold text-indigo-600 tracking-wide uppercase">Audit Verification</div>
          </div>
          <div className="text-xs text-slate-400 font-mono">{nodeData.timestamp}</div>
        </div>

        <div className="line-clamp-1 text-sm font-semibold text-slate-950 mb-2.5">
          {nodeData.label}
        </div>

        {nodeData.toolName && (
          <div className="flex items-center gap-2 mb-2.5">
            <code className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-md border border-indigo-100 font-mono">
              {nodeData.toolName}
            </code>
          </div>
        )}

        <div className="line-clamp-3 min-h-[3.75rem] text-xs text-slate-600 leading-relaxed">
          {nodeData.description}
        </div>

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className="
              nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs text-indigo-600
              hover:text-indigo-700 transition-colors duration-200
              cursor-pointer select-none
            "
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-violet-400 !border-violet-600 !w-3 !h-3" />
    </div>
  );
}
