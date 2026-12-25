"""Reconcile private read-only CLI runs with completed local turn metadata."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / '.evidence-private'
FIELDS = ('input_tokens', 'cached_input_tokens', 'cache_write_input_tokens', 'output_tokens', 'reasoning_output_tokens')


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def rows(path):
    return [json.loads(line) for line in path.read_text(encoding='utf-8-sig').splitlines() if line.strip()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    plan = read_json(PRIVATE / 'ats-context-review-plan.json')
    revision = plan['revision']
    subprocess.run(['git', 'cat-file', '-e', revision + '^{commit}'], cwd=ROOT, check=True)
    logs = list((Path.home() / '.codex' / 'sessions').rglob('*.jsonl'))
    runs = []
    for index, effort in enumerate(plan['order']):
        events = rows(PRIVATE / f'ats-context-review-{index}-{effort}.jsonl')
        starts = [event for event in events if event.get('type') == 'thread.started']
        ends = [event for event in events if event.get('type') == 'turn.completed']
        if len(starts) != 1 or len(ends) != 1:
            raise ValueError('Expected one completed turn per run')
        matches = [path for path in logs if starts[0]['thread_id'] in path.name]
        if len(matches) != 1:
            raise ValueError('Ambiguous local session')
        local = rows(matches[0])
        contexts = [row['payload'] for row in local if row.get('type') == 'turn_context']
        usage = [row['payload'] for row in local if row.get('type') == 'token_usage_record'
                 and row.get('payload', {}).get('turn_token_usage')]
        complete = [row for row in local if row.get('type') == 'event_msg'
                    and row.get('payload', {}).get('type') == 'task_complete']
        started = [row for row in local if row.get('type') == 'event_msg'
                   and row.get('payload', {}).get('type') == 'task_started']
        if len(contexts) != 1 or len(complete) != 1 or len(started) != 1 or not usage:
            raise ValueError('Ambiguous completed local turn')
        context, observed = contexts[0], usage[-1]
        cli_usage = ends[0]['usage']
        if context.get('model') != plan['model'] or context.get('effort') != effort or observed.get('model') != plan['model']:
            raise ValueError('Observed settings do not match the plan')
        if any(type(cli_usage.get(key)) is not int or cli_usage[key] < 0 or
               cli_usage[key] != observed['turn_token_usage'].get(key) for key in FIELDS):
            raise ValueError('Usage mismatch')
        runs.append({'run': index + 1, 'model': context['model'], 'effort': effort,
                     'startedAt': started[0]['timestamp'], 'endedAt': complete[0]['timestamp'],
                     'usage': {key: cli_usage[key] for key in FIELDS}})
    report = {'revision': revision, 'promptSha256': hashlib.sha256(plan['prompt'].encode()).hexdigest(),
              'method': 'Sequential read-only CLI runs; usage matched to completed local turns.', 'runs': runs}
    target = ROOT / 'evidence/benchmarks/ats-context-review.json'
    if args.check:
        if read_json(target) != report:
            raise ValueError('Published report differs from local metadata')
    else:
        target.write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
    print(f'Reconciled {len(runs)} completed reviews.')


if __name__ == '__main__':
    main()
