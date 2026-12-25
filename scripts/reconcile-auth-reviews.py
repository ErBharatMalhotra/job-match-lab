"""Reconcile private CLI review events with completed local turn metadata."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
private = root / '.evidence-private'
logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens')
runs = []
for effort in ('low', 'high'):
    events = [json.loads(line) for line in
              (private / f'auth-review-{effort}.jsonl').read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    starts = [e for e in events if e.get('type') == 'thread.started']
    ends = [e for e in events if e.get('type') == 'turn.completed']
    if len(starts) != 1 or len(ends) != 1:
        raise ValueError(f'{effort}: ambiguous CLI turn')
    matches = [p for p in logs if starts[0]['thread_id'] in p.name]
    if len(matches) != 1:
        raise ValueError(f'{effort}: ambiguous local log')
    rows = [json.loads(line) for line in matches[0].read_text(encoding='utf8').splitlines() if line.strip()]
    contexts = [r['payload'] for r in rows if r.get('type') == 'turn_context']
    usage = [r['payload'] for r in rows if r.get('type') == 'token_usage_record'
             and r.get('payload', {}).get('turn_token_usage')]
    times = {}
    for event in ('task_started', 'task_complete'):
        matches = [r['timestamp'] for r in rows if r.get('type') == 'event_msg'
                   and r.get('payload', {}).get('type') == event]
        if len(matches) != 1:
            raise ValueError(f'{effort}: ambiguous {event}')
        times[event] = matches[0]
    cli = ends[0]['usage']
    if len(contexts) != 1 or not usage or contexts[0].get('effort') != effort or not contexts[0].get('model') or (
            contexts[0]['model'] != usage[-1].get('model')) or any(
            type(cli.get(k)) is not int or cli[k] != usage[-1]['turn_token_usage'].get(k) for k in fields):
        raise ValueError(f'{effort}: metadata mismatch')
    runs.append({'model': contexts[0]['model'], 'effort': effort,
                 'startedAt': times['task_started'], 'endedAt': times['task_complete'],
                 'usage': {k: cli[k] for k in fields}})
report = {'method': 'Sequential read-only reviews of one frozen revision. CLI usage matched unique completed local turn contexts. Cached input and reasoning output are subsets.',
          'runs': runs}
path = root / 'evidence/benchmarks/auth-effort-review.json'
if '--check' in sys.argv:
    if json.loads(path.read_text(encoding='utf8')) != report:
        raise ValueError('Public report differs')
else:
    path.write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
print('Reconciled', len(runs), 'completed review turns.')
