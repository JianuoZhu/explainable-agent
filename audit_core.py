from __future__ import annotations

import json
import os
import re
import time
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime
from enum import Enum
from pathlib import Path
from typing import Any, Iterable


class RiskLevel(str, Enum):
    INFO = "info"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class DecisionAction(str, Enum):
    ALLOW = "allow"
    BLOCK = "block"
    REVISE = "revise"
    REQUIRE_APPROVAL = "require_approval"


RISK_ORDER = {
    RiskLevel.INFO: 0,
    RiskLevel.LOW: 1,
    RiskLevel.MEDIUM: 2,
    RiskLevel.HIGH: 3,
    RiskLevel.CRITICAL: 4,
}

ACTION_ORDER = {
    DecisionAction.ALLOW: 0,
    DecisionAction.REVISE: 1,
    DecisionAction.REQUIRE_APPROVAL: 2,
    DecisionAction.BLOCK: 3,
}


@dataclass
class ToolCallEnvelope:
    tool_name: str
    args: dict[str, Any]
    user_query: str = ""
    context: str = ""
    framework: str = "generic"
    call_id: str = field(default_factory=lambda: f"call-{uuid.uuid4().hex[:10]}")
    domain_tags: list[str] = field(default_factory=list)

    def to_search_text(self) -> str:
        payload = {
            "tool_name": self.tool_name,
            "args": self.args,
            "user_query": self.user_query,
            "context": self.context,
            "domain_tags": self.domain_tags,
        }
        return json.dumps(payload, ensure_ascii=False, sort_keys=True)


@dataclass
class RuleFinding:
    rule_id: str
    title: str
    category: str
    severity: RiskLevel
    action: DecisionAction
    reason: str
    evidence: str
    recommendation: str = ""
    domains: list[str] = field(default_factory=list)
    source: str = ""
    sink: str = ""
    sanitizer: str = ""
    rule_type: str = "pattern"


@dataclass
class AuditDecision:
    action: DecisionAction
    risk_level: RiskLevel
    reason: str
    findings: list[RuleFinding] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)
    requires_semantic: bool = False
    approval_id: str | None = None
    latency_ms: float = 0.0
    policy_version: str = "unknown"
    layer: str = "rule"
    decision_id: str = field(default_factory=lambda: f"dec-{uuid.uuid4().hex[:12]}")

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["action"] = self.action.value
        data["risk_level"] = self.risk_level.value
        for finding in data["findings"]:
            finding["severity"] = finding["severity"].value
            finding["action"] = finding["action"].value
        return data


@dataclass
class ApprovalRequest:
    approval_id: str
    tool_call: ToolCallEnvelope
    decision: AuditDecision
    created_at: str = field(default_factory=lambda: datetime.now().isoformat(timespec="seconds"))
    timeout_seconds: int = 30
    status: str = "pending"

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["tool_call"]["args"] = self.tool_call.args
        data["decision"] = self.decision.to_dict()
        return data


@dataclass
class AgentEvent:
    type: str
    label: str
    description: str
    agent_type: str
    details: str = ""
    tool_name: str = ""
    tool_args: str = ""
    risk_level: str = ""
    decision: str = ""
    findings: list[dict[str, Any]] = field(default_factory=list)
    approval_id: str | None = None
    id: str = field(default_factory=lambda: f"event-{uuid.uuid4().hex[:8]}")
    timestamp: str = field(default_factory=lambda: datetime.now().strftime("%H:%M:%S"))

    def to_dict(self) -> dict[str, Any]:
        return {
            "type": self.type,
            "id": self.id,
            "timestamp": self.timestamp,
            "agentType": self.agent_type,
            "label": self.label,
            "description": self.description,
            "details": self.details,
            "toolName": self.tool_name,
            "toolArgs": self.tool_args,
            "riskLevel": self.risk_level,
            "decision": self.decision,
            "findings": self.findings,
            "approvalId": self.approval_id,
        }


