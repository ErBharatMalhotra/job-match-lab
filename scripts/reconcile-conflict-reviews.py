"""Match private review CLI usage to unique local completed Codex turns."""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
private = root / '.evidence-private'
logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens')
runs = []
for effort in ('low', 'medium', 'high'):
    name = f'conflict-review-{effort}'
    meta = json.loads((private / f'{name}.meta.json').read_text(encoding='utf-8-sig'))
    events = [json.loads(line) for line in (private / f'{name}.jsonl').read_text(
        encoding='utf-8-sig').splitlines() if line.strip()]
    starts = [e for e in events if e.get('type') == 'thread.started']
    ends = [e for e in events if e.get('type') == 'turn.completed']
    if len(starts) != 1 or len(ends) != 1 or meta.get('exitCode') != 0:
        raise ValueError(f'{effort}: expected one successful turn')
    matches = [p for p in logs if starts[0]['thread_id'] in p.name]
    if len(matches) != 1:
        raise ValueError(f'{effort}: ambiguous local log')
    rows = [json.loads(line) for line in matches[0].read_text(encoding='utf8').splitlines() if line.strip()]
    contexts = [r['payload'] for r in rows if r.get('type') == 'turn_context']
    usage = [r['payload'] for r in rows if r.get('type') == 'token_usage_record'
             and r.get('payload', {}).get('turn_token_usage')]
    completed = [r for r in rows if r.get('type') == 'event_msg'
                 and r.get('payload', {}).get('type') == 'task_complete']
    if len(contexts) != 1 or len(completed) != 1 or not usage:
        raise ValueError(f'{effort}: ambiguous completed turn')
    model = contexts[0].get('model')
    cli = ends[0]['usage']
    if not model or model != usage[-1].get('model') or contexts[0].get('effort') != effort or any(
            type(cli.get(k)) is not int or cli[k] != usage[-1]['turn_token_usage'].get(k) for k in fields):
        raise ValueError(f'{effort}: metadata mismatch')
    runs.append({'revision': meta['revision'], 'model': model, 'effort': effort,
                 'usage': {k: cli[k] for k in fields}})

report = {'method': 'CLI usage matched to unique completed local turn contexts.', 'runs': runs}
path = root / 'evidence/benchmarks/conflict-review-efforts.json'
if '--check' in sys.argv:
    if json.loads(path.read_text(encoding='utf8')) != report:
        raise ValueError('Public report differs')
else:
    path.write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
print(json.dumps(report, indent=2))
