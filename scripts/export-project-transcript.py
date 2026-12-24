"""Export visible project turns for private review using recorded working directories.

This is a candidate appendix. Review all messages before sharing the PDF.
"""
import argparse
import json
import os
from pathlib import Path
from evidence_redaction import is_internal_message, redact_visible_text, recorded_tool_name

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--include-active', action='store_true')
parser.add_argument('--private-terms', type=Path, help='Private JSON array of names or identifiers to redact')
args = parser.parse_args()
terms = json.loads(args.private_terms.read_text(encoding='utf8')) if args.private_terms else []
if not isinstance(terms, list) or not all(isinstance(t, str) for t in terms):
    parser.error('Private terms must be a JSON array of strings.')
root = Path(__file__).resolve().parents[1]
workspace = os.path.normcase(os.path.normpath(str(root)))


turns = {}
for path in sorted((Path.home() / '.codex' / 'sessions').rglob('*.jsonl')):
    active = None
    for line in path.open(encoding='utf8', errors='replace'):
        try:
            row = json.loads(line)
        except ValueError:
            continue
        payload = row.get('payload') or {}
        if not isinstance(payload, dict):
            continue
        kind = row.get('type')
        if kind == 'event_msg' and payload.get('type') == 'task_started':
            active = {'id': payload.get('turn_id'), 'startedAt': row.get('timestamp'),
                      'messages': [], 'project': False, 'contexts': set(), 'usage': None, 'usageModels': set(),
                      'toolCalls': {}}
        if not active:
            continue
        if kind == 'turn_context':
            cwd = payload.get('cwd')
            if cwd and os.path.normcase(os.path.normpath(cwd)) == workspace:
                active['project'] = True
            active['contexts'].add((payload.get('model'), payload.get('effort')))
        if kind == 'token_usage_record' and payload.get('turn_token_usage'):
            active['usage'] = payload['turn_token_usage']
            active['usageModels'].add(payload.get('model'))
        if kind == 'response_item':
            name = recorded_tool_name(payload)
            if name:
                active['toolCalls'][name] = active['toolCalls'].get(name, 0) + 1
        if kind == 'response_item' and payload.get('type') == 'message':
            role = payload.get('role')
            if role in ('user', 'assistant') and (role == 'user' or payload.get('phase') in ('commentary', 'final_answer')):
                raw = '\n'.join(p.get('text', '') for p in payload.get('content', [])
                                if p.get('type') in ('input_text', 'output_text'))
                if is_internal_message(raw):
                    continue
                text = redact_visible_text(raw, terms)
                if text:
                    active['messages'].append({'role': role, 'phase': payload.get('phase'),
                                               'timestamp': row.get('timestamp'), 'text': text})
        if kind == 'event_msg' and payload.get('type') == 'task_complete':
            active['endedAt'] = row.get('timestamp')
            if active['project'] and active['id'] and active['messages']:
                turns[active['id']] = active
            active = None
    if args.include_active and active and active['project'] and active['id'] and active['messages']:
        turns.setdefault(active['id'], active)

output = []
for turn in sorted(turns.values(), key=lambda t: t['startedAt'] or ''):
    contexts = list(turn['contexts'])
    model, effort = contexts[0] if len(contexts) == 1 else (None, None)
    output.append({'id': turn['id'], 'startedAt': turn['startedAt'], 'endedAt': turn.get('endedAt'),
                   'model': model, 'effort': effort,
                   'usageModel': next(iter(turn['usageModels'])) if len(turn['usageModels']) == 1 else None,
                   'usage': turn['usage'] if turn.get('endedAt') and len(turn['usageModels']) == 1
                     and model and model in turn['usageModels'] else None,
                   'toolCalls': turn['toolCalls'],
                   'messages': turn['messages']})
if not output:
    raise SystemExit('No project turns matched the recorded working directory.')
private = root / '.evidence-private'
private.mkdir(exist_ok=True)
path = private / 'project-context-transcript-review.json'
path.write_text(json.dumps({'warning': 'Private candidate appendix. Working-directory matches can include unrelated discussions. Review every message for relevance and sensitive data. Tool output, images and internal reasoning are excluded. Active turns are incomplete.',
                            'turns': output}, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
print(f'Private candidate created: {len(output)} turns. Review before sharing.')
