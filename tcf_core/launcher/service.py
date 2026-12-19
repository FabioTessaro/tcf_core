"""The launcher's apps and the user's recent ones.

Recent apps are a preference of the user's account (FE-SDK-004), kept through
`sdk.preferences` under RECENT_KEY: a list of app ids, newest first, at most RECENT_MAX. The
launcher writes it on the server, because only an app the user may see is recorded. Not
audited: which app a user opens is a convenience, not a change of data or configuration.
"""

from tcf_core.launcher.errors import LauncherErrors
from tcf_core.sdk import preferences
from tcf_core.sdk.apps import PortalApp, apps_for_user

RECENT_KEY = "tcf_core.launcher.recent"
RECENT_MAX = 4


def _stored(user: str) -> list[str]:
    value = preferences.get(RECENT_KEY, [], user=user)
    return [i for i in value if isinstance(i, str)] if isinstance(value, list) else []


def visible_apps(user: str) -> list[PortalApp]:
    """The apps USER may see: roles, parties and capabilities (CT-REG-001, CT-REG-002)."""
    return apps_for_user(user)


def recent_ids(user: str, apps: list[PortalApp]) -> list[str]:
    """USER's recent apps among APPS, newest first: those no longer visible drop out."""
    ids = {app.id for app in apps}
    return [i for i in _stored(user) if i in ids][:RECENT_MAX]


def record_opened(user: str, app_id: str) -> None:
    """USER opened APP_ID from the launcher: first among the recent apps.

    Only an app the user may see is recorded; others raise APP_UNAVAILABLE.
    """
    if app_id not in {app.id for app in apps_for_user(user)}:
        raise LauncherErrors.APP_UNAVAILABLE()
    ids = [app_id, *(i for i in _stored(user) if i != app_id)][:RECENT_MAX]
    preferences.set(RECENT_KEY, ids, user=user)
