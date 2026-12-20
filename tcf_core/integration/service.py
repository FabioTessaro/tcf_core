"""Integration clients' keys (guide 204, BE-API-011): rotation and revocation, for the
governance app's Integration Manager screen (SYS-APP-010).

A client authenticates with its service account's Frappe API key and secret. Rotating
replaces both at once: the old pair stops working immediately. The user's change is audited
as `api_key_created` (`audit/events.py`), the rotation itself on the client.
"""

from __future__ import annotations

import frappe
from pydantic import BaseModel, ConfigDict

from tcf_core.audit import service as audit

INTEGRATION_CLIENT = "Integration Client"


class ClientCredentials(BaseModel):
    """An integration client's new API key and secret. The secret is shown once, to whoever
    rotated it, and never stored in clear or logged (SEC-OBS-005)."""

    model_config = ConfigDict(frozen=True)
    client: str
    api_key: str
    api_secret: str


# Frappe's own length for generated API keys and secrets.
KEY_LENGTH = 15


def rotate_key(client: str, reason: str | None = None) -> ClientCredentials:
    """Give CLIENT's service account a new API key and secret and return them; the old ones
    stop working. Needs write permission on the client (Integration Manager)."""
    doc = frappe.get_doc(INTEGRATION_CLIENT, client)
    doc.check_permission("write")
    user = frappe.get_doc("User", doc.service_user)
    user.api_key = frappe.generate_hash(length=KEY_LENGTH)
    secret = frappe.generate_hash(length=KEY_LENGTH)
    user.api_secret = secret
    # perm-bypass: the caller may write the client, whose service account this is; the
    # Integration Manager has no rights on users otherwise.
    user.save(ignore_permissions=True)
    audit.record("key_rotated", category="security", doc=doc, reason=reason)
    return ClientCredentials(client=str(doc.name), api_key=str(user.api_key), api_secret=secret)


def revoke_key(client: str, reason: str | None = None) -> None:
    """Remove CLIENT's API key and secret: it cannot call the integration API until a new key
    is issued. Needs write permission on the client (Integration Manager)."""
    doc = frappe.get_doc(INTEGRATION_CLIENT, client)
    doc.check_permission("write")
    user = frappe.get_doc("User", doc.service_user)
    if not user.api_key:
        return
    user.api_key = None
    user.api_secret = None
    # perm-bypass: as in rotate_key.
    user.save(ignore_permissions=True)
    audit.record("key_revoked", category="security", doc=doc, reason=reason)
