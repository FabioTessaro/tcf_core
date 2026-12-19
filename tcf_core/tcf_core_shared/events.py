"""doc_events handlers of the shared doctypes."""

from frappe.model.document import Document

from tcf_core.audit import service
from tcf_core.interface.settings import settings
from tcf_core.sdk.audit import configuration_change


def on_core_settings_update(doc: Document, method: str | None = None) -> None:
    settings.clear()
    # Settings changes are configuration changes (DOM-SET-006, SEC-AUD-001).
    configuration_change(doc)


def on_configuration_update(doc: Document, method: str | None = None) -> None:
    # Party membership and the catalogues (party types, identifier types, classification
    # levels) are configuration (SEC-AUD-001).
    configuration_change(doc)


def on_configuration_trash(doc: Document, method: str | None = None) -> None:
    service.record("deleted", category="configuration", doc=doc)
