"""Reconcile private queue review runs with completed local Codex turns."""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
private = root / '.evidence-private' / 'queue-review-20261225'
logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens')
results = []
for effort in ('low', 'high'):
    events = [json.loads(line) for line in (private / f'{effort}.jsonl')
              .read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    starts = [e for e in events if e.get('type') == 'thread.started']
    ends = [e for e in events if e.get('type') == 'turn.completed']
    if len(starts) != 1 or len(ends) != 1:
        raise ValueError(f'{effort}: expected one completed CLI turn')
    matches = [p for p in logs if starts[0]['thread_id'] in p.name]
    if len(matches) != 1:
        raise ValueError(f'{effort}: ambiguous local log')
    contexts, usage, completed = [], [], 0
    for line in matches[0].open(encoding='utf8'):
        row = json.loads(line)
        p = row.get('payload') or {}
        if not isinstance(p, dict):
            continue
        if row.get('type') == 'turn_context':
            contexts.append((p.get('model'), p.get('effort')))
        if row.get('type') == 'token_usage_record' and p.get('turn_token_usage'):
            usage.append((p.get('model'), p['turn_token_usage']))
        if row.get('type') == 'event_msg' and p.get('type') == 'task_complete':
            completed += 1
    if len(contexts) != 1 or completed != 1 or not usage:
        raise ValueError(f'{effort}: incomplete local turn')
    model, observed = contexts[0]
    cli = ends[0]['usage']
    if not model or model != usage[-1][0] or observed != effort or any(
            type(cli.get(k)) is not int or cli[k] != usage[-1][1].get(k) for k in fields):
        raise ValueError(f'{effort}: metadata mismatch')
    results.append({'model': model, 'effort': observed, 'usage': {k: cli[k] for k in fields}})

report = {'method': 'CLI usage matched to unique completed local turns; no private IDs exported.', 'runs': results}
path = root / 'evidence/benchmarks/queue-review-effort.json'
if '--check' in sys.argv:
    if json.loads(path.read_text(encoding='utf8')) != report:
        raise ValueError('Public report differs')
else:
    path.write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
print(json.dumps(report, indent=2))
