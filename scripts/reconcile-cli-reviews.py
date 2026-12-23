"""Match reviewed CLI runs to local Codex metadata without exporting logs."""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
private = root / '.evidence-private'
logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens')
records = [('low', '041-low-proof-review'), ('medium', '042-medium-proof-review'),
           ('high', '043-high-proof-review')]
results = []
updates = []
for effort, record_id in records:
    events = [json.loads(line) for line in (private / f'judging-review-{effort}.jsonl')
              .read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    starts = [e for e in events if e.get('type') == 'thread.started']
    ends = [e for e in events if e.get('type') == 'turn.completed']
    if len(starts) != 1 or len(ends) != 1:
        raise ValueError(f'{effort}: expected one completed CLI run')
    matches = [p for p in logs if starts[0]['thread_id'] in p.name]
    if len(matches) != 1:
        raise ValueError(f'{effort}: no unique local log')
    contexts, usage, completed = [], [], 0
    for line in matches[0].open(encoding='utf8', errors='replace'):
        try:
            row = json.loads(line)
        except ValueError:
            continue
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
        raise ValueError(f'{effort}: ambiguous local turn')
    model, observed_effort = contexts[0]
    log_model, observed_usage = usage[-1]
    cli_usage = ends[0]['usage']
    if not model or model != log_model or observed_effort != effort or any(
            type(cli_usage.get(k)) is not int or cli_usage[k] != observed_usage.get(k) for k in fields):
        raise ValueError(f'{effort}: settings or usage mismatch')
    path = root / 'evidence' / 'sessions' / (record_id + '.json')
    record = json.loads(path.read_text(encoding='utf8'))
    if record['tokens'] != {k: cli_usage[k] for k in fields}:
        raise ValueError(f'{effort}: public record usage mismatch')
    record.update(model=model, reasoningEffort=observed_effort,
                  telemetrySource='CLI completed usage matched to local turn_context and token_usage_record.',
                  telemetryScope='One completed CLI turn. Model and effort observed in local metadata; usage matches CLI events.')
    updates.append((path, record))
    results.append({'record': record_id, 'model': model, 'effort': observed_effort,
                    'usage': {k: cli_usage[k] for k in fields}, 'verified': True})

if '--apply' in sys.argv:
    for path, record in updates:
        path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    (root / 'evidence/benchmarks/cli-effort-audit.json').write_text(
        json.dumps({'method': 'Unique local thread match and exact CLI usage fields. No private IDs exported.',
                    'runs': results}, indent=2) + '\n', encoding='utf8')
print(json.dumps(results, indent=2))
