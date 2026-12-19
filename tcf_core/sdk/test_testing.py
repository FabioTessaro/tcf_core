"""The seed runner (BE-DATA-005, TST-DATA-002)."""

import importlib
import tempfile
from pathlib import Path
from unittest.mock import MagicMock, patch

import frappe
from frappe.tests import IntegrationTestCase

from tcf_core.sdk import testing


class TestRunSeeds(IntegrationTestCase):  # type: ignore[misc]  # Frappe is untyped
    def test_finds_each_features_seed_module(self) -> None:
        with tempfile.TemporaryDirectory() as root:
            for feature in ("beta", "alpha", "gamma"):
                (Path(root) / feature).mkdir()
            (Path(root) / "alpha" / "seed.py").touch()
            (Path(root) / "beta" / "seed.py").touch()
            with patch.object(frappe, "get_app_path", return_value=root):
                found = testing.seed_modules("tcf_core")
        self.assertEqual(found, ["tcf_core.alpha.seed", "tcf_core.beta.seed"])

    def test_be_data_005_runs_every_installed_apps_seeds(self) -> None:
        seed = MagicMock()
        with (
            patch.dict(frappe.conf, {"allow_tests": 1}),
            patch.object(frappe, "get_installed_apps", return_value=["frappe", "tcf_core"]),
            patch.object(testing, "seed_modules", side_effect=lambda app: [f"{app}.demo.seed"]),
            patch.object(importlib, "import_module", return_value=seed) as load,
            patch.object(frappe.db, "commit") as commit,
        ):
            done = testing.run_seeds()
        self.assertEqual(done, ["frappe.demo.seed", "tcf_core.demo.seed"])
        load.assert_any_call("tcf_core.demo.seed")
        self.assertEqual(seed.seed.call_count, 2)
        commit.assert_called_once()

    def test_be_data_005_refuses_a_site_that_is_not_for_tests(self) -> None:
        with (
            patch.dict(frappe.conf, {"allow_tests": 0, "developer_mode": 0}),
            self.assertRaises(RuntimeError),
        ):
            testing.run_seeds()
