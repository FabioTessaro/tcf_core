"""Create the governance roles before core's doctypes grant them access (SYS-APP-010).

The governance app's pages open core's doctypes, so core defines their roles: Platform
Administrator, Security Manager, Integration Manager, Data Protection Officer and Access
Manager. They are employee roles and keep Desk access (SEC-MOD-007)."""

import frappe

from tcf_core.sdk.roles import (
    ACCESS_MANAGER,
    DATA_PROTECTION_OFFICER,
    INTEGRATION_MANAGER,
    PLATFORM_ADMINISTRATOR,
    SECURITY_MANAGER,
)

ROLES = (
    PLATFORM_ADMINISTRATOR,
    SECURITY_MANAGER,
    INTEGRATION_MANAGER,
    DATA_PROTECTION_OFFICER,
    ACCESS_MANAGER,
)


def execute() -> None:
    for name in ROLES:
        if not frappe.db.exists("Role", name):
            role = frappe.get_doc({"doctype": "Role", "role_name": name, "desk_access": 1})
            # perm-bypass: runs during install and migrate, as the system.
            role.insert(ignore_permissions=True)
