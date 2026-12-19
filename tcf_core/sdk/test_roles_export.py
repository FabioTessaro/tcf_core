"""The roles exporter writes an app's role constants for the portal (guide 31, CT-GEN-001)."""

import tempfile
from pathlib import Path
from unittest import TestCase

from tcf_core.sdk import roles
from tcf_core.sdk.roles_export import constants, export, source


class TestRolesExport(TestCase):
    def test_ct_gen_001_every_role_constant_is_exported_with_its_comment(self) -> None:
        found = {name: (role, comment) for name, role, comment in constants(source("tcf_core"))}
        self.assertEqual(found["AUDITOR"][0], roles.AUDITOR)
        self.assertIn("SEC-AUD-011", found["AUDITOR"][1])
        self.assertEqual(set(found), {n for n in dir(roles) if n.isupper()})

    def test_ct_gen_001_the_file_is_marked_generated_and_deterministic(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder) / "roles.ts"
            export("tcf_core", out)
            first = out.read_text()
            export("tcf_core", out)
            self.assertEqual(first, out.read_text())
        self.assertTrue(
            first.startswith("// GENERATED — do not edit; source: tcf_core/sdk/roles.py")
        )
        self.assertIn('AUDITOR: "Auditor",', first)
        self.assertIn("} as const;", first)
