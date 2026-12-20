"""Install the retention class of security incidents (SEC-INC-003), when missing. A Records
Manager may change its period later: it is never overwritten."""

import frappe

from tcf_core.incidents.constants import INCIDENT_CLASS, RETENTION_CLASS


def execute() -> None:
    if not frappe.db.exists("Retention Class", RETENTION_CLASS):
        doc = frappe.get_doc({"doctype": "Retention Class", **INCIDENT_CLASS})
        # perm-bypass: runs during install and migrate, as the system.
        doc.insert(ignore_permissions=True)
