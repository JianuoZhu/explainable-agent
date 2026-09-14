import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Wrench, PanelRightOpen } from 'lucide-react';
import type { AgentNodeData } from '../../types';

export function ToolNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-amber-400 !border-amber-600 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className="
        nodrag nopan relative h-[198px] w-[360px] overflow-hidden rounded-lg border border-amber-200
        bg-white px-7 py-6 shadow-sm shadow-slate-200/70
        hover:border-amber-300 hover:shadow-md
        cursor-pointer transition-all duration-300
      "
      >
        <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent" />

        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 animate-ping opacity-60" />
        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-500" />

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg border border-amber-100 bg-amber-50 text-amber-600">
            <Wrench size={18} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold text-amber-600 tracking-wide uppercase">Tool Execution</div>
          </div>
          <div className="text-xs text-slate-400 font-mono">{nodeData.timestamp}</div>
        </div>

        <div className="line-clamp-1 text-sm font-semibold text-slate-950 mb-2.5">
          {nodeData.label}
        </div>

        {nodeData.toolName && (
          <div className="flex items-center gap-2 mb-2.5">
            <code className="text-xs bg-amber-50 text-amber-700 px-3 py-1.5 rounded-md border border-amber-100 font-mono">
              {nodeData.toolName}
            </code>
          </div>
        )}

        {nodeData.toolArgs && (
          <div className="line-clamp-2 text-xs text-slate-600 font-mono bg-slate-50 px-3 py-2 rounded-md mb-2.5 border border-slate-100 whitespace-pre-wrap">
            {nodeData.toolArgs}
          </div>
        )}

        <div className="line-clamp-2 text-xs text-slate-600 leading-relaxed">
          {nodeData.description}
        </div>

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className="
              nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs text-amber-600
              hover:text-amber-700 transition-colors duration-200
              cursor-pointer select-none
            "
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-amber-400 !border-amber-600 !w-3 !h-3" />
    </div>
  );
}
