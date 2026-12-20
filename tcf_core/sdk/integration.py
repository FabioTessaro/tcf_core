"""Integration clients' keys for every app (guide 204, BE-API-011): the governance app's
Integration Manager screen rotates and revokes them (SYS-APP-010).

    credentials = integration.rotate_key(client, reason="Yearly rotation")
    # show credentials.api_secret once; it is never stored in clear

Both check that the current user may write the client (Integration Manager, System Manager)
and are audited.
"""

from __future__ import annotations

from tcf_core.integration import service
from tcf_core.integration.service import ClientCredentials

__all__ = ["ClientCredentials", "revoke_key", "rotate_key"]


def rotate_key(client: str, reason: str | None = None) -> ClientCredentials:
    """A new API key and secret for CLIENT's service account; the old pair stops working."""
    return service.rotate_key(client, reason)


def revoke_key(client: str, reason: str | None = None) -> None:
    """Remove CLIENT's API key and secret."""
    service.revoke_key(client, reason)
