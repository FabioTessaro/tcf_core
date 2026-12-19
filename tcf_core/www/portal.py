"""Page controller of the portal (FE-COMP-010, FE-COMP-012).

Serves www/portal.html, the entry page the frontend build writes, for every
portal path (website_route_rules in hooks.py), with the boot data injected.
The page is never cached (FE-CACHE-002, CT-BOOT-005).

It is the first of the three access layers (SYS-ACC-002): guests asking for a
protected path are sent to login, remembering where they were going
(SYS-ACC-003); logged-in users asking for an auth page go to the launcher.
"""

import json
from typing import Any
from urllib.parse import quote

import frappe

from tcf_core.sdk.boot import boot

no_cache = 1

PORTAL_PATH = "/portal"
# The portal's public routes (FE-SHELL-001); every other portal path needs a session.
# Signed-in users asking for the first two go to the launcher; a reset link (set-password)
# opens for anyone, as it is for the account in its key (FE-SHELL-010).
AUTH_PATHS = frozenset({"login", "forgot-password"})
PUBLIC_PATHS = AUTH_PATHS | {"set-password"}


def get_context(context: Any) -> None:
    _redirect(frappe.form_dict.get("app_path") or "")
    # "</" would end the <script> element that holds the JSON.
    context.boot_json = json.dumps(boot()).replace("</", "<\\/")


def _redirect(app_path: str) -> None:
    path = app_path.strip("/")
    guest = frappe.session.user == "Guest"
    if guest and path not in PUBLIC_PATHS:
        if not path:
            _go(f"{PORTAL_PATH}/login")
        # A router path, as the login wall writes it (FE-SHELL-003): "/hr/leave?tab=1".
        target = f"/{path}"
        query = frappe.request.query_string.decode() if frappe.request else ""
        if query:
            target = f"{target}?{query}"
        _go(f"{PORTAL_PATH}/login?redirect={quote(target, safe='')}")
    elif not guest and path in AUTH_PATHS:
        _go(PORTAL_PATH)


def _go(location: str) -> None:
    frappe.local.flags.redirect_location = location
    raise frappe.Redirect(302)  # never 301: browsers would keep it
