"""Classification Level: one level of the data classification scheme (guide 23)."""

from frappe.model.document import Document

from tcf_core.classification.errors import ClassificationErrors
from tcf_core.tcf_core_shared.codes import check_code


class ClassificationLevel(Document):  # type: ignore[misc]  # Frappe is untyped
    def validate(self) -> None:
        check_code(self, ClassificationErrors.CODE_INVALID, ClassificationErrors.CODE_IMMUTABLE)
