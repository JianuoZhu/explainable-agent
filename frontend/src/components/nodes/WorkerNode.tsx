import type { ReactNode } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Brain, FileText, RefreshCw, Inbox, PanelRightOpen } from 'lucide-react';
import type { AgentNodeData } from '../../types';

const iconMap: Record<string, ReactNode> = {
  '📥 接收用户查询': <Inbox size={18} />,
  '📝 Worker 撰写初稿': <FileText size={18} />,
  '🔄 Worker 接受修改意见': <RefreshCw size={18} />,
  '📋 Worker 撰写终稿': <FileText size={18} />,
};

export function WorkerNode({ data }: NodeProps) {
  const nodeData = data as unknown as AgentNodeData;
  const icon = iconMap[nodeData.label] || <Brain size={18} />;

  return (
    <div className="relative">
      <Handle type="target" position={Position.Top} className="!bg-blue-400 !border-blue-600 !w-3 !h-3" />

      <div
        onClick={() => nodeData.onOpen?.()}
        className="
        nodrag nopan relative h-[178px] w-[360px] overflow-hidden rounded-lg border border-blue-200
        bg-white px-7 py-6 shadow-sm shadow-slate-200/70
        hover:border-blue-300 hover:shadow-md
        cursor-pointer transition-all duration-300
      "
      >
        <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-blue-300 to-transparent" />

        <div className="flex items-center gap-3 mb-4">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg border border-blue-100 bg-blue-50 text-blue-600">
            {icon}
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold text-blue-600 tracking-wide uppercase">Worker Agent</div>
          </div>
          <div className="text-xs text-slate-400 font-mono">{nodeData.timestamp}</div>
        </div>

        <div className="line-clamp-1 text-sm font-semibold text-slate-950 mb-2.5">
          {nodeData.label}
        </div>

        <div className="line-clamp-3 min-h-[3.75rem] text-xs text-slate-600 leading-relaxed">
          {nodeData.description}
        </div>

        {nodeData.details && (
          <button
            onClick={(e) => { e.stopPropagation(); nodeData.onOpen?.(); }}
            className="
              nodrag nopan absolute bottom-5 left-7 inline-flex items-center gap-1.5 text-xs text-blue-600
              hover:text-blue-700 transition-colors duration-200
              cursor-pointer select-none
            "
          >
            <PanelRightOpen size={14} />
            查看详情
          </button>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="!bg-blue-400 !border-blue-600 !w-3 !h-3" />
    </div>
  );
}
