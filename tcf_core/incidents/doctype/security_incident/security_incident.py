"""Security Incident: an incident or a detector's candidate, with its reporting milestones
(guide 309, SEC-INC-001). No role may delete one: incidents are evidence (SEC-INC-003)."""

from frappe.model.document import Document
from frappe.utils import now_datetime

from tcf_core.incidents import service
from tcf_core.incidents.constants import ENDED_STATES


class SecurityIncident(Document):  # type: ignore[misc]  # Frappe is untyped
    status: str
    closed_on: object

    def validate(self) -> None:
        service.set_milestones(self)
        if self.status in ENDED_STATES:
            self.closed_on = self.closed_on or now_datetime()
        else:
            self.closed_on = None

    def on_update(self) -> None:
        # A personal-data breach: the GDPR 72-hour task for the privacy officers (SEC-INC-004).
        service.create_breach_tasks(self)
