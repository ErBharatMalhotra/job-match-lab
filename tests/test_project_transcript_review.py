import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    'transcript_review', Path(__file__).resolve().parents[1] / 'scripts/review-project-transcript.py')
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)


class TranscriptReviewTests(unittest.TestCase):
    def setUp(self):
        self.source = {'turns': [
            {'id': 'a', 'startedAt': 'start', 'endedAt': 'end', 'messages': [{'text': 'example'}]},
            {'id': 'b', 'startedAt': 'start', 'messages': []},
        ]}
        self.template = review.make_review(self.source, 'digest')

    def test_requires_complete_review_and_matching_source(self):
        with self.assertRaises(ValueError):
            review.apply_review(self.source, 'digest', self.template)
        with self.assertRaises(ValueError):
            review.apply_review(self.source, 'changed', self.template)

    def test_excludes_unapproved_and_active_turns(self):
        self.template['decisions']['a'].update(decision='include', reason='Project work')
        self.template['decisions']['b'].update(decision='exclude', reason='Incomplete')
        result = review.apply_review(self.source, 'digest', self.template)
        self.assertTrue(result['reviewedForSubmission'])
        self.assertEqual([turn['id'] for turn in result['turns']], ['a'])
        self.assertEqual(result['excludedTurns'], 1)
        self.template['decisions']['b']['decision'] = 'include'
        with self.assertRaises(ValueError):
            review.apply_review(self.source, 'digest', self.template)

    def test_extra_or_missing_decisions_are_rejected(self):
        del self.template['decisions']['b']
        with self.assertRaises(ValueError):
            review.apply_review(self.source, 'digest', self.template)


if __name__ == '__main__':
    unittest.main()
