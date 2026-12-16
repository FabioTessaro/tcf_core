"""Portal API of the launcher: the app-list method (guide 33, CT-REG-001) and the
user's recent apps."""

import frappe

from tcf_core.launcher import service
from tcf_core.launcher.schemas import AppList, AppOut, OpenedIn
from tcf_core.sdk.api import portal_api


@portal_api()
def list_apps() -> AppList:
    """The apps the current user may see, and their recent ones; never for guests
    (CT-REG-001)."""
    apps = service.visible_apps(frappe.get_roles())
    return AppList(
        apps=[AppOut(id=a.id, title=a.title, icon=a.icon, route=a.route) for a in apps],
        recent=service.recent_ids(frappe.session.user, apps),
    )


@portal_api(write=True)
def record_opened(data: OpenedIn) -> None:
    """The current user opened an app from the launcher: it goes first in their recent apps."""
    service.record_opened(frappe.session.user, frappe.get_roles(), data.id)
