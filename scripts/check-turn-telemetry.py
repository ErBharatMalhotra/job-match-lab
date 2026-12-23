"""Verify selected public milestone metadata against a private desktop log.

Pass --log and one or more --assign ID=TURN_START values. Add --write to
reconcile the records after manually matching milestones to the completed turn.
The first alphabetically sorted ID in each turn owns its whole-turn usage.
"""
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--log', required=True, type=Path)
parser.add_argument('--assign', action='append', required=True)
parser.add_argument('--write', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
turns = {}
for line in args.log.read_text(encoding='utf8').splitlines():
    try:
        row = json.loads(line)
    except json.JSONDecodeError:
        continue  # A live log may have an incomplete final line.
    p = row.get('payload') or {}
    key = p.get('turn_id')
    if not key:
        continue
    t = turns.setdefault(key, {'models': set(), 'efforts': set()})
    kind = row.get('type')
    if kind == 'turn_context':
        t['efforts'].add(p.get('effort'))
    if kind == 'token_usage_record' and p.get('turn_token_usage'):
        t['models'].add(p.get('model'))
        t['usage'] = p['turn_token_usage']
    if kind == 'event_msg' and p.get('type') in ('task_started', 'task_complete'):
        t[p['type']] = row['timestamp']

assignments = dict(item.split('=', 1) for item in args.assign)
if len(assignments) != len(args.assign):
    raise ValueError('Duplicate record ID')
for path in (root / 'evidence/sessions').glob('*.json'):
    record = json.loads(path.read_text(encoding='utf8'))
    if (record.get('turnStartedAt') in assignments.values() and record.get('tokens')
            and record.get('id') not in assignments):
        raise ValueError('Include the existing usage owner for each selected turn')
fields = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens',
          'output_tokens', 'reasoning_output_tokens', 'total_tokens')
updates = []
for record_id, start in sorted(assignments.items()):
    if Path(record_id).name != record_id:
        raise ValueError('Invalid record ID')
    matches = [t for t in turns.values() if t.get('task_started') == start and t.get('task_complete')]
    if len(matches) != 1:
        raise ValueError(f'{record_id}: no unique completed turn')
    t = matches[0]
    usage = t.get('usage') or {}
    if len(t['models']) != 1 or len(t['efforts']) != 1 or None in t['models'] or None in t['efforts']:
        raise ValueError(f'{record_id}: missing or mixed settings')
    if not all(type(usage.get(k)) is int and usage[k] >= 0 for k in fields):
        raise ValueError(f'{record_id}: incomplete usage')
    if usage['input_tokens'] + usage['output_tokens'] != usage['total_tokens']:
        raise ValueError(f'{record_id}: inconsistent usage')
    owner = min(k for k, v in assignments.items() if v == start)
    path = root / 'evidence/sessions' / (record_id + '.json')
    record = json.loads(path.read_text(encoding='utf8'))
    expected = dict(turnStartedAt=start, endedAt=t['task_complete'], model=next(iter(t['models'])),
                    reasoningEffort=next(iter(t['efforts'])),
                    tokens={k: usage[k] for k in fields} if record_id == owner else None,
                    telemetrySource='Desktop turn context and final token usage matched to a completed local turn.',
                    telemetryScope=('Whole completed turn, including shared work.' if record_id == owner
                                    else 'Shared completed turn. Usage counted under ' + owner + '.'))
    if not args.write and any(record.get(k) != v for k, v in expected.items()):
        raise ValueError(f'{record_id}: public metadata mismatch')
    updates.append((path, record, expected))
if args.write:
    for path, record, expected in updates:
        record.update(expected)
        path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
print(f'Verified {len(updates)} records across {len(set(assignments.values()))} completed turns.')
