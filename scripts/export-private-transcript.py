"""Export recorded project turns for private review.

Usage: python scripts/export-private-transcript.py <local-session.jsonl>
"""
import json
from pathlib import Path
import re
import sys

if len(sys.argv) != 2:
    raise SystemExit(__doc__)
source = Path(sys.argv[1])
root = Path(__file__).resolve().parents[1]
records = [json.loads(p.read_text(encoding="utf-8"))
           for p in sorted((root / "evidence/sessions").glob("*.json"))]
selected = {}
for record in records:
    if record.get("startedAt"):
        selected.setdefault(record["startedAt"], []).append(record["id"])


def redact(text):
    text = re.sub(r"<(environment_context|in-app-browser-context|skills_instructions)>.*?</\1>",
                  "[environment context omitted]", text, flags=re.S)
    text = re.sub(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", "[email redacted]", text)
    text = re.sub(r"\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,})\b",
                  "[credential redacted]", text)
    text = re.sub(r'(?i)(?:[A-Z]:[\\/]Users[\\/])[^\r\n"<>]*', "[local path redacted]", text)
    text = re.sub(r"(?i)(\b(?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)[^\s,;]+",
                  r"\1[redacted]", text)
    return text.strip()


turns = []
active = None
seen = set()
for line in source.open(encoding="utf-8"):
    try:
        row = json.loads(line)
    except ValueError:
        continue
    payload = row.get("payload") or {}
    if row.get("type") == "event_msg" and payload.get("type") == "task_started":
        started = row.get("timestamp")
        active = None
        if started in selected:
            active = {"startedAt": started, "milestones": selected[started], "messages": []}
            turns.append(active)
        seen = set()
    if active and row.get("type") == "response_item" and payload.get("type") == "message":
        role = payload.get("role")
        if role not in ("user", "assistant") or (role == "assistant" and payload.get("phase") not in ("commentary", "final_answer")):
            continue
        parts = [part.get("text", "") for part in payload.get("content", [])
                 if part.get("type") in ("input_text", "output_text")]
        text = redact("\n".join(parts))
        key = (role, text)
        if not text or key in seen:
            continue
        seen.add(key)
        active["messages"].append({"role": role, "phase": payload.get("phase"),
                                   "timestamp": row.get("timestamp"), "text": text})
    if row.get("type") == "event_msg" and payload.get("type") == "task_complete":
        if active:
            active["completedAt"] = row.get("timestamp")
        active = None

if not turns:
    raise SystemExit("No recorded project turns matched this session.")
output = root / ".evidence-private/project-transcript.json"
output.parent.mkdir(exist_ok=True)
output.write_text(json.dumps({
    "warning": "Private draft. Review every message for sensitive information before sharing. Tool output, images and internal reasoning are excluded.",
    "turns": turns
}, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"Private draft created for {len(turns)} turns: {output}")
