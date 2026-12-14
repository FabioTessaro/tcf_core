"""Test helpers for every app (guide 202 `sdk.testing`, TST-BE-003)."""

from __future__ import annotations

from collections.abc import Iterable

import frappe


def make_user(
    email: str,
    *,
    roles: Iterable[str] = (),
    website_user: bool = False,
    first_name: str = "Test",
) -> str:
    """Create (or return) an enabled user with ROLES; a Website User when WEBSITE_USER.

    Frappe makes a user without a desk role a Website User, so System Users also get
    Desk User."""
    if not frappe.db.exists("User", email):
        user = frappe.get_doc(
            {
                "doctype": "User",
                "email": email,
                "first_name": first_name,
                "send_welcome_email": 0,
                "user_type": "Website User" if website_user else "System User",
            }
        )
        # perm-bypass: test fixtures are created as the system.
        user.insert(ignore_permissions=True)
    user = frappe.get_doc("User", email)
    wanted = [*roles, *([] if website_user else ["Desk User"])]
    if wanted:
        user.add_roles(*wanted)
    if website_user and user.user_type != "Website User":
        user.db_set("user_type", "Website User")
    return email
