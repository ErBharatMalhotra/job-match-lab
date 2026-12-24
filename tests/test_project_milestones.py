import unittest

from scripts.reconcile_project_milestones import plan_reconciliation, valid_usage


class ReconciliationTests(unittest.TestCase):
    def setUp(self):
        self.usage = dict(input_tokens=100, cached_input_tokens=60,
                          cache_write_input_tokens=0, output_tokens=20,
                          reasoning_output_tokens=8, total_tokens=120)
        self.turn = dict(startedAt="2026-12-24T10:00:00Z", endedAt="2026-12-24T10:10:00Z",
                         model="test-model", usageModel="test-model", effort="medium", usage=self.usage)
        self.records = [dict(id=i, endedAt="2026-12-24T10:05:00Z", tokens=None) for i in ("a", "b")]

    def test_shared_turn_counted_once(self):
        result = plan_reconciliation(self.records, [self.turn], ["a", "b"])
        self.assertEqual(result["a"]["tokens"]["total_tokens"], 120)
        self.assertIsNone(result["b"]["tokens"])
        self.assertIn("a", result["b"]["telemetryScope"])
        self.assertNotIn("turnStartedAt", self.records[0])

    def test_invalid_usage_rejected(self):
        for field, value in [("total_tokens", 121), ("cached_input_tokens", 101),
                             ("reasoning_output_tokens", 21), ("input_tokens", -1),
                             ("output_tokens", True)]:
            usage = {**self.usage, field: value}
            self.assertFalse(valid_usage(usage))
            with self.assertRaises(ValueError):
                plan_reconciliation(self.records, [{**self.turn, "usage": usage}], ["a"])

    def test_ambiguous_incomplete_and_mixed_models_rejected(self):
        for turns in ([self.turn, self.turn], [{**self.turn, "endedAt": None}],
                      [{**self.turn, "usageModel": "other"}], [{**self.turn, "effort": None}]):
            with self.assertRaises(ValueError):
                plan_reconciliation(self.records, turns, ["a"])

    def test_existing_owner_and_duplicate_ids(self):
        records = [{**self.records[0], "turnStartedAt": self.turn["startedAt"], "tokens": self.usage},
                   self.records[1]]
        result = plan_reconciliation(records, [self.turn], ["b"])
        self.assertIsNone(result["b"]["tokens"])
        with self.assertRaises(ValueError):
            plan_reconciliation(records, [self.turn], ["b", "b"])
        with self.assertRaises(ValueError):
            plan_reconciliation(records, [self.turn], ["a"])


if __name__ == "__main__":
    unittest.main()
