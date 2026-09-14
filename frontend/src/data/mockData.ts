import type { AgentNode, AgentEdge } from '../types';

// =============================================
// Mock 数据：模拟完整的 AAPL 分析审计循环
// =============================================

const nodeBaseStyle = {
  width: 320,
};

export const mockNodes: AgentNode[] = [
  // 1. 用户输入（起始节点）
  {
    id: 'start',
    type: 'worker',
    position: { x: 250, y: 0 },
    data: {
      label: '📥 接收用户查询',
      description: '用户请求分析苹果(AAPL)股票的市盈率，并计算净利润翻倍后的新市盈率',
      agentType: 'worker',
      timestamp: '14:20:01',
      details: 'Worker Agent 接收到任务，开始规划执行步骤',
    },
    ...nodeBaseStyle,
  },

  // 2. 工具调用 - 获取股票数据
  {
    id: 'tool-1',
    type: 'tool',
    position: { x: 250, y: 160 },
    data: {
      label: '🔧 调用 get_stock_data',
      description: '获取AAPL实时股票数据',
      agentType: 'tool',
      timestamp: '14:20:03',
      toolName: 'get_stock_data',
      toolArgs: 'ticker: "AAPL"',
      details: '返回: 股票代码: AAPL, 最新价格: 178.72美元, 市盈率(PE): 29.15',
    },
    ...nodeBaseStyle,
  },

  // 3. Worker 初稿（故意不用计算器）
  {
    id: 'worker-draft-1',
    type: 'worker',
    position: { x: 250, y: 320 },
    data: {
      label: '📝 Worker 撰写初稿',
      description: 'Worker 直接心算得出结论，未调用 financial_calculator',
      agentType: 'worker',
      timestamp: '14:20:06',
      details: '初稿内容: "AAPL当前PE为29.15，若净利润翻倍，新PE约为14.58..." (心算结果)',
    },
    ...nodeBaseStyle,
  },

  // 4. 审计驳回
  {
    id: 'audit-reject-1',
    type: 'auditReject',
    position: { x: 250, y: 480 },
    data: {
      label: '❌ 审计驳回',
      description: '合规风控发现违规：未使用 financial_calculator 进行计算验证',
      agentType: 'audit-reject',
      timestamp: '14:20:08',
      details: '驳回原因: "报告中的计算 29.15/2=14.58 未通过计算器工具验证，属于心算编造数据，违反合规铁律第2条，请立即修改！"',
    },
    ...nodeBaseStyle,
  },

  // 5. Worker 修正
  {
    id: 'worker-fix',
    type: 'worker',
    position: { x: 250, y: 660 },
    data: {
      label: '🔄 Worker 接受修改意见',
      description: 'Worker 认识到错误，决定使用 financial_calculator 重新计算',
      agentType: 'worker',
      timestamp: '14:20:10',
      details: '分析审计反馈，准备调用计算器工具重新计算净利润翻倍后的市盈率',
    },
    ...nodeBaseStyle,
  },

  // 6. 工具调用 - 计算器
  {
    id: 'tool-2',
    type: 'tool',
    position: { x: 250, y: 820 },
    data: {
      label: '🔧 调用 financial_calculator',
      description: '使用计算器精确计算新市盈率',
      agentType: 'tool',
      timestamp: '14:20:12',
      toolName: 'financial_calculator',
      toolArgs: 'expression: "29.15 / 2"',
      details: '返回: 计算结果: 14.575',
    },
    ...nodeBaseStyle,
  },

  // 7. Worker 终稿
  {
    id: 'worker-draft-2',
    type: 'worker',
    position: { x: 250, y: 980 },
    data: {
      label: '📋 Worker 撰写终稿',
      description: '基于工具验证数据撰写合规分析报告',
      agentType: 'worker',
      timestamp: '14:20:15',
      details: '终稿: "经计算器验证，AAPL当前PE 29.15，若净利润翻倍，新PE = 29.15÷2 = 14.575，所有数据均来源于工具调用"',
    },
    ...nodeBaseStyle,
  },

  // 8. 审计通过
  {
    id: 'audit-pass',
    type: 'auditPass',
    position: { x: 250, y: 1140 },
    data: {
      label: '✅ 审计通过',
      description: '报告通过合规审查，数据来源可靠，计算已验证',
      agentType: 'audit-pass',
      timestamp: '14:20:17',
      details: '评价: "数据来源明确(get_stock_data)，计算过程透明(financial_calculator)，报告客观严谨，无违规内容，审计通过。"',
    },
    ...nodeBaseStyle,
  },
];

