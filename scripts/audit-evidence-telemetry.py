"""Audit local desktop telemetry without exporting chats or private paths."""
import json
from datetime import datetime
from pathlib import Path
from collections import defaultdict

def time_value(value):
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except (AttributeError, ValueError, TypeError):
        return None

root = Path(__file__).resolve().parents[1]
turns = {}
files = list((Path.home() / ".codex" / "sessions").rglob("*.jsonl"))
for path in files:
    with path.open(encoding="utf8", errors="replace") as stream:
        for line in stream:
            try:
                row = json.loads(line)
            except ValueError:
                continue
            p = row.get("payload") or {}
            if not isinstance(p, dict):
                continue
            key = p.get("turn_id")
            if not key:
                continue
            kind = row.get("type")
            if kind == "event_msg" and p.get("type") == "task_started":
                turns.setdefault(key, {"start": row.get("timestamp"), "models": set(), "efforts": set(), "usage": None})
            t = turns.get(key)
            if not t or t.get("end"):
                continue
            if kind == "turn_context" and p.get("effort"):
                t["efforts"].add(p["effort"])
            if kind == "token_usage_record":
                if p.get("model"):
                    t["models"].add(p["model"])
                if p.get("turn_token_usage"):
                    t["usage"] = p["turn_token_usage"]
            if kind == "event_msg" and p.get("type") == "task_complete":
                t["end"] = row.get("timestamp")

completed = [t for t in turns.values() if time_value(t.get("start")) is not None and time_value(t.get("end")) is not None]
records = [json.loads(p.read_text(encoding="utf8")) for p in sorted((root / "evidence/sessions").glob("*.json"))]
rows = []
for r in records:
    start = time_value(r.get("startedAt"))
    matches = [] if start is None else [t for t in completed if time_value(t["start"]) <= start <= time_value(t["end"])]
    status = "no recorded start" if start is None else "no unique completed turn" if len(matches) != 1 else "matched"
    row = {"id": r["id"], "status": status, "existingUsage": r.get("tokens") is not None}
    if status == "matched":
        t = matches[0]
        row.update(modelAvailable=len(t["models"]) == 1, effortAvailable=len(t["efforts"]) == 1,
                   usageAvailable=bool(t["usage"]), turnStartedAt=t["start"])
    rows.append(row)
report = {"scope": "Local desktop logs matched by recorded start within a unique completed turn. No chat content or private paths exported. This audit does not infer missing settings or allocate shared usage.",
          "localLogFiles": len(files), "completedTurns": len(completed),
          "records": len(rows), "matched": sum(r["status"] == "matched" for r in rows),
          "withoutRecordedStart": sum(r["status"] == "no recorded start" for r in rows),
          "rows": rows}
print(json.dumps({k:v for k,v in report.items() if k != "rows"}, indent=2))
if "--write" in __import__("sys").argv:
    (root / "evidence/benchmarks/telemetry-audit.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf8")
