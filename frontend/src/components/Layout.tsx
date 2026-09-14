import { ReactFlowProvider } from '@xyflow/react';
import { ChatPanel } from './ChatPanel';
import { DashboardPanel } from './DashboardPanel';
import { ApprovalModal } from './ApprovalModal';
import { Cpu, Shield, Sparkles } from 'lucide-react';
import { useAgentWebSocket } from '../hooks/useAgentWebSocket';

export function Layout() {
  const {
    messages,
    nodes,
    edges,
    stats,
    isProcessing,
    isConnected,
    policy,
    runtime,
    pendingApproval,
    sendMessage,
    sendApproval,
    clearMessages,
  } = useAgentWebSocket();

  return (
    <div className="flex h-screen w-screen flex-col bg-[var(--color-bg-primary)] grid-bg">
      <header className="
        flex shrink-0 items-center justify-between border-b border-[var(--color-border-subtle)]
        bg-white/85 px-8 py-4 backdrop-blur-xl
      ">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-700 shadow-sm">
            <Shield size={22} />
            <div className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-wide text-[var(--color-text-primary)]">
              AI Agent 合规轨迹可视化系统
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-muted)]">
              Multi-Agent Compliance Trajectory Visualizer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2.5 rounded-lg border border-[var(--color-border-subtle)] bg-white px-4 py-2 shadow-sm">
            <Cpu size={15} className="text-sky-600" />
            <span className="text-sm text-[var(--color-text-secondary)]">
              通用规则平台 · {runtime?.mockMode ? 'Mock 演示' : '实时模式'} · 逐步播放 {runtime?.eventDelayMs ?? 0}ms
            </span>
          </div>
          <div className={`flex items-center gap-2 rounded-lg border px-4 py-2 shadow-sm ${
            runtime?.llmEnabled
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-slate-200 bg-white text-slate-500'
          }`}>
            <Sparkles size={15} />
            <span className="text-sm font-medium">
              {runtime?.llmEnabled ? `${runtime?.model ?? 'DeepSeek'} 已接入` : 'DeepSeek 未配置'}
            </span>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
            isConnected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}>
            <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-sm font-medium">
              {isConnected ? '系统在线 (已连接后端)' : '连接断开'}
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <aside className="
          flex w-[480px] min-w-[420px] shrink-0 flex-col
          border-r border-[var(--color-border-subtle)] bg-white
        ">
          <ChatPanel
            messages={messages}
            isProcessing={isProcessing}
            onSend={sendMessage}
            onClear={clearMessages}
          />
        </aside>

        <div className="w-px bg-gradient-to-b from-sky-200 via-indigo-100 to-emerald-100" />

        <section className="flex-1 flex flex-col overflow-hidden relative">
          <ReactFlowProvider>
            <DashboardPanel nodes={nodes} edges={edges} stats={stats} policy={policy} />
          </ReactFlowProvider>
          <ApprovalModal request={pendingApproval} onResolve={sendApproval} />
        </section>
      </main>
    </div>
  );
}
