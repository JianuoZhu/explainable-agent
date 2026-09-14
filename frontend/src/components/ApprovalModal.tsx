import { AlertTriangle, Check, X } from 'lucide-react';
import type { ApprovalRequestData } from '../types';

interface ApprovalModalProps {
  request: ApprovalRequestData | null;
  onResolve: (approvalId: string, decision: 'approve' | 'reject', reason?: string) => void;
}

export function ApprovalModal({ request, onResolve }: ApprovalModalProps) {
  if (!request) return null;

  const toolArgs = JSON.stringify(request.tool_call.args, null, 2);
  const findings = request.decision.findings ?? [];

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/25 backdrop-blur-sm px-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-orange-200 bg-white shadow-2xl shadow-slate-300/60">
        <div className="flex items-center gap-3 border-b border-orange-100 bg-orange-50 px-6 py-5">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg border border-orange-100 bg-white text-orange-600">
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-950">高风险操作等待人工审批</h3>
            <p className="mt-1 font-mono text-xs text-orange-600">{request.approval_id}</p>
          </div>
          <div className="ml-auto text-xs text-orange-700">
            {request.timeout_seconds}s 超时拒绝
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">工具调用</div>
            <div className="text-sm text-slate-800 font-mono bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
              {request.tool_call.tool_name}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 mb-1">参数</div>
            <pre className="max-h-36 overflow-auto text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-3 border border-slate-200 whitespace-pre-wrap">
              {toolArgs}
            </pre>
          </div>

          <div>
            <div className="text-xs text-slate-500 mb-1">风险说明</div>
            <div className="text-sm text-orange-900 leading-relaxed bg-orange-50 rounded-lg px-4 py-3 border border-orange-100">
              {request.decision.reason}
            </div>
          </div>

          {findings.length > 0 && (
            <div className="grid gap-2">
              {findings.map((finding) => (
                <div key={finding.rule_id} className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-orange-700">{finding.rule_id}</span>
                    <span className="text-xs text-slate-500">{finding.severity}</span>
                  </div>
                  <div className="mt-1 text-sm text-slate-800">{finding.title}</div>
                  <div className="mt-1 text-xs text-slate-500">{finding.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            onClick={() => onResolve(request.approval_id, 'reject', '人工拒绝执行。')}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm text-red-700 transition-colors hover:bg-red-50"
          >
            <X size={16} />
            拒绝
          </button>
          <button
            onClick={() => onResolve(request.approval_id, 'approve', '人工批准执行。')}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-600 px-4 py-2 text-sm text-white transition-colors hover:bg-emerald-500"
          >
            <Check size={16} />
            批准执行
          </button>
        </div>
      </div>
    </div>
  );
}
