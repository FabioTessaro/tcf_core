"""Synthetic accounts for the end-to-end tests (BE-DATA-005, TST-DATA-002).

Test sites only (`allow_tests`), never the development site: run_seeds may run in
developer mode, these accounts may not. Running it again resets the accounts the specs
change (language, enabled, preferences), so every run starts the same (TST-DATA-004). The specs
sign in with these addresses and E2E_PASSWORD (frontend/tests/e2e/fixtures/users.ts).
"""

from __future__ import annotations

import frappe
from frappe.utils.data import now_datetime, sha256_hash
from frappe.utils.password import update_password

from tcf_core.sdk import preferences
from tcf_core.sdk.testing import make_user

# Synthetic, test sites only; the specs default to the same value.
E2E_PASSWORD = "Tolerance-Lathe-42-Granite"  # noqa: S105  # gitleaks:allow (synthetic, test sites only)

# Internal users (System User) and external users (Website User), by role in the specs.
INTERNAL = ("e2e.employee@example.com", "e2e.signin@example.com", "e2e.language@example.com")
EXTERNAL = ("e2e.external@example.com",)
# The administrator of the apps-and-shell spec (guide 404): System Manager, so every installed
# app that admits administrators is in their launcher, whatever the apps are.
ADMINS = ("e2e.admin@example.com",)

# External users whose password the set-password spec changes, one per spec project, each
# with a known reset key (FE-SHELL-010): Frappe stores only the key's hash, so the spec
# could not read a key Frappe made.
RESET_KEYS = {
    "e2e.reset.desktop@example.com": "e2e0" * 14,
    "e2e.reset.mobile@example.com": "e2e1" * 14,
}

# Each spec project (desktop, mobile) keeps its own sessions of the same accounts:
# more than Frappe's default of two at once.
SESSIONS = 20


def seed() -> None:
    if not frappe.conf.get("allow_tests"):
        return
    for email in INTERNAL:
        _account(make_user(email, first_name="E2E"))
    for email in EXTERNAL:
        _account(make_user(email, website_user=True, first_name="E2E"))
    for email in ADMINS:
        _account(make_user(email, roles=("System Manager",), first_name="E2E"))
    for email, key in RESET_KEYS.items():
        _account(make_user(email, website_user=True, first_name="E2E"))
        frappe.db.set_value(
            "User",
            email,
            {
                "reset_password_key": sha256_hash(key),
                "last_reset_password_key_generated_on": now_datetime(),
            },
            update_modified=False,
        )


def _account(email: str) -> None:
    frappe.db.set_value(
        "User",
        email,
        {"enabled": 1, "language": "en", "simultaneous_sessions": SESSIONS},
        update_modified=False,
    )
    update_password(email, E2E_PASSWORD)
    preferences.set_many(dict.fromkeys(preferences.all_for(email)), user=email)
