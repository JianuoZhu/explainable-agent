from __future__ import annotations

import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.setdefault("EVENT_DELAY_MS", "0")

from financial_agent import GenericAgentRunner, runtime_config


class SmokeTestWebSocket:
    def __init__(self) -> None:
        self.sent: list[dict] = []

    async def send_json(self, data: dict) -> None:
        self.sent.append(data)

    async def receive_json(self) -> dict:
        return {"type": "noop"}


async def main() -> None:
    websocket = SmokeTestWebSocket()
    runner = GenericAgentRunner()
    report = await runner.run_query(
        websocket,
        "查询 NVDA 的价格、市盈率和每股收益，计算盈利翻倍且股价不变时的新 PE，并给出风险充分说明。",
    )
    event_types = [event.get("type") for event in websocket.sent]
    result = {
        "runtime": runtime_config(),
        "eventTypes": event_types,
        "llmDraftCount": event_types.count("llm_draft"),
        "llmRevisionCount": event_types.count("llm_revision"),
        "outputAuditCount": event_types.count("output_audit_result"),
        "toolExecutedCount": event_types.count("tool_executed"),
        "usedLiveMarketSource": "Yahoo Finance" in report,
        "hasChecklist": "数据与计算清单" in report,
        "hasRiskBoundary": "不构成投资建议" in report or "不能作为买卖决策依据" in report,
        "hasAuditPass": "audit_pass" in event_types,
        "reportPreview": report[:700],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
