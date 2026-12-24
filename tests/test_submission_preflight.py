import importlib.util
import unittest
from pathlib import Path

path = Path(__file__).resolve().parents[1] / "scripts/check-submission-pdf.py"
spec = importlib.util.spec_from_file_location("submission_preflight", path)
preflight = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preflight)


class SubmissionPreflightTests(unittest.TestCase):
    def test_flags_sensitive_text_without_returning_values(self):
        text = ("Contact example@example.com Bearer abcdefghijkl "
                "https://example.org/cb?code=secretcode "
                "password=secretvalue /home/example/private.txt "
                "<codex_internal_context> private </codex_internal_context>")
        findings = preflight.inspect_text(text, ["Example Person"])
        for category in ("email", "bearer", "oauth_parameter", "secret_assignment", "local_path", "internal_context"):
            self.assertIn(category, findings)
        self.assertNotIn("secretvalue", str(findings))
        self.assertEqual(preflight.inspect_text("Example Person", ["example person"]), {"private_term": 1})

    def test_redacted_placeholders_are_not_credentials(self):
        self.assertEqual(preflight.inspect_text(
            "Bearer [redacted] password=[redacted] https://example.org/cb?code=[redacted]"), {})


if __name__ == "__main__":
    unittest.main()
