"""Core Settings: runtime settings of the core app, read through
`tcf_core.interface.settings`."""

from frappe.model.document import Document

from tcf_core.files import policies


class CoreSettings(Document):  # type: ignore[misc]  # Frappe is untyped
    def validate(self) -> None:
        # Settings tighten the code's file policies, never loosen them (BE-FILE-006).
        policies.validate_tightening(list(self.get("file_policy_tightening")))
