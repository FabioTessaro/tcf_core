"""Access review for every app (SEC-BASE-010, guide 202 `sdk.access`).

    rows = access.access_review()   # every account: roles, parties, last login
    access.send_set_password_link(user)   # a new account sets its password in the portal

Core provides the data; the feature that shows it (the governance app's Access Manager
screen) checks who may read it and returns it to the portal. `full_name` is marked `pii()`.
"""

from __future__ import annotations

import frappe

from tcf_core.account.queries import access_review as _access_review
from tcf_core.account.schemas import AccessReviewRow

__all__ = ["AccessReviewRow", "access_review", "send_set_password_link"]


def access_review() -> list[AccessReviewRow]:
    """Every account but Guest, by id, with its granted roles, its parties today, whether it is
    a service account, its last login and last activity."""
    return _access_review()


def send_set_password_link(user: str) -> None:
    """Email USER a link to the portal's set-password page (FE-SHELL-010, ADR 0006): for an
    account created in the portal, in place of Frappe's welcome email, which leads to Desk's
    `/update-password`. Recorded in the audit trail (SEC-AUD-001). The caller checks that the
    current user may manage USER."""
    from tcf_core.audit import service as audit
    from tcf_core.auth.service import send_reset_link

    send_reset_link(frappe.get_doc("User", user))
    audit.record("set_password_link_sent", category="security", data={"account": user})
