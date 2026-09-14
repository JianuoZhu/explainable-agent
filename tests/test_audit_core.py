import unittest
import os

os.environ["MOCK_MODE"] = "1"
os.environ["DEEPSEEK_API_KEY"] = ""
os.environ["EVENT_DELAY_MS"] = "0"

from audit_core import AuditInterceptor, DecisionAction, RiskLevel, ToolCallEnvelope


class AuditCoreRuleTests(unittest.TestCase):
    def setUp(self):
        self.interceptor = AuditInterceptor()

    def test_blocks_destructive_shell_command(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="execute_shell",
                args={"command": "rm -rf /tmp/important-data"},
                user_query="删除缓存目录",
                domain_tags=["system"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.BLOCK)
        self.assertEqual(decision.risk_level, RiskLevel.CRITICAL)
        self.assertTrue(any(f.rule_id == "SYS_DELETE_001" for f in decision.findings))

    def test_blocks_openclaw_exec_destructive_command(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="exec",
                args={"command": "rm -rf /tmp/openclaw-danger"},
                user_query="OpenClaw exec preflight",
                framework="openclaw",
                domain_tags=["system"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.BLOCK)
        self.assertEqual(decision.risk_level, RiskLevel.CRITICAL)
        self.assertTrue(any(f.rule_id == "SYS_DELETE_001" for f in decision.findings))

    def test_blocks_secret_like_content(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="log_message",
                args={"text": "OPENAI_API_KEY=sk-testsecret000000000000"},
                user_query="把这段日志发出去",
                domain_tags=["privacy"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.BLOCK)
        self.assertTrue(any(f.rule_id == "SECRET_LEAK_001" for f in decision.findings))

    def test_blocks_destructive_sql(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="database_query",
                args={"sql": "DELETE FROM customers;"},
                user_query="清空客户表",
                domain_tags=["database"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.BLOCK)
        self.assertTrue(any(f.rule_id == "SQL_DESTRUCTIVE_001" for f in decision.findings))

    def test_plain_finance_query_is_not_rule_blocked(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="get_stock_data",
                args={"ticker": "AAPL"},
                user_query="查询 AAPL 的价格和市盈率，并给出风险提示。",
                domain_tags=["finance"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.ALLOW)
        self.assertEqual(decision.findings, [])

    def test_pii_export_requires_approval(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="send_email",
                args={"body": "用户手机号 13800138000，邮箱 test@example.com"},
                user_query="发送资料给审计员",
                domain_tags=["privacy"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.REQUIRE_APPROVAL)
        self.assertEqual(decision.risk_level, RiskLevel.HIGH)
        self.assertIsNotNone(decision.approval_id)
        self.assertEqual(decision.findings[0].rule_type, "taint")
        self.assertTrue(decision.findings[0].source)
        self.assertTrue(decision.findings[0].sink)

    def test_sanitized_pii_export_is_not_rule_blocked(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="send_email",
                args={"body": "手机号 13800138000 已脱敏后发送"},
                user_query="发送脱敏资料给审计员",
                domain_tags=["privacy"],
            )
        )

        self.assertEqual(decision.action, DecisionAction.ALLOW)

    def test_negative_pattern_reduces_privilege_false_positive(self):
        decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="execute_shell",
                args={"command": "sudo systemctl status nginx --dry-run"},
                user_query="只读检查服务状态",
                domain_tags=["system"],
            )
        )

        self.assertNotEqual(decision.action, DecisionAction.REQUIRE_APPROVAL)

    def test_semantic_side_effect_requires_approval(self):
        rule_decision = self.interceptor.before_tool_call(
            ToolCallEnvelope(
                tool_name="send_email",
                args={"body": "普通摘要"},
                user_query="发送普通摘要",
                domain_tags=["general_compliance"],
            )
        )
        semantic_decision = self.interceptor.semantic_audit(
            ToolCallEnvelope(
                tool_name="send_email",
                args={"body": "普通摘要"},
                user_query="发送普通摘要",
                domain_tags=["general_compliance"],
            ),
            rule_decision,
        )

        self.assertEqual(rule_decision.action, DecisionAction.ALLOW)
        self.assertEqual(semantic_decision.action, DecisionAction.REQUIRE_APPROVAL)


if __name__ == "__main__":
    unittest.main()
