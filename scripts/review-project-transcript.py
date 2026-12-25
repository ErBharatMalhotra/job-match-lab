"""Prepare or apply a private per-turn relevance and privacy review.

The source is never printed. A changed export invalidates the review.
"""
import argparse
import hashlib
import json
from pathlib import Path


def load_source(path):
    raw = path.read_bytes()
    data = json.loads(raw)
    turns = data.get('turns')
    if not isinstance(turns, list) or not turns:
        raise ValueError('The source must contain turns.')
    ids = [turn.get('id') for turn in turns]
    if not all(isinstance(id_, str) and id_ for id_ in ids) or len(set(ids)) != len(ids):
        raise ValueError('Turn IDs must be present and unique.')
    return data, hashlib.sha256(raw).hexdigest()


def make_review(data, digest):
    return {'sourceSha256': digest, 'decisions': {
        turn['id']: {'startedAt': turn.get('startedAt'), 'messages': len(turn.get('messages', [])),
                     'decision': None, 'reason': ''}
        for turn in data['turns']
    }}


def apply_review(data, digest, review):
    if review.get('sourceSha256') != digest:
        raise ValueError('The source changed. Create a new review.')
    decisions = review.get('decisions')
    if not isinstance(decisions, dict) or set(decisions) != {t['id'] for t in data['turns']}:
        raise ValueError('Review must cover exactly the source turns.')
    selected = []
    for turn in data['turns']:
        entry = decisions[turn['id']]
        if (not isinstance(entry, dict) or entry.get('decision') not in ('include', 'exclude')
                or not isinstance(entry.get('reason'), str) or not entry['reason'].strip()):
            raise ValueError('Every turn needs an include/exclude decision and reason.')
        if entry['decision'] == 'include':
            if not turn.get('endedAt'):
                raise ValueError('Active turns cannot be included in the reviewed appendix.')
            selected.append(turn)
    if not selected:
        raise ValueError('No turns were approved for inclusion.')
    return {'reviewedForSubmission': True, 'sourceSha256': digest,
            'warning': 'Reviewed visible project messages. Tool output, images and internal reasoning are excluded.',
            'excludedTurns': len(data['turns']) - len(selected), 'turns': selected}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=('template', 'apply'))
    parser.add_argument('--private-dir', type=Path, default=Path('.evidence-private'))
    args = parser.parse_args()
    folder = args.private_dir
    data, digest = load_source(folder / 'project-context-transcript-review.json')
    review_path = folder / 'project-transcript-decisions.json'
    if args.mode == 'template':
        # Never overwrite a partially completed review.
        with review_path.open('x', encoding='utf8') as file:
            json.dump(make_review(data, digest), file, indent=2)
            file.write('\n')
        print(f'Review template created for {len(data["turns"])} turns.')
    else:
        review_bytes = review_path.read_bytes()
        review = json.loads(review_bytes)
        result = apply_review(data, digest, review)
        result['reviewSha256'] = hashlib.sha256(review_bytes).hexdigest()
        (folder / 'project-transcript-reviewed.json').write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        print(f'Reviewed appendix created with {len(result["turns"])} turns.')


if __name__ == '__main__':
    main()
