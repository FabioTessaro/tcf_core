"""Platform session lifetimes and sessions ending on a password reset (SEC-BASE-003).

Runs on install (hooks.py: after_install) and once on existing sites (patches.txt): Core
Settings gets the default lifetimes where it has none (a Single's defaults apply only to a new
site), then Frappe's site-wide lifetime follows them.
"""

import frappe

from tcf_core.auth.constants import SESSION_MINUTES_SYSTEM_USERS, SESSION_MINUTES_WEBSITE_USERS
from tcf_core.auth.service import sync_site_lifetime
from tcf_core.interface.settings import settings

DEFAULTS = {
    "session_minutes_system_users": SESSION_MINUTES_SYSTEM_USERS,
    "session_minutes_website_users": SESSION_MINUTES_WEBSITE_USERS,
}


def execute() -> None:
    for field, minutes in DEFAULTS.items():
        # DOM-SET-002 covers reads in app code; this migration fills the stored value, which
        # the accessor would hide behind its default.
        if not frappe.db.get_single_value("Core Settings", field):  # noqa: TID251
            frappe.db.set_single_value("Core Settings", field, minutes)
    settings.clear()
    sync_site_lifetime()
    frappe.clear_cache()
