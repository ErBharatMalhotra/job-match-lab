"""Export visible project turns for private review using recorded working directories.

This is a candidate appendix. Review all messages before sharing the PDF.
"""
import argparse
import json
import os
from pathlib import Path
import re

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--include-active', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
workspace = os.path.normcase(os.path.normpath(str(root)))


def redact(text):
    text = re.sub(r'<(environment_context|in-app-browser-context|skills_instructions|app-context)>.*?</\1>',
                  '[environment context omitted]', text, flags=re.S)
    text = re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[email redacted]', text)
    text = re.sub(r'\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,})\b', '[credential redacted]', text)
    text = re.sub(r'(?i)[A-Z]:[\\/]Users[\\/][^\s"<>]+', '[local path redacted]', text)
    text = re.sub(r'(?i)(\b(?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)[^\s,;]+',
                  r'\1[redacted]', text)
    return text.strip()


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
                      'messages': [], 'project': False, 'contexts': set(), 'usage': None}
        if not active:
            continue
        if kind == 'turn_context':
            cwd = payload.get('cwd')
            if cwd and os.path.normcase(os.path.normpath(cwd)) == workspace:
                active['project'] = True
            active['contexts'].add((payload.get('model'), payload.get('effort')))
        if kind == 'token_usage_record' and payload.get('turn_token_usage'):
            active['usage'] = payload['turn_token_usage']
        if kind == 'response_item' and payload.get('type') == 'message':
            role = payload.get('role')
            if role in ('user', 'assistant') and (role == 'user' or payload.get('phase') in ('commentary', 'final_answer')):
                text = redact('\n'.join(p.get('text', '') for p in payload.get('content', [])
                                        if p.get('type') in ('input_text', 'output_text')))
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
    output.append({'startedAt': turn['startedAt'], 'endedAt': turn.get('endedAt'),
                   'model': model, 'effort': effort,
                   'usage': turn['usage'] if turn.get('endedAt') else None,
                   'messages': turn['messages']})
if not output:
    raise SystemExit('No project turns matched the recorded working directory.')
private = root / '.evidence-private'
private.mkdir(exist_ok=True)
path = private / 'project-context-transcript-review.json'
path.write_text(json.dumps({'warning': 'Private candidate appendix. Working-directory matches can include unrelated discussions. Review every message for relevance and sensitive data. Tool output, images and internal reasoning are excluded. Active turns are incomplete.',
                            'turns': output}, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
print(f'Private candidate created: {len(output)} turns. Review before sharing.')
