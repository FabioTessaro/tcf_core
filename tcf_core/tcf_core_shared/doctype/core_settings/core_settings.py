"""Core Settings: runtime settings of the core app, read through
`tcf_core.interface.settings`."""

from frappe.model.document import Document


class CoreSettings(Document):  # type: ignore[misc]  # Frappe is untyped
    pass
