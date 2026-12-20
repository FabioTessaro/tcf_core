"""Read models of the account feature (BE-LAY-001): the user's own account, and the access
review report of every account (SEC-BASE-010). The report's screen, in the governance app,
checks who may read it."""

from collections import defaultdict

import frappe
from frappe.utils import getdate, today

from tcf_core.account.constants import AUTOMATIC_ROLES
from tcf_core.account.schemas import AccessReviewRow, AccountBoot
from tcf_core.sdk import preferences


def portal_boot() -> AccountBoot:
    """Core's boot data for a signed-in user: their preferences, so the portal draws saved
    layouts from the first paint (CT-BOOT-001, FE-SDK-004), and the site for realtime."""
    return AccountBoot(preferences=preferences.all_for(), site=str(frappe.local.site))


def access_review() -> list[AccessReviewRow]:
    """Every account but Guest, by id."""
    # perm-bypass: the report covers every account; its screen checks who may read it.
    users = frappe.get_all(
        "User",
        filters={"name": ["!=", "Guest"]},
        fields=["name", "full_name", "user_type", "enabled", "last_login", "last_active"],
        order_by="name asc",
    )
    roles: dict[str, set[str]] = defaultdict(set)
    # perm-bypass: the same report, every account's roles.
    for row in frappe.get_all(
        "Has Role", filters={"parenttype": "User"}, fields=["parent", "role"]
    ):
        if row.role not in AUTOMATIC_ROLES:
            roles[row.parent].add(row.role)
    parties: dict[str, set[str]] = defaultdict(set)
    on = getdate(today())
    # perm-bypass: the same report, every account's parties.
    for row in frappe.get_all("Party Member", fields=["user", "party", "valid_from", "valid_to"]):
        if (not row.valid_from or getdate(row.valid_from) <= on) and (
            not row.valid_to or getdate(row.valid_to) >= on
        ):
            parties[row.user].add(row.party)
    # perm-bypass: the same report, which accounts are service accounts.
    services = set(frappe.get_all("Integration Client", pluck="service_user"))
    return [
        AccessReviewRow(
            user=u.name,
            full_name=u.full_name,
            user_type=u.user_type,
            enabled=bool(u.enabled),
            roles=sorted(roles[u.name]),
            parties=sorted(parties[u.name]),
            service_account=u.name in services,
            last_login=u.last_login,
            last_active=u.last_active,
        )
        for u in users
    ]
