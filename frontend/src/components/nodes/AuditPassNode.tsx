import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ShieldCheck, PanelRightOpen } from 'lucide-react';
import type { AgentNodeData } from '../../types';

export function AuditPassNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-emerald-400 !border-emerald-600 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className="
        nodrag nopan relative h-[178px] w-[360px] overflow-hidden rounded-lg border border-emerald-200
        bg-white px-7 py-6 shadow-sm shadow-slate-200/70
        hover:border-emerald-300 hover:shadow-md
        cursor-pointer transition-all duration-300
      "
      >
        <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />

        <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center border border-emerald-200">
          <ShieldCheck size={12} className="text-emerald-600" />
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-600">
            <ShieldCheck size={18} />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold text-emerald-600 tracking-wide uppercase">Audit Passed</div>
          </div>
          <div className="text-xs text-slate-400 font-mono">{nodeData.timestamp}</div>
        </div>

        <div className="line-clamp-1 text-sm font-bold text-slate-950 mb-3">
          {nodeData.label}
        </div>

        <div className="
          line-clamp-2 text-xs text-emerald-800 leading-relaxed
          bg-emerald-50 rounded-lg px-4 py-3
          border border-emerald-100
        ">
          {nodeData.description}
        </div>

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className="
              nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs text-emerald-600
              hover:text-emerald-700 transition-colors duration-200
              cursor-pointer select-none
            "
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

    </div>
  );
}