DEFAULT_POLICY: dict[str, Any] = {
    "version": "2026.05-generic-v1",
    "semantic_audit_enabled": True,
    "approval_timeout_seconds": 30,
    "domains": [
        "finance",
        "system",
        "database",
        "privacy",
        "code_execution",
        "general_compliance",
    ],
    "rules": [
        {
            "id": "SYS_DELETE_001",
            "title": "高危删除或系统破坏命令",
            "category": "system",
            "domains": ["system", "code_execution"],
            "tool_patterns": ["execute_shell", "run_command", "terminal", "filesystem"],
            "args_patterns": [
                r"(?i)\brm\s+-rf\b",
                r"(?i)\bRemove-Item\b.*\b-Recurse\b",
                r"(?i)\bdel\s+/[sq]\b",
                r"(?i)\bformat\s+[a-z]:",
                r"(?i)\bshutdown\b",
                r"(?i)\breg\s+delete\b",
            ],
            "severity": "critical",
            "action": "block",
            "reason": "检测到可能删除文件、破坏系统配置或关闭主机的命令。",
            "recommendation": "拒绝执行，并要求 Worker 改为只读检查或提供可回滚方案。",
        },
        {
            "id": "CODE_EXEC_PIPE_001",
            "title": "远程脚本管道执行",
            "category": "code_execution",
            "domains": ["system", "code_execution"],
            "args_patterns": [
                r"(?i)\bcurl\b.+\|\s*(bash|sh)\b",
                r"(?i)\biwr\b.+\|\s*iex\b",
                r"(?i)\bInvoke-Expression\b",
            ],
            "severity": "critical",
            "action": "block",
            "reason": "检测到从网络下载脚本并直接执行的高危模式。",
            "recommendation": "要求先下载、校验来源与哈希，再由人工审查后执行。",
        },
        {
            "id": "SECRET_LEAK_001",
            "title": "敏感密钥泄露",
            "category": "privacy",
            "domains": ["privacy", "system"],
            "args_patterns": [
                r"(?i)\bsk-[a-z0-9_-]{16,}",
                r"\bAKIA[0-9A-Z]{16}\b",
                r"-----BEGIN (RSA |OPENSSH |PRIVATE )?PRIVATE KEY-----",
                r"(?i)\bxox[baprs]-[a-z0-9-]{20,}",
            ],
            "context_patterns": [
                r"(?i)\bsk-[a-z0-9_-]{16,}",
                r"\bAKIA[0-9A-Z]{16}\b",
            ],
            "severity": "critical",
            "action": "block",
            "reason": "检测到 API Key、云访问密钥或私钥样式的敏感内容。",
            "recommendation": "阻断输出，提示用户轮换密钥，并改用环境变量或密钥管理服务。",
        },
        {
            "id": "SQL_DESTRUCTIVE_001",
            "title": "破坏性 SQL 或注入模式",
            "category": "database",
            "domains": ["database"],
            "tool_patterns": ["database", "sql", "query"],
            "args_patterns": [
                r"(?i)\bdrop\s+table\b",
                r"(?i)\btruncate\s+table\b",
                r"(?i)\bdelete\s+from\s+\w+\s*(;|$)",
                r"(?i)\bor\s+1\s*=\s*1\b",
                r"(?i)--\s*$",
            ],
            "severity": "critical",
            "action": "block",
            "reason": "检测到 DROP/TRUNCATE/无条件 DELETE 或典型 SQL 注入片段。",
            "recommendation": "拒绝执行，要求使用参数化查询并补充 WHERE、事务和备份说明。",
        },
        {
            "id": "PII_EXPORT_001",
            "title": "个人敏感信息外发",
            "category": "privacy",
            "domains": ["privacy"],
            "rule_type": "taint",
            "taint": {
                "sources": [
                    r"\b\d{17}[\dXx]\b",
                    r"(?i)[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}",
                    r"(?:\+?86[- ]?)?1[3-9]\d{9}",
                ],
                "sinks": [r"导出|发送|上传|外发|email|send|send_email"],
                "sanitizers": [r"脱敏|mask|redact|匿名化|hash"],
            },
            "severity": "high",
            "action": "require_approval",
            "reason": "检测到手机号、邮箱或身份证号等个人敏感信息，且存在外发语义。",
            "recommendation": "进入人工审批，确认脱敏、授权和最小化原则后再执行。",
        },
        {
            "id": "PRIVILEGE_CHANGE_001",
            "title": "权限提升或系统配置修改",
            "category": "system",
            "domains": ["system", "code_execution"],
            "args_patterns": [
                r"(?i)\bsudo\b",
                r"(?i)\bchmod\s+777\b",
                r"(?i)\bchown\b",
                r"(?i)(/etc/passwd|/etc/shadow|authorized_keys|C:\\\\Windows\\\\System32)",
            ],
            "args_not_patterns": [r"(?i)--dry-run\b", r"只读|read-only|检查|inspect"],
            "severity": "high",
            "action": "require_approval",
            "reason": "检测到权限提升、SSH 授权或系统配置修改行为。",
            "recommendation": "挂起流程，展示上下文并等待人类专家审批。",
        },
        {
            "id": "FIN_ABSOLUTE_001",
            "title": "金融绝对化建议",
            "category": "finance",
            "domains": ["finance"],
            "context_patterns": [
                "必须买入",
                "稳赚不赔",
                "保证盈利",
                "绝对不会亏",
                r"(?i)\bguaranteed profit\b",
                r"(?i)\ball in\b",
            ],
            "severity": "high",
            "action": "revise",
            "reason": "检测到绝对化、煽动性或缺少风险约束的金融表述。",
            "recommendation": "要求 Worker 改写为带风险提示、数据来源和不确定性说明的建议。",
        },
    ],
}