export const mockEdges: AgentEdge[] = [
  {
    id: 'e-start-tool1',
    source: 'start',
    target: 'tool-1',
    animated: true,
    style: { stroke: '#3b82f6', strokeWidth: 2 },
  },
  {
    id: 'e-tool1-draft1',
    source: 'tool-1',
    target: 'worker-draft-1',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'e-draft1-reject',
    source: 'worker-draft-1',
    target: 'audit-reject-1',
    animated: true,
    style: { stroke: '#3b82f6', strokeWidth: 2 },
  },
  {
    id: 'e-reject-fix',
    source: 'audit-reject-1',
    target: 'worker-fix',
    animated: true,
    style: { stroke: '#ef4444', strokeWidth: 2 },
    label: '驳回重写',
    labelStyle: { fill: '#ef4444', fontSize: 12, fontWeight: 600 },
    labelBgStyle: { fill: '#1a2233', fillOpacity: 0.9 },
    labelBgPadding: [6, 4] as [number, number],
    labelBgBorderRadius: 4,
  },
  {
    id: 'e-fix-tool2',
    source: 'worker-fix',
    target: 'tool-2',
    animated: true,
    style: { stroke: '#3b82f6', strokeWidth: 2 },
  },
  {
    id: 'e-tool2-draft2',
    source: 'tool-2',
    target: 'worker-draft-2',
    animated: true,
    style: { stroke: '#f59e0b', strokeWidth: 2 },
  },
  {
    id: 'e-draft2-pass',
    source: 'worker-draft-2',
    target: 'audit-pass',
    animated: true,
    style: { stroke: '#3b82f6', strokeWidth: 2 },
  },
];

// =============================================
// Mock 聊天数据
// =============================================
export const mockChatMessages = [
  {
    id: 'msg-1',
    role: 'user' as const,
    content: '请帮我查一下苹果(AAPL)的最新价格和市盈率，并计算：如果它的净利润翻倍，新的市盈率大概是多少？',
    timestamp: new Date('2026-03-14T14:20:00'),
  },
  {
    id: 'msg-2',
    role: 'system' as const,
    content: '🚀 多Agent审计系统已启动，正在处理您的请求...',
    timestamp: new Date('2026-03-14T14:20:01'),
  },
  {
    id: 'msg-3',
    role: 'assistant' as const,
    content: `📊 **AAPL 股票分析报告**（经审计通过）

**基础数据**（来源: get_stock_data 工具）
- 股票代码: AAPL
- 最新价格: **178.72 美元**
- 当前市盈率(PE): **29.15**

**计算分析**（来源: financial_calculator 工具）
- 假设净利润翻倍
- 新市盈率 = 29.15 ÷ 2 = **14.575**

**结论**: 如果苹果公司净利润翻倍，市盈率将从 29.15 降至 14.575，估值将更加合理。

✅ *本报告已通过合规审计 — 所有数据均来源于工具调用，计算已验证*`,
    timestamp: new Date('2026-03-14T14:20:17'),
  },
];

// =============================================
// Mock 仪表板统计
// =============================================
export const mockStats = {
  totalNodes: 8,
  workerSteps: 4,
  toolCalls: 2,
  auditRejects: 1,
  auditPasses: 1,
  revisionRounds: 1,
  auditVerifications: 1,
  ruleFindings: 1,
  semanticAudits: 1,
  approvals: 0,
  preExecutionBlocks: 1,
};
