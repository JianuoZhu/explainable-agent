import { Activity, Brain, Wrench, ShieldAlert, ShieldCheck, GitBranch, Search, ListChecks, CircleAlert, Ban, Sparkles } from 'lucide-react';
import type { DashboardStats } from '../types';

interface StatsBarProps {
  stats: DashboardStats;
}

const statItems = [
  { key: 'totalNodes',    label: '总节点',    icon: Activity,    color: 'text-sky-600',     bgColor: 'bg-sky-50' },
  { key: 'workerSteps',   label: 'Worker步骤', icon: Brain,      color: 'text-blue-600',    bgColor: 'bg-blue-50' },
  { key: 'toolCalls',     label: '工具调用',    icon: Wrench,     color: 'text-amber-600',   bgColor: 'bg-amber-50' },
  { key: 'ruleFindings',  label: '规则命中',    icon: ListChecks, color: 'text-teal-600',    bgColor: 'bg-teal-50' },
  { key: 'semanticAudits', label: '语义审计',   icon: Search,     color: 'text-violet-600',  bgColor: 'bg-violet-50' },
  { key: 'llmCalls',       label: '大模型调用',  icon: Sparkles,   color: 'text-indigo-600',  bgColor: 'bg-indigo-50' },
  { key: 'approvals',     label: '人工审批',    icon: CircleAlert, color: 'text-orange-600', bgColor: 'bg-orange-50' },
  { key: 'preExecutionBlocks', label: '预执行拦截', icon: Ban,    color: 'text-red-600',     bgColor: 'bg-red-50' },
  { key: 'auditVerifications', label: '审计验证', icon: Search,  color: 'text-indigo-600',  bgColor: 'bg-indigo-50' },
  { key: 'auditRejects',  label: '审计驳回',    icon: ShieldAlert, color: 'text-red-600',    bgColor: 'bg-red-50' },
  { key: 'auditPasses',   label: '审计通过',    icon: ShieldCheck, color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
  { key: 'revisionRounds', label: '修改轮次',   icon: GitBranch,   color: 'text-fuchsia-600', bgColor: 'bg-fuchsia-50' },
] as const;

export function StatsBar({ stats }: StatsBarProps) {
  return (
    <div className="flex items-center gap-3 overflow-x-auto bg-white/70 px-5 py-3">
      {statItems.map((item) => {
        const Icon = item.icon;
        const value = stats[item.key as keyof DashboardStats];
        return (
          <div
            key={item.key}
            className="
              flex items-center gap-3 px-4 py-3
              min-w-fit rounded-lg border border-[var(--color-border-subtle)]
              bg-white shadow-sm hover:border-[var(--color-border-glow)]
              transition-all duration-200
            "
          >
            <div className={`flex h-8 w-8 items-center justify-center rounded-md border border-slate-100 ${item.bgColor} ${item.color}`}>
              <Icon size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">{item.label}</span>
              <span className={`text-lg font-bold leading-tight ${item.color}`}>{value}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