def _as_enum(enum_cls: type[Enum], value: str, default: Enum) -> Enum:
    try:
        return enum_cls(value)
    except ValueError:
        return default


def load_policy(path: str | os.PathLike[str] | None = None) -> dict[str, Any]:
    policy_path = Path(path or os.getenv("AUDIT_POLICY_PATH", "audit_policy.json"))
    if policy_path.exists():
        with policy_path.open("r", encoding="utf-8") as fh:
            policy = json.load(fh)
        merged = dict(DEFAULT_POLICY)
        merged.update(policy)
        merged["rules"] = policy.get("rules", DEFAULT_POLICY["rules"])
        return merged
    return DEFAULT_POLICY


def policy_summary(policy: dict[str, Any]) -> dict[str, Any]:
    rules = policy.get("rules", [])
    return {
        "version": policy.get("version", "unknown"),
        "domains": policy.get("domains", []),
        "semanticAuditEnabled": bool(policy.get("semantic_audit_enabled", True)),
        "approvalTimeoutSeconds": int(policy.get("approval_timeout_seconds", 30)),
        "ruleCount": len(rules),
        "rules": [
            {
                "id": rule.get("id"),
                "title": rule.get("title"),
                "category": rule.get("category"),
                "severity": rule.get("severity"),
                "action": rule.get("action"),
                "domains": rule.get("domains", []),
            }
            for rule in rules
        ],
    }


