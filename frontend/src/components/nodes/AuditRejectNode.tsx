import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ShieldAlert, PanelRightOpen } from 'lucide-react';
import type { AgentNodeData } from '../../types';

export function AuditRejectNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-red-400 !border-red-600 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className="
        nodrag nopan relative h-[178px] w-[360px] overflow-hidden rounded-lg border border-red-200
        bg-white px-7 py-6 shadow-sm shadow-slate-200/70
        hover:border-red-300 hover:shadow-md
        cursor-pointer transition-all duration-300
      "
      >
        <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-red-300 to-transparent" />

        <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 animate-pulse" />

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg border border-red-100 bg-red-50 text-red-600">
            <ShieldAlert size={18} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold text-red-600 tracking-wide uppercase">Auditor Rejection</div>
          </div>
          <div className="text-xs text-slate-400 font-mono">{nodeData.timestamp}</div>
        </div>

        <div className="line-clamp-1 text-sm font-bold text-slate-950 mb-3">
          {nodeData.label}
        </div>

        <div className="
          line-clamp-2 text-xs text-red-800 leading-relaxed
          bg-red-50 rounded-lg px-4 py-3
          border border-red-100
        ">
          {nodeData.description}
        </div>

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className="
              nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs text-red-600
              hover:text-red-700 transition-colors duration-200
              cursor-pointer select-none
            "
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-red-400 !border-red-600 !w-3 !h-3" />
    </div>
  );
}
