"""Record-of-processing exporter (guide 305, SEC-PRIV-001): an app's personal-data
inventories as one JSON file.

    python -m tcf_core.sdk.privacy_export <app> <output file>

reads the app's doctypes and the `PERSONAL_DATA` of its features' `constants.py`, and writes
the app's part of the record of processing, deterministically (CT-GEN-004). It fails when a
declaration is missing or wrong. The platform's whole record is `sdk.privacy.record_of_processing()`
on a site with every app installed.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from tcf_core.privacy import inventory

GENERATOR = "tcf_core.sdk.privacy_export"


def render(app: str) -> str:
    found = inventory.problems(app)
    if found:
        raise SystemExit("personal-data declarations:\n  " + "\n  ".join(found))
    document = {
        "generated": f"do not edit; generator: {GENERATOR}",
        "app": app,
        "doctypes": inventory.record_of_processing([app]),
    }
    return json.dumps(document, indent=2, ensure_ascii=False) + "\n"


def export(app: str, out: Path) -> None:
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render(app))


if __name__ == "__main__":
    export(sys.argv[1], Path(sys.argv[2]))
