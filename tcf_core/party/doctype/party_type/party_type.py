"""Party Type: a kind of party, referenced in code by its code only (DOM-PTY-002)."""

from frappe.model.document import Document

from tcf_core.party.errors import PartyErrors
from tcf_core.tcf_core_shared.codes import check_code


class PartyType(Document):  # type: ignore[misc]  # Frappe is untyped
    def validate(self) -> None:
        check_code(self, PartyErrors.CODE_INVALID, PartyErrors.CODE_IMMUTABLE)