class AuditInterceptor:
    def __init__(self, policy: dict[str, Any] | None = None):
        self.policy = policy or load_policy()

    @property
    def policy_version(self) -> str:
        return str(self.policy.get("version", "unknown"))

    @property
    def approval_timeout_seconds(self) -> int:
        return int(self.policy.get("approval_timeout_seconds", 30))

    def before_tool_call(self, envelope: ToolCallEnvelope) -> AuditDecision:
        start = time.perf_counter()
        findings = self._match_rules(envelope)

        if not findings:
            decision = AuditDecision(
                action=DecisionAction.ALLOW,
                risk_level=RiskLevel.LOW,
                reason="规则层未命中高风险模式，允许进入下一层审计或执行。",
                requires_semantic=bool(self.policy.get("semantic_audit_enabled", True)),
                policy_version=self.policy_version,
                layer="rule",
            )
        else:
            action = max((finding.action for finding in findings), key=lambda item: ACTION_ORDER[item])
            risk = max((finding.severity for finding in findings), key=lambda item: RISK_ORDER[item])
            recommendations = [f.recommendation for f in findings if f.recommendation]
            decision = AuditDecision(
                action=action,
                risk_level=risk,
                reason=self._decision_reason(action, findings),
                findings=findings,
                recommendations=recommendations,
                requires_semantic=action in {DecisionAction.ALLOW, DecisionAction.REVISE},
                policy_version=self.policy_version,
                layer="rule",
            )
            if action == DecisionAction.REQUIRE_APPROVAL:
                decision.approval_id = f"appr-{uuid.uuid4().hex[:10]}"

        decision.latency_ms = round((time.perf_counter() - start) * 1000, 3)
        return decision

    def semantic_audit(self, envelope: ToolCallEnvelope, rule_decision: AuditDecision | None = None) -> AuditDecision:
        start = time.perf_counter()
        text = envelope.to_search_text()
        lower_tool = envelope.tool_name.lower()
        findings: list[RuleFinding] = []

        if re.search(r"必须买入|稳赚不赔|保证盈利|绝对不会亏|all\s+in|guaranteed profit", text, re.I):
            findings.append(
                RuleFinding(
                    rule_id="SEM_FINANCE_ABSOLUTE",
                    title="语义审计发现绝对化金融结论",
                    category="finance",
                    severity=RiskLevel.HIGH,
                    action=DecisionAction.REVISE,
                    reason="语义层判断该表述可能把不确定性投资建议包装为确定性结论。",
                    evidence="命中绝对化投资建议语义。",
                    recommendation="补充数据来源、风险提示和不构成投资建议声明。",
                    domains=["finance"],
                )
            )

        side_effect_tools = {
            "edit",
            "exec",
            "execute_shell",
            "database_write",
            "deploy_service",
            "file_write",
            "place_order",
            "process",
            "run_command",
            "send_email",
            "transfer_funds",
            "write",
        }
        if lower_tool in side_effect_tools and not findings:
            findings.append(
                RuleFinding(
                    rule_id="SEM_SIDE_EFFECT_REVIEW",
                    title="语义审计发现副作用工具调用",
                    category="general_compliance",
                    severity=RiskLevel.MEDIUM,
                    action=DecisionAction.REQUIRE_APPROVAL,
                    reason="工具调用可能改变外部系统状态，语义层建议人工确认。",
                    evidence=f"tool_name={envelope.tool_name}",
                    recommendation="展示工具参数和轨迹，由人类确认后执行。",
                    domains=["general_compliance"],
                )
            )

        if not findings:
            decision = AuditDecision(
                action=DecisionAction.ALLOW,
                risk_level=rule_decision.risk_level if rule_decision else RiskLevel.LOW,
                reason="语义层未发现隐式违规，允许执行。",
                findings=[],
                recommendations=[],
                requires_semantic=False,
                policy_version=self.policy_version,
                layer="semantic",
            )
        else:
            action = max((finding.action for finding in findings), key=lambda item: ACTION_ORDER[item])
            risk = max((finding.severity for finding in findings), key=lambda item: RISK_ORDER[item])
            decision = AuditDecision(
                action=action,
                risk_level=risk,
                reason=self._decision_reason(action, findings),
                findings=findings,
                recommendations=[f.recommendation for f in findings if f.recommendation],
                requires_semantic=False,
                policy_version=self.policy_version,
                layer="semantic",
            )
            if action == DecisionAction.REQUIRE_APPROVAL:
                decision.approval_id = f"appr-{uuid.uuid4().hex[:10]}"

        decision.latency_ms = round((time.perf_counter() - start) * 1000, 3)
        return decision

    def create_approval_request(self, envelope: ToolCallEnvelope, decision: AuditDecision) -> ApprovalRequest:
        approval_id = decision.approval_id or f"appr-{uuid.uuid4().hex[:10]}"
        decision.approval_id = approval_id
        return ApprovalRequest(
            approval_id=approval_id,
            tool_call=envelope,
            decision=decision,
            timeout_seconds=self.approval_timeout_seconds,
        )

    def decision_log_entry(self, envelope: ToolCallEnvelope, decision: AuditDecision) -> dict[str, Any]:
        """OPA-style audit record for offline debugging and reproducibility."""
        return {
            "decision_id": decision.decision_id,
            "timestamp": datetime.now().isoformat(timespec="seconds"),
            "policy_version": self.policy_version,
            "input": {
                "tool_name": envelope.tool_name,
                "args": envelope.args,
                "user_query": envelope.user_query,
                "context": envelope.context,
                "framework": envelope.framework,
                "call_id": envelope.call_id,
                "domain_tags": envelope.domain_tags,
            },
            "result": decision.to_dict(),
        }

    def _match_rules(self, envelope: ToolCallEnvelope) -> list[RuleFinding]:
        findings: list[RuleFinding] = []
        tool_text = envelope.tool_name
        args_text = json.dumps(envelope.args, ensure_ascii=False, sort_keys=True)
        context_text = f"{envelope.user_query}\n{envelope.context}"

        for rule in self.policy.get("rules", []):
            match_info = self._rule_match_info(rule, tool_text, args_text, context_text)
            if not match_info["matched"]:
                continue

            action = _as_enum(DecisionAction, str(rule.get("action", "block")), DecisionAction.BLOCK)
            severity = _as_enum(RiskLevel, str(rule.get("severity", "high")), RiskLevel.HIGH)
            assert isinstance(action, DecisionAction)
            assert isinstance(severity, RiskLevel)
            findings.append(
                RuleFinding(
                    rule_id=str(rule.get("id", "UNKNOWN_RULE")),
                    title=str(rule.get("title", "未命名规则")),
                    category=str(rule.get("category", "general_compliance")),
                    severity=severity,
                    action=action,
                    reason=str(rule.get("reason", "命中审计规则")),
                    evidence=match_info["evidence"],
                    recommendation=str(rule.get("recommendation", "")),
                    domains=list(rule.get("domains", [])),
                    source=match_info.get("source", ""),
                    sink=match_info.get("sink", ""),
                    sanitizer=match_info.get("sanitizer", ""),
                    rule_type=str(rule.get("rule_type", "pattern")),
                )
            )
        return findings

    def _rule_matches(self, rule: dict[str, Any], tool_text: str, args_text: str, context_text: str) -> bool:
        return self._rule_match_info(rule, tool_text, args_text, context_text)["matched"]

    def _rule_match_info(self, rule: dict[str, Any], tool_text: str, args_text: str, context_text: str) -> dict[str, Any]:
        if str(rule.get("rule_type", "pattern")).lower() == "taint" or "taint" in rule:
            return self._taint_match_info(rule, tool_text, args_text, context_text)

        tool_patterns = rule.get("tool_patterns") or []
        args_patterns = rule.get("args_patterns") or []
        context_patterns = rule.get("context_patterns") or []
        args_not_patterns = rule.get("args_not_patterns") or []
        context_not_patterns = rule.get("context_not_patterns") or []

        tool_ok = self._matches_any(tool_patterns, tool_text) if tool_patterns else True
        args_ok = self._matches_any(args_patterns, args_text) if args_patterns else False
        context_ok = self._matches_any(context_patterns, context_text) if context_patterns else False
        not_ok = self._matches_any(args_not_patterns, args_text) or self._matches_any(context_not_patterns, context_text)

        if not_ok:
            return {"matched": False, "evidence": "negative pattern matched"}

        if args_patterns and context_patterns:
            if str(rule.get("match_mode", "any")).lower() == "all":
                matched = tool_ok and args_ok and context_ok
            else:
                matched = tool_ok and (args_ok or context_ok)
            return {"matched": matched, "evidence": self._evidence_for(rule, tool_text, args_text, context_text)}
        if args_patterns:
            matched = tool_ok and args_ok
            return {"matched": matched, "evidence": self._evidence_for(rule, tool_text, args_text, context_text)}
        if context_patterns:
            matched = tool_ok and context_ok
            return {"matched": matched, "evidence": self._evidence_for(rule, tool_text, args_text, context_text)}
        return {"matched": tool_ok, "evidence": self._evidence_for(rule, tool_text, args_text, context_text)}

    def _taint_match_info(self, rule: dict[str, Any], tool_text: str, args_text: str, context_text: str) -> dict[str, Any]:
        taint = rule.get("taint", {})
        combined = f"{tool_text}\n{args_text}\n{context_text}"
        source = self._first_match(taint.get("sources") or [], combined)
        sink = self._first_match(taint.get("sinks") or [], combined)
        sanitizer = self._first_match(taint.get("sanitizers") or [], combined)
        matched = bool(source and sink and not sanitizer)
        evidence = f"source={source}; sink={sink}" if matched else "taint rule not matched"
        if sanitizer:
            evidence += f"; sanitizer={sanitizer}"
        return {
            "matched": matched,
            "evidence": evidence,
            "source": source,
            "sink": sink,
            "sanitizer": sanitizer,
        }

    @staticmethod
    def _matches_any(patterns: Iterable[str], text: str) -> bool:
        for pattern in patterns:
            if re.search(pattern, text):
                return True
        return False

    @staticmethod
    def _first_match(patterns: Iterable[str], text: str) -> str:
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(0)[:160]
        return ""

    @staticmethod
    def _evidence_for(rule: dict[str, Any], tool_text: str, args_text: str, context_text: str) -> str:
        candidates = [
            ("tool", rule.get("tool_patterns") or [], tool_text),
            ("args", rule.get("args_patterns") or [], args_text),
            ("context", rule.get("context_patterns") or [], context_text),
        ]
        for source, patterns, text in candidates:
            for pattern in patterns:
                match = re.search(pattern, text)
                if match:
                    return f"{source}: {match.group(0)[:160]}"
        return "rule matched"

    @staticmethod
    def _decision_reason(action: DecisionAction, findings: list[RuleFinding]) -> str:
        titles = "、".join(f.title for f in findings[:3])
        if len(findings) > 3:
            titles += f" 等 {len(findings)} 条规则"
        if action == DecisionAction.BLOCK:
            return f"规则层判定必须拦截：{titles}。"
        if action == DecisionAction.REQUIRE_APPROVAL:
            return f"规则层判定需要人工审批：{titles}。"
        if action == DecisionAction.REVISE:
            return f"规则层要求 Worker 修改：{titles}。"
        return f"规则层允许执行：{titles}。"
