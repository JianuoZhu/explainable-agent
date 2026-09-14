import { SlidersHorizontal } from 'lucide-react';
import type { PolicyInfo } from '../types';

interface PolicyPanelProps {
  policy: PolicyInfo | null;
}

export function PolicyPanel({ policy }: PolicyPanelProps) {
  if (!policy) {
    return (
      <div className="border-b border-[var(--color-border-subtle)] px-5 py-3 text-xs text-[var(--color-text-muted)]">
        等待策略快照...
      </div>
    );
  }

  const visibleRules = policy.rules.slice(0, 5);

  return (
    <div className="border-b border-[var(--color-border-subtle)] bg-white/60 px-5 py-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg border border-teal-100 bg-teal-50 text-teal-600">
          <SlidersHorizontal size={16} />
        </div>
        <div>
          <div className="text-sm font-semibold text-[var(--color-text-primary)]">策略规则集</div>
          <div className="text-xs text-[var(--color-text-muted)]">
            {policy.version} · {policy.ruleCount} 条规则 · 语义审计 {policy.semanticAuditEnabled ? '开启' : '关闭'}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {policy.domains.map((domain) => (
          <span key={domain} className="text-[11px] px-2 py-1 rounded border border-slate-200 bg-white text-slate-600">
            {domain}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-2">
        {visibleRules.map((rule) => (
          <div key={rule.id} className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <div className="truncate font-mono text-[10px] text-teal-700">{rule.id}</div>
            <div className="mt-1 truncate text-xs text-slate-800">{rule.title}</div>
            <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
              <span>{rule.severity}</span>
              <span>{rule.action}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
