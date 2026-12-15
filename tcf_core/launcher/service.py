"""The launcher's apps and the user's recent ones.

Recent apps are a preference of the user's account, kept as a user default (Frappe's
per-user key-value store) under RECENT_KEY: a JSON list of app ids, newest first, at most
RECENT_MAX. Not audited: which app a user opens is a convenience, not a change of data or
configuration. Where user preferences live is not in the guide: guide candidate.
"""

import json

import frappe

from tcf_core.launcher.errors import LauncherErrors
from tcf_core.sdk.apps import PortalApp, apps_for

RECENT_KEY = "tcf_core_launcher_recent"
RECENT_MAX = 4


def _stored(user: str) -> list[str]:
    raw = frappe.defaults.get_user_default(RECENT_KEY, user=user)
    try:
        value = json.loads(raw) if raw else []
    except TypeError, ValueError:
        return []
    return [i for i in value if isinstance(i, str)] if isinstance(value, list) else []


def visible_apps(roles: list[str]) -> list[PortalApp]:
    """The apps of ROLES (CT-REG-001)."""
    return apps_for(roles)


def recent_ids(user: str, apps: list[PortalApp]) -> list[str]:
    """USER's recent apps among APPS, newest first: those no longer visible drop out."""
    ids = {app.id for app in apps}
    return [i for i in _stored(user) if i in ids][:RECENT_MAX]


def record_opened(user: str, roles: list[str], app_id: str) -> None:
    """USER opened APP_ID from the launcher: first among the recent apps.

    Only an app the user may see is recorded; others raise APP_UNAVAILABLE.
    """
    if app_id not in {app.id for app in apps_for(roles)}:
        raise LauncherErrors.APP_UNAVAILABLE()
    ids = [app_id, *(i for i in _stored(user) if i != app_id)][:RECENT_MAX]
    frappe.defaults.set_user_default(RECENT_KEY, json.dumps(ids), user=user)
