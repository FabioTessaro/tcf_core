"""doc_events handlers of the shared doctypes."""

from frappe.model.document import Document

from tcf_core.interface.settings import settings
from tcf_core.sdk.audit import configuration_change


def on_core_settings_update(doc: Document, method: str | None = None) -> None:
    settings.clear()
    # Settings changes are configuration changes (DOM-SET-006, SEC-AUD-001); a single doctype
    # is not audited by `audit/changes.py`.
    configuration_change(doc)
