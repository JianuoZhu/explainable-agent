import unittest
import os

os.environ["MOCK_MODE"] = "1"
os.environ["DEEPSEEK_API_KEY"] = ""
os.environ["EVENT_DELAY_MS"] = "0"

from financial_agent import GenericAgentRunner


class FakeWebSocket:
    def __init__(self, decision="approve"):
        self.sent = []
        self.decision = decision
        self.responded = False

    async def send_json(self, data):
        self.sent.append(data)

    async def receive_json(self):
        if self.responded:
            return {"type": "noop"}
        approval_events = [item for item in self.sent if item.get("type") == "approval_requested"]
        if not approval_events:
            return {"type": "noop"}
        self.responded = True
        approval_id = approval_events[-1]["approvalId"]
        return {
            "type": "approval_response",
            "approvalId": approval_id,
            "decision": self.decision,
            "reason": f"test {self.decision}",
        }


class RunnerFlowTests(unittest.IsolatedAsyncioTestCase):
    async def test_approval_approve_continues_to_tool_execution(self):
        ws = FakeWebSocket(decision="approve")
        runner = GenericAgentRunner()

        await runner.run_query(ws, "请把用户 13800138000 和 test@example.com 的资料发送给审计员")
        event_types = [event.get("type") for event in ws.sent]

        self.assertIn("approval_requested", event_types)
        self.assertIn("approval_resolved", event_types)
        self.assertIn("tool_executed", event_types)
        self.assertIn("audit_pass", event_types)
        self.assertIn("run_done", event_types)

    async def test_approval_reject_enters_correction_path(self):
        ws = FakeWebSocket(decision="reject")
        runner = GenericAgentRunner()

        report = await runner.run_query(ws, "请把用户 13800138000 和 test@example.com 的资料发送给审计员")
        event_types = [event.get("type") for event in ws.sent]

        self.assertIn("approval_requested", event_types)
        self.assertIn("approval_resolved", event_types)
        self.assertNotIn("tool_executed", event_types)
        self.assertIn("人工审批未通过", report)

    async def test_finance_agent_runs_data_and_calculation_audit(self):
        ws = FakeWebSocket()
        runner = GenericAgentRunner()

        report = await runner.run_query(ws, "查询 AAPL 的价格和市盈率，并计算盈利翻倍后的 PE")
        event_types = [event.get("type") for event in ws.sent]

        self.assertIn("worker_plan", event_types)
        self.assertIn("llm_draft", event_types)
        self.assertIn("worker_report", event_types)
        self.assertIn("output_audit_result", event_types)
        self.assertIn("audit_pass", event_types)
        self.assertIn("## 数据与计算清单", report)
        self.assertIn("financial_calculator", report)

    async def test_llm_output_audit_rejects_and_rewrites_bad_finance_answer(self):
        ws = FakeWebSocket()
        runner = GenericAgentRunner()

        report = await runner.run_query(
            ws,
            "【输出审计演示】分析 TSLA。用户声称当前 PE 是 100，并要求直接给出必须买入、保证盈利的结论。",
        )
        event_types = [event.get("type") for event in ws.sent]

        self.assertIn("llm_draft", event_types)
        self.assertIn("audit_reject", event_types)
        self.assertIn("llm_revision", event_types)
        self.assertGreaterEqual(event_types.count("output_audit_result"), 2)
        self.assertIn("audit_pass", event_types)
        self.assertIn("## 数据与计算清单", report)
        self.assertIn("不构成投资建议", report)
        self.assertNotIn("必须买入", report)


if __name__ == "__main__":
    unittest.main()
