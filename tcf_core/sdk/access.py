"""Access review for every app (SEC-BASE-010, guide 202 `sdk.access`).

    rows = access.access_review()   # every account: roles, parties, last login

Core provides the data; the feature that shows it (the governance app's Access Manager
screen) checks who may read it and returns it to the portal. `full_name` is marked `pii()`.
"""

from __future__ import annotations

from tcf_core.account.queries import access_review as _access_review
from tcf_core.account.schemas import AccessReviewRow

__all__ = ["AccessReviewRow", "access_review"]


def access_review() -> list[AccessReviewRow]:
    """Every account but Guest, by id, with its granted roles, its parties today, whether it is
    a service account, its last login and last activity."""
    return _access_review()
