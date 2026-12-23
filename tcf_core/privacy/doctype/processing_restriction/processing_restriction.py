"""Processing Restriction: a person's data kept but not processed (GDPR Art. 18,
SEC-PRIV-004). Written only by `privacy/restriction.py`."""

from frappe.model.document import Document


class ProcessingRestriction(Document):  # type: ignore[misc]  # Frappe is untyped
    pass
