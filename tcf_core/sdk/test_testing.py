"""The seed runner (BE-DATA-005, TST-DATA-002)."""

from unittest.mock import patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.sdk import testing


class TestRunSeeds(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_finds_each_features_seed_module(self) -> None:
        self.assertIn("tcf_core.account.seed", testing.seed_modules("tcf_core"))

    def test_be_data_005_runs_every_installed_apps_seeds(self) -> None:
        with (
            patch.dict(frappe.conf, {"allow_tests": 1}),
            patch.object(frappe.db, "commit") as commit,
        ):
            done = testing.run_seeds()
        self.assertIn("tcf_core.account.seed", done)
        commit.assert_called_once()

    def test_be_data_005_refuses_a_site_that_is_not_for_tests(self) -> None:
        with (
            patch.dict(frappe.conf, {"allow_tests": 0, "developer_mode": 0}),
            self.assertRaises(RuntimeError),
        ):
            testing.run_seeds()
