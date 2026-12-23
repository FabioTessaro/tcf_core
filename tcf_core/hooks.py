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
core_sdk_version = "0.4.0"

# Every portal path is served by the portal page (FE-COMP-010).
website_route_rules = [
    {"from_route": "/portal/<path:app_path>", "to_route": "portal"},
]

# Install: the Auditor, Party Manager and Records Manager roles, the governance roles, the
# recommended classification levels (guide 23), the default retention class (guide 304) and
# security incidents' (SEC-INC-003), the levels' storage classes, Frappe's login lockout and
# password policy, the session lifetimes, then the portal's languages (patches are not run on a
# new site, so the same code runs here). The File fields of stored objects come first.
after_install = [
    "tcf_core.files.setup.after_migrate",
    "tcf_core.audit.patches.create_auditor_role.execute",
    "tcf_core.party.patches.create_party_manager_role.execute",
    "tcf_core.records.patches.create_records_manager_role.execute",
    "tcf_core.tcf_core_shared.patches.create_governance_roles.execute",
    "tcf_core.classification.patches.install_recommended_levels.execute",
    "tcf_core.records.patches.install_default_retention_class.execute",
    "tcf_core.incidents.patches.install_retention_class.execute",
    "tcf_core.privacy.patches.install_retention_class.execute",
    "tcf_core.classification.patches.restrict_storage_classes.execute",
    "tcf_core.auth.patches.apply_security_settings.execute",
    "tcf_core.auth.patches.enforce_session_lifetimes.execute",
    "tcf_core.account.patches.enable_portal_languages.execute",
]

# A site where two apps provide a capability and Core Settings chooses none fails (DOM-CAP-004).
# The File fields of stored objects are kept in step with the code (guide 208).
after_migrate = ["tcf_core.files.setup.after_migrate", "tcf_core.sdk.capabilities.after_migrate"]

# Files live in the object store, not on the server's disk (guide 208, BE-FILE-001): Frappe's
# storage hooks, and its File class answering from the store.
write_file = "tcf_core.files.storage.write_file"
delete_file_data_content = "tcf_core.files.storage.delete_file_data_content"
# Users: account emails (welcome, password reset) in the recipient's language (BE-I18N-003).
extend_doctype_class = {
    "File": ["tcf_core.files.file.StoredFile"],
    "User": ["tcf_core.auth.user.PlatformUser"],
}

# Core provides the antivirus of the reference deployment (ClamAV), where it is configured.
provides_capabilities = {"virus_scanner": "tcf_core.interface.virus_scanner.ClamAV"}

# Core refuses an app outside its core_sdk_version range (SYS-DEP-002).
before_app_install = ["tcf_core.tcf_core_shared.install.before_app_install"]

# Trace id and request guard (SYS-LIFE-001, SEC-MOD-020); response headers, error envelope
# for Frappe's own errors (CT-BOOT-003, SEC-BASE-007, CT-ERR-001). ADR 0005.
before_request = ["tcf_core.tcf_core_shared.requests.before_request"]
# The guard again once API keys and tokens are authenticated (service accounts).
auth_hooks = ["tcf_core.tcf_core_shared.requests.guard"]
after_request = ["tcf_core.tcf_core_shared.requests.after_request"]

# A new session gets its user's inactivity lifetime from Core Settings (SEC-BASE-003).
on_session_creation = ["tcf_core.auth.events.on_session_creation"]

# Core's part of the portal's boot data: the user's preferences (CT-BOOT-001, FE-SDK-004).
portal_boot = ["tcf_core.account.queries.portal_boot"]

# Audit Events name the record they are about (a dynamic link), and must never block its deletion:
# the deletion itself is recorded (SEC-AUD-001, 002).
ignore_links_on_delete = ["Audit Event"]

