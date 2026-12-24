"""Reconcile explicitly reviewed milestone IDs against a private project export."""
import argparse
import json
from datetime import datetime
from pathlib import Path

FIELDS = ("input_tokens", "cached_input_tokens", "cache_write_input_tokens",
          "output_tokens", "reasoning_output_tokens", "total_tokens")
ROOT = Path(__file__).resolve().parents[1]


def timestamp(value):
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        return parsed.timestamp() if parsed.tzinfo else None
    except (AttributeError, TypeError, ValueError):
        return None


def valid_usage(usage):
    return (isinstance(usage, dict) and
            all(type(usage.get(k)) is int and usage[k] >= 0 for k in FIELDS) and
            usage["total_tokens"] == usage["input_tokens"] + usage["output_tokens"] and
            usage["cached_input_tokens"] <= usage["input_tokens"] and
            usage["reasoning_output_tokens"] <= usage["output_tokens"])


def plan_reconciliation(records, turns, ids):
    by_id = {r["id"]: r for r in records}
    if len(by_id) != len(records) or len(set(ids)) != len(ids):
        raise ValueError("Duplicate record IDs")
    owners = {}
    for record in records:
        start = record.get("turnStartedAt")
        if start and record.get("tokens"):
            if start in owners:
                raise ValueError("Duplicate existing usage owner")
            owners[start] = record["id"]
    updates = {}
    for id_ in ids:
        record = by_id.get(id_)
        if not record or record.get("tokens") or record.get("turnStartedAt"):
            raise ValueError("Unknown or already reconciled milestone: " + id_)
        end = timestamp(record.get("endedAt"))
        matches = [t for t in turns if end is not None and timestamp(t.get("startedAt")) is not None
                   and timestamp(t.get("endedAt")) is not None
                   and timestamp(t["startedAt"]) <= end <= timestamp(t["endedAt"])]
        if len(matches) != 1:
            raise ValueError("No unique completed turn for " + id_)
        turn = matches[0]
        if not turn.get("model") or turn.get("usageModel") != turn["model"] or not turn.get("effort") or not valid_usage(turn.get("usage")):
            raise ValueError("Incomplete or mixed telemetry for " + id_)
        start = turn["startedAt"]
        owner = owners.setdefault(start, id_)
        updates[id_] = {**record, "turnStartedAt": start, "model": turn["model"] + " desktop",
                       "reasoningEffort": turn["effort"],
                       "tokens": {k: turn["usage"][k] for k in FIELDS} if owner == id_ else None,
                       "telemetrySource": "Reviewed task context and milestone end matched to a completed local desktop turn.",
                       "telemetryScope": ("Whole completed turn usage counted here. Segment end remains the observed milestone time."
                                          if owner == id_ else "Shared completed turn. Usage counted under " + owner + ".")}
    return updates


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ids", nargs="+", required=True, help="Milestones whose task context was reviewed")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    paths = sorted((ROOT / "evidence/sessions").glob("*.json"))
    records = [json.loads(p.read_text(encoding="utf8")) for p in paths]
    candidate = json.loads((ROOT / ".evidence-private/project-context-transcript-review.json").read_text(encoding="utf8"))
    updates = plan_reconciliation(records, candidate["turns"], args.ids)
    if args.apply:
        for path, record in zip(paths, records):
            if record["id"] in updates:
                path.write_text(json.dumps(updates[record["id"]], ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(("Applied" if args.apply else "Previewed") + " " + str(len(updates)) + " reviewed milestones.")


if __name__ == "__main__":
    main()
