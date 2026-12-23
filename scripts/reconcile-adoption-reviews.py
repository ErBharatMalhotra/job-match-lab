"""Match private review CLI events to completed local Codex turn metadata."""
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
private = root / '.evidence-private'
logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens')
runs = []
turn_times = []
for requested in ('gpt-6-luna', 'gpt-6.3-astra'):
    events = [json.loads(line) for line in
              (private / f'adoption-review-{requested}.jsonl').read_text(encoding='utf-8-sig').splitlines() if line.strip()]
    starts = [e for e in events if e.get('type') == 'thread.started']
    ends = [e for e in events if e.get('type') == 'turn.completed']
    if len(starts) != 1 or len(ends) != 1:
        raise ValueError(f'{requested}: expected one completed turn')
    matches = [p for p in logs if starts[0]['thread_id'] in p.name]
    if len(matches) != 1:
        raise ValueError(f'{requested}: ambiguous local log')
    rows = [json.loads(line) for line in matches[0].read_text(encoding='utf8').splitlines() if line.strip()]
    contexts = [r['payload'] for r in rows if r.get('type') == 'turn_context']
    usage = [r['payload'] for r in rows if r.get('type') == 'token_usage_record'
             and r.get('payload', {}).get('turn_token_usage')]
    completed = [r for r in rows if r.get('type') == 'event_msg'
                 and r.get('payload', {}).get('type') == 'task_complete']
    if len(contexts) != 1 or len(completed) != 1 or not usage:
        raise ValueError(f'{requested}: ambiguous completed turn')
    model = contexts[0].get('model')
    cli = ends[0]['usage']
    if model != requested or model != usage[-1].get('model') or contexts[0].get('effort') != 'medium' or any(
            type(cli.get(k)) is not int or cli[k] != usage[-1]['turn_token_usage'].get(k) for k in fields):
        raise ValueError(f'{requested}: metadata mismatch')
    runs.append({'model': model, 'effort': 'medium', 'usage': {k: cli[k] for k in fields}})
    starts_at = [r['timestamp'] for r in rows if r.get('type') == 'event_msg'
                 and r.get('payload', {}).get('type') == 'task_started']
    if len(starts_at) != 1:
        raise ValueError(f'{requested}: ambiguous start')
    turn_times.append((starts_at[0], completed[0]['timestamp']))

report = {'method': 'CLI usage matched to unique completed local turn contexts.', 'runs': runs}
path = root / 'evidence/benchmarks/adoption-model-review.json'
if '--check' in sys.argv:
    if json.loads(path.read_text(encoding='utf8')) != report:
        raise ValueError('Public report differs')
    for record_id, run, (start, end) in zip(
            ('098-luna-adoption-review', '099-astra-adoption-review'), runs, turn_times):
        record = json.loads((root / 'evidence/sessions' / (record_id + '.json')).read_text(encoding='utf8'))
        if (record.get('model'), record.get('reasoningEffort'), record.get('tokens'),
                record.get('startedAt'), record.get('endedAt')) != (
                run['model'], run['effort'], run['usage'], start, end):
            raise ValueError(f'{record_id}: public record differs')
else:
    path.write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
print(json.dumps(report, indent=2))
