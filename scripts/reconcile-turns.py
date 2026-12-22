"""Read one private desktop log. Only export numeric counters and settings."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
turns = {}
for line in Path(sys.argv[1]).open(encoding="utf8"):
    row = json.loads(line)
    p = row.get("payload") or {}
    key = p.get("turn_id")
    if not key:
        continue
    kind = row["type"]
    if kind == "event_msg" and p.get("type") == "task_started":
        turns[key] = dict(start=row["timestamp"], models=set(), efforts=set(), usage=None)
    t = turns.get(key)
    if not t or "end" in t:
        continue
    if kind == "turn_context":
        t["efforts"].add(p.get("effort"))
    if kind == "token_usage_record":
        t["models"].add(p.get("model"))
        t["usage"] = p.get("turn_token_usage")
    if kind == "event_msg" and p.get("type") == "task_complete":
        t["end"] = row["timestamp"]

seen = {}
fields = ("input_tokens", "cached_input_tokens", "cache_write_input_tokens",
          "output_tokens", "reasoning_output_tokens", "total_tokens")
for path in sorted((root / "evidence/sessions").glob("*.json")):
    record = json.loads(path.read_text(encoding="utf8"))
    start = record.get("startedAt")
    if not start:
        continue
    matches = [t for t in turns.values() if "end" in t and t["start"] <= start <= t["end"]]
    if len(matches) != 1:
        print(path.stem, "no unique completed turn")
        continue
    t = matches[0]
    usage = t["usage"] or {}
    if len(t["models"]) != 1 or len(t["efforts"]) != 1 or not all(
            type(usage.get(k)) is int and usage[k] >= 0 for k in fields):
        print(path.stem, "incomplete or mixed settings")
        continue
    if usage["input_tokens"] + usage["output_tokens"] != usage["total_tokens"]:
        raise ValueError(path.stem)
    owner = seen.setdefault(t["start"], record["id"])
    record.update(endedAt=t["end"], model=next(iter(t["models"])),
                  reasoningEffort=next(iter(t["efforts"])), turnStartedAt=t["start"],
                  tokens={k: usage[k] for k in fields} if owner == record["id"] else None,
                  telemetrySource="Desktop turn_context, final token_usage_record and task_complete matched by turn ID.",
                  telemetryScope=("Whole completed turn, including shared work. End is turn completion."
                                  if owner == record["id"] else "Shared turn. Usage counted under " + owner + "."))
    if "--apply" in sys.argv:
        path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
print(len(seen), "distinct completed turns")
