"""doc_events and session handlers of the auth feature: sessions get their user's lifetime and
end when the user's password or roles change (SEC-BASE-003).

Sessions end on a password reset through System Settings' `logout_on_password_reset`
(`service.sync_site_lifetime`); a password set in Desk and changed roles end them here.
"""

from __future__ import annotations

from typing import Any

import frappe
from frappe.model.document import Document
from frappe.sessions import clear_sessions

from tcf_core.auth.service import as_expiry, lifetime_minutes


def on_session_creation(login_manager: Any) -> None:
    """Give a new session its user's lifetime (hooks.py: on_session_creation)."""
    session = getattr(frappe.local, "session_obj", None)
    if session is None or session.user == "Guest":
        return
    session.data.data.session_expiry = as_expiry(lifetime_minutes(session.data.data.user_type))
    data = frappe.as_json(session.data["data"], indent=None, separators=(",", ":"))
    sessions = frappe.qb.DocType("Sessions")
    frappe.qb.update(sessions).where(sessions.sid == session.sid_hash).set(
        sessions.sessiondata, data
    ).run()
    frappe.cache.hset("session", session.sid_hash, session.data["data"])


def on_user_validate(doc: Document, method: str | None = None) -> None:
    """A password set in Desk ends the user's other sessions."""
    if doc.get("new_password"):
        doc.logout_all_sessions = 1


def on_user_update(doc: Document, method: str | None = None) -> None:
    """Changed roles end the user's sessions: they sign in again with the new roles."""
    before = doc.get_doc_before_save()
    if before is None:
        return
    old = {row.role for row in before.get("roles", [])}
    new = {row.role for row in doc.get("roles", [])}
    if old != new:
        clear_sessions(user=doc.name, force=True)
