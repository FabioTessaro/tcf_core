"""doc_events handlers of the shared doctypes."""

from frappe.model.document import Document

from tcf_core.auth.service import sync_site_lifetime
from tcf_core.interface.settings import settings
from tcf_core.sdk.audit import configuration_change


def on_core_settings_update(doc: Document, method: str | None = None) -> None:
    settings.clear()
    # Frappe's site-wide session lifetime follows the platform's (SEC-BASE-003).
    sync_site_lifetime()
    # Settings changes are configuration changes (DOM-SET-006, SEC-AUD-001); a single doctype
    # is not audited by `audit/changes.py`.
    configuration_change(doc)
