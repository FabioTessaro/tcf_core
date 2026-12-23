"""An erased account's id replaced by a pseudonym (SEC-PRIV-004, ADR 0009).

Frappe's account id is its e-mail address, and every record names its creator and last
editor by it (`owner`, `modified_by`). Erasing an account renames it to
`erased-<hash>@erased.<site>`: Frappe rewrites every link to it, and a background job rewrites
`owner` and `modified_by` in every table. The audit trail keeps the original id, as it keeps
every event unchanged (SEC-AUD-004): its links are restored after the rename and its tables
are left out of the rewrite.
"""

from __future__ import annotations

import frappe
from frappe.model.rename_doc import rename_doc

from tcf_core.privacy.constants import ERASED_DOMAIN, ERASED_PREFIX
from tcf_core.sdk import jobs

AUDIT_USER_FIELDS = ("user", "impersonated_by")


def pseudonym() -> str:
    host = (frappe.local.site or "site").lower()
    return f"{ERASED_PREFIX}{frappe.generate_hash(length=12)}@{ERASED_DOMAIN}.{host}"


def pseudonymise(user: str) -> str:
    """Rename the account USER to a pseudonym; the new id."""
    new = pseudonym()
    saved = frappe.flags.in_personal_data_deletion
    # Frappe's own sweep of owner fields would rewrite the audit trail too: ours runs instead.
    frappe.flags.in_personal_data_deletion = True
    try:
        # Frappe renames the account's notification settings after the account, with the
        # caller's permissions: renamed here first, without them.
        if frappe.db.exists("Notification Settings", user):
            # perm-bypass: as below.
            rename_doc(
                "Notification Settings",
                user,
                new,
                force=True,
                ignore_permissions=True,
                show_alert=False,
                validate=False,
            )
        # perm-bypass: the requests feature decides who may erase (SEC-PRIV-004).
        rename_doc("User", user, new, force=True, ignore_permissions=True, show_alert=False)
    finally:
        frappe.flags.in_personal_data_deletion = saved
    event = frappe.qb.DocType("Audit Event")
    for field in AUDIT_USER_FIELDS:
        frappe.qb.update(event).set(event[field], user).where(event[field] == new).run()
    frappe.db.set_value("User", new, "email", new, update_modified=False)
    jobs.enqueue(
        "tcf_core.privacy.jobs.rewrite_owner_fields",
        queue="long",
        timeout=36000,
        job_id=f"tcf_core:privacy:owners:{new}",
        old=user,
        new=new,
    )
    return new