doc_events = {
    # Login, failed login and logout, from Frappe's authentication log (SEC-AUD-001).
    # Repeated failed logins open a security incident candidate (SEC-INC-002).
    "Activity Log": {
        "after_insert": [
            "tcf_core.audit.events.on_activity_log",
            "tcf_core.incidents.events.on_activity_log",
        ]
    },
    # Settings cache and configuration audit (DOM-SET-002, DOM-SET-006).
    "Core Settings": {"on_update": "tcf_core.tcf_core_shared.events.on_core_settings_update"},
    # Classification levels are cached (their changes are audited as configuration below).
    "Classification Level": {
        "on_update": "tcf_core.classification.events.on_level_change",
        "on_trash": "tcf_core.classification.events.on_level_change",
    },
    # No e-mail about, or to, a person whose processing is restricted (SEC-PRIV-004).
    "Email Queue": {"before_insert": "tcf_core.privacy.restriction.filter_email"},
    # Stored files: their object fields are core's, immutable files never change (guide 208).
    "File": {
        "validate": "tcf_core.files.events.on_file_validate",
        "on_trash": "tcf_core.files.events.on_file_trash",
    },
    # Members of a party never get Desk access (SEC-MOD-003); access changes are audited;
    # a new password or changed roles end the user's sessions (SEC-BASE-003).
    "User": {
        "validate": [
            "tcf_core.party.events.on_user_validate",
            "tcf_core.audit.events.on_user_validate",
            "tcf_core.auth.events.on_user_validate",
        ],
        "on_update": [
            "tcf_core.audit.events.on_user_update",
            "tcf_core.auth.events.on_user_update",
        ],
        "on_trash": "tcf_core.audit.events.on_user_trash",
    },
    # Classification on every classified doctype (DOM-CLS-002, 004); a no-op elsewhere.
    # Records under legal hold are neither changed nor deleted (SEC-REC-004); controlled
    # records are not deleted (SEC-REC-005). Records of a person whose processing is
    # restricted are read-only, and new ones join the restriction (SEC-PRIV-004).
    # Changes of every app's doctypes, as data or configuration as their feature declares
    # (SEC-AUD-001, 002; `audit/changes.py`), in the transaction of the change (SEC-AUD-003).
    # A record's files follow its classification and state (guide 208, `files/service.py`).
    "*": {
        "validate": [
            "tcf_core.sdk.classification.check_level",
            "tcf_core.records.service.guard",
            "tcf_core.privacy.restriction.guard",
        ],
        "onload": "tcf_core.sdk.classification.record_read",
        "before_print": "tcf_core.sdk.classification.record_read",
        "on_update": [
            "tcf_core.audit.changes.on_change",
            "tcf_core.files.service.follow",
            "tcf_core.privacy.restriction.follow",
        ],
        "on_update_after_submit": [
            "tcf_core.audit.changes.on_change",
            "tcf_core.files.service.follow",
        ],
        "on_submit": ["tcf_core.audit.changes.on_submit", "tcf_core.files.service.follow"],
        "on_cancel": "tcf_core.audit.changes.on_cancel",
        "on_trash": [
            "tcf_core.records.service.guard",
            "tcf_core.records.service.guard_deletion",
            "tcf_core.privacy.restriction.guard",
            "tcf_core.audit.changes.on_trash",
        ],
        "after_rename": "tcf_core.audit.changes.after_rename",
    },
}

# Classification authorisation on every doctype (DOM-CLS-003, SEC-MOD-004): records of a level
# the user is not authorised for are denied and left out of lists, links, reports and search.
# Restricted records (SEC-PRIV-004) are left out of lists for everyone but the Data Protection
# Officer, and of the integration API.
has_permission = {
    "*": [
        "tcf_core.sdk.classification.has_permission",
        "tcf_core.privacy.restriction.has_permission",
    ]
}
permission_query_conditions = {
    "*": [
        "tcf_core.sdk.classification.query_conditions",
        "tcf_core.privacy.restriction.query_conditions",
    ]
}

# The audit chains are verified every night (SEC-AUD-006) and copied to the audit archive every
# hour (SEC-AUD-005). Every tick, a heartbeat proves the scheduler and the workers run
# (SEC-OBS-007). Idempotency keys older than a day are forgotten (BE-API-013).
# Stored files: pending scans retried hourly; orphans and abandoned uploads removed, immutable
# files of controlled levels read again, every day (guide 208, BE-FILE-004, 009).
scheduler_events = {
    "all": ["tcf_core.health.checks.heartbeat"],
    "hourly": ["tcf_core.files.jobs.retry_scans", "tcf_core.audit.jobs.archive_events"],
    "daily": [
        "tcf_core.audit.jobs.verify_chains",
        "tcf_core.integration.router.purge_idempotency_keys",
        "tcf_core.files.jobs.purge_orphans",
        "tcf_core.files.jobs.reverify",
    ],
}
