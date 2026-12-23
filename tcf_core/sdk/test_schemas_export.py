"""The schema exporter writes each feature's API types (guide 31, FE-STR-008)."""

import tempfile
from pathlib import Path
from typing import Literal
from unittest import TestCase

from pydantic import BaseModel, Field

from tcf_core.sdk.schemas_export import _types_ts, export


class Sample(BaseModel):
    """A sample request."""

    name: str
    count: int = 0
    tags: list[str] = Field(default_factory=list)
    note: str | None = None


class Bare(BaseModel):
    flag: bool


class Holder(BaseModel):
    items: list[Bare]


class Choices(BaseModel):
    picked: list[Literal["a", "b"]]


class TestSchemasExport(TestCase):
    def test_ct_gen_001_models_become_interfaces_with_the_header(self) -> None:
        ts = _types_ts("GENERATED — do not edit; source: x; generator: y", [Sample, Bare])
        self.assertTrue(ts.startswith("// GENERATED — do not edit; source: x; generator: y\n"))
        self.assertIn("export interface Bare {\n  flag: boolean;\n}", ts)
        self.assertIn("/** A sample request. */\nexport interface Sample {", ts)
        self.assertIn("  name: string;\n  count?: number;\n  tags?: string[];", ts)
        self.assertIn("  note?: null | string;", ts)
        # The inherited BaseModel docstring is not copied.
        self.assertNotIn("/** Usage docs", ts)

    def test_fe_str_008_core_features_go_to_the_platform_slice(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            written = export("tcf_core", Path(folder))
            out = Path(folder) / "src/platform/account/api/account.api.types.ts"
            self.assertIn(out, written)
            self.assertIn("export interface LanguageIn {", out.read_text())

    def test_ct_gen_001_nested_models_keep_their_names(self) -> None:
        ts = _types_ts("h", [Bare, Holder])
        self.assertIn("export interface Holder {\n  items: Bare[];\n}", ts)

    def test_ct_gen_004_output_is_deterministic(self) -> None:
        self.assertEqual(_types_ts("h", [Sample, Bare]), _types_ts("h", [Bare, Sample]))

    def test_ct_gen_001_a_list_of_choices_keeps_its_union(self) -> None:
        self.assertIn('  picked: ("a" | "b")[];', _types_ts("h", [Choices]))
