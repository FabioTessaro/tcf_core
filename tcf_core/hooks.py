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
