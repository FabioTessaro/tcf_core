"""Frappe hooks of tcf_core: wiring only, no logic (BE-STR-003)."""

app_name = "tcf_core"
app_title = "CORE"
app_publisher = "FabioTessaro"
app_description = "The core of the TCF systems"
app_email = ""
app_license = "AGPL-3.0-only"

# The core app requires no other app (SYS-DEP-007).
required_apps: list[str] = []

# The core sdk version this app provides (SYS-DEP-002, FE-SDK-002, BE-SDK-003).
core_sdk_version = "0.1.0"

# Every portal path is served by the portal page (FE-COMP-010).
website_route_rules = [
    {"from_route": "/portal/<path:app_path>", "to_route": "portal"},
]

# Install: the Auditor and Party Manager roles, the recommended classification levels (guide
# 23), Frappe's login lockout and password policy, then the portal's languages (patches are
# not run on a new site, so the same code runs here).
after_install = [
    "tcf_core.audit.patches.create_auditor_role.execute",
    "tcf_core.party.patches.create_party_manager_role.execute",
    "tcf_core.classification.patches.install_recommended_levels.execute",
    "tcf_core.auth.patches.apply_security_settings.execute",
    "tcf_core.account.patches.enable_portal_languages.execute",
]

# A site where two apps provide a capability and Core Settings chooses none fails (DOM-CAP-004).
after_migrate = ["tcf_core.sdk.capabilities.after_migrate"]

# Core refuses an app outside its core_sdk_version range (SYS-DEP-002).
before_app_install = ["tcf_core.tcf_core_shared.install.before_app_install"]

# Trace id and request guard (SYS-LIFE-001, SEC-MOD-020); response headers, error envelope
# for Frappe's own errors (CT-BOOT-003, SEC-BASE-007, CT-ERR-001). ADR 0005.
before_request = ["tcf_core.tcf_core_shared.requests.before_request"]
# The guard again once API keys and tokens are authenticated (service accounts).
auth_hooks = ["tcf_core.tcf_core_shared.requests.guard"]
after_request = ["tcf_core.tcf_core_shared.requests.after_request"]

# Core's part of the portal's boot data: the user's preferences (CT-BOOT-001, FE-SDK-004).
portal_boot = ["tcf_core.account.queries.portal_boot"]

# Audit Events name the record they are about (a dynamic link), and must never block its deletion:
# the deletion itself is recorded (SEC-AUD-001, 002).
ignore_links_on_delete = ["Audit Event"]

doc_events = {
    # Login, failed login and logout, from Frappe's authentication log (SEC-AUD-001).
    "Activity Log": {"after_insert": "tcf_core.audit.events.on_activity_log"},
    # Settings cache and configuration audit (DOM-SET-002, DOM-SET-006).
    "Core Settings": {"on_update": "tcf_core.tcf_core_shared.events.on_core_settings_update"},
    # Parties are business data (SEC-AUD-002); membership and the catalogues are configuration
    # (SEC-AUD-001).
    "Party": {
        "on_update": "tcf_core.party.events.on_party_update",
        "on_trash": "tcf_core.party.events.on_party_trash",
    },
    "Party Member": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Party Type": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Identifier Type": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Classification Level": {
        "on_update": "tcf_core.classification.events.on_level_update",
        "on_trash": "tcf_core.classification.events.on_level_trash",
    },
    "Classification Authorisation": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    # Who may do what (SEC-AUD-001): roles, permission rules, user permissions, profiles.
    "Role": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Custom DocPerm": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "User Permission": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Role Profile": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    "Module Profile": {
        "on_update": "tcf_core.tcf_core_shared.events.on_configuration_update",
        "on_trash": "tcf_core.tcf_core_shared.events.on_configuration_trash",
    },
    # Members of a party never get Desk access (SEC-MOD-003); access changes are audited.
    "User": {
        "validate": [
            "tcf_core.party.events.on_user_validate",
            "tcf_core.audit.events.on_user_validate",
        ],
        "on_update": "tcf_core.audit.events.on_user_update",
        "on_trash": "tcf_core.audit.events.on_user_trash",
    },
    # Classification on every classified doctype (DOM-CLS-002, 004); a no-op elsewhere.
    "*": {
        "validate": "tcf_core.sdk.classification.check_level",
        "onload": "tcf_core.sdk.classification.record_read",
        "before_print": "tcf_core.sdk.classification.record_read",
    },
}

# Classification authorisation on every doctype (DOM-CLS-003, SEC-MOD-004): records of a level
# the user is not authorised for are denied and left out of lists, links, reports and search.
has_permission = {"*": "tcf_core.sdk.classification.has_permission"}
permission_query_conditions = {"*": "tcf_core.sdk.classification.query_conditions"}

# The audit chains are verified every night; the outcome is logged (SEC-AUD-006).
scheduler_events = {"daily": ["tcf_core.audit.jobs.verify_chains"]}
