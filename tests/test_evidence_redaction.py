import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from evidence_redaction import is_internal_message, redact_visible_text, recorded_tool_name


class EvidenceRedactionTests(unittest.TestCase):
    def test_tool_metadata_excludes_arguments_and_invalid_names(self):
        self.assertEqual(recorded_tool_name({'type': 'function_call', 'namespace': 'functions',
                                            'name': 'exec', 'arguments': 'private'}), 'functions.exec')
        self.assertIsNone(recorded_tool_name({'type': 'function_call', 'name': '../private file'}))
        self.assertIsNone(recorded_tool_name({'type': 'message', 'name': 'exec'}))

    def test_internal_context_is_omitted(self):
        self.assertTrue(is_internal_message('  <codex_internal_context source="goal">internal</codex_internal_context>'))
        self.assertFalse(is_internal_message('Please explain codex_internal_context.'))

    def test_credentials_and_contacts(self):
        secret = 'github_pat_' + 'A' * 30
        text = f'Contact test@example.com, Bearer abc.def.ghi, {secret}'
        result = redact_visible_text(text)
        for value in ('test@example.com', 'abc.def.ghi', secret):
            self.assertNotIn(value, result)

    def test_urls_keys_and_paths(self):
        text = 'https://example.com/cb?code=privatecode&state=ok password=hunter2 C:\\Users\\Example\\file.txt'
        result = redact_visible_text(text)
        for value in ('privatecode', 'hunter2', 'Example\\file'):
            self.assertNotIn(value, result)
        self.assertIn('state=ok', result)

    def test_multiline_private_key(self):
        result = redact_visible_text('before\n-----BEGIN RSA PRIVATE KEY-----\nprivate-data\n-----END RSA PRIVATE KEY-----\nafter')
        self.assertNotIn('private-data', result)
        self.assertIn('before', result)
        self.assertIn('after', result)

    def test_private_terms_and_unix_paths(self):
        result = redact_visible_text('Example Person used /home/example/private.txt', ['Example Person'])
        self.assertNotIn('Example Person', result)
        self.assertNotIn('/home/example', result)
        self.assertIn('[private term redacted]', result)


if __name__ == '__main__':
    unittest.main()
