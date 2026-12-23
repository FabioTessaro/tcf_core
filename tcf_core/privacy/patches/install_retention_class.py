"""Install the retention class of data-subject requests and restrictions (SEC-PRIV-004),
when missing. A Records Manager may change its period later: it is never overwritten."""

import frappe

from tcf_core.privacy.constants import REQUEST_CLASS, REQUEST_CLASS_CODE


def execute() -> None:
    if not frappe.db.exists("Retention Class", REQUEST_CLASS_CODE):
        doc = frappe.get_doc({"doctype": "Retention Class", **REQUEST_CLASS})
        # perm-bypass: runs during install and migrate, as the system.
        doc.insert(ignore_permissions=True)
