"""The user's own account: preferences a user may change themselves."""

import frappe

from tcf_core.account.errors import AccountErrors
from tcf_core.audit import service as audit


def set_language(user: str, code: str) -> None:
    """Make CODE the language of USER's account: the portal, Desk and emails follow it.

    Only languages enabled on the site are accepted. The change is audited with the old and
    the new value.
    """
    if not frappe.db.exists("Language", {"name": code, "enabled": 1}):
        raise AccountErrors.LANGUAGE_UNAVAILABLE()
    previous = frappe.db.get_value("User", user, "language")
    if previous == code:
        return
    # The user's own preference: set directly, without loading and saving the whole User.
    frappe.db.set_value("User", user, "language", code)
    frappe.clear_cache(user=user)
    audit.record(
        "language_changed",
        category="configuration",
        user=user,
        data={"from": previous or None, "to": code},
    )
