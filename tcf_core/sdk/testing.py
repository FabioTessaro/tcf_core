"""Test helpers for every app (guide 202 `sdk.testing`, TST-BE-003)."""

from __future__ import annotations

import importlib
import json
import logging
from collections.abc import Iterable, Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

import frappe
from werkzeug.test import EnvironBuilder  # type: ignore[import-not-found]  # werkzeug comes with Frappe
from werkzeug.wrappers import Request  # type: ignore[import-not-found]  # werkzeug comes with Frappe

from tcf_core.sdk import capabilities, classification
from tcf_core.sdk.logging import AppLogger, JsonFormatter


def make_user(
    email: str,
    *,
    roles: Iterable[str] = (),
    website_user: bool = False,
    first_name: str = "Test",
) -> str:
    """Create (or return) an enabled user with ROLES; a Website User when WEBSITE_USER.

    Frappe makes a user without a desk role a Website User, so System Users also get
    Desk User."""
    if not frappe.db.exists("User", email):
        user = frappe.get_doc(
            {
                "doctype": "User",
                "email": email,
                "first_name": first_name,
                "send_welcome_email": 0,
                "user_type": "Website User" if website_user else "System User",
            }
        )
        # perm-bypass: test fixtures are created as the system.
        user.insert(ignore_permissions=True)
    user = frappe.get_doc("User", email)
    wanted = [*roles, *([] if website_user else ["Desk User"])]
    if wanted:
        user.add_roles(*wanted)
    if website_user and user.user_type != "Website User":
        user.db_set("user_type", "Website User")
    return email


def is_test_site() -> bool:
    """Seeds run only here (BE-DATA-005): a site in developer mode or with allow_tests."""
    return bool(frappe.conf.get("developer_mode") or frappe.conf.get("allow_tests"))


def seed_modules(app: str) -> list[str]:
    """The seed modules of APP's features: `<app>/<feature>/seed.py`, by feature name."""
    root = Path(frappe.get_app_path(app))
    return [f"{app}.{path.parent.name}.seed" for path in sorted(root.glob("*/seed.py"))]


def run_seeds() -> list[str]:
    """Run every installed app's feature seeds and commit (TST-DATA-006); the modules run.

    Each feature's `seed.py` has `seed()`, which is idempotent (BE-DATA-005). The e2e setup
    calls this before Playwright (TST-DATA-004):

        bench --site <test site> execute tcf_core.sdk.testing.run_seeds
    """
    if not is_test_site():
        raise RuntimeError("seeds run only on a site with developer_mode or allow_tests")
    done = []
    for app in frappe.get_installed_apps():
        for module in seed_modules(app):
            importlib.import_module(module).seed()
            done.append(module)
    frappe.db.commit()  # nosemgrep: a bench command, not a request
    return done


@contextmanager
def captured_log(name: str) -> Iterator[list[dict[str, Any]]]:
    """The JSON lines logger NAME writes inside the block, parsed (SEC-OBS-002).

    The capture sits on the real logger beside its file handlers, so it sees exactly what
    they write, at the real level: a line the level drops is not captured either.
    """
    logger = AppLogger(name).logger
    lines: list[dict[str, Any]] = []

    class _Capture(logging.Handler):
        def emit(self, record: logging.LogRecord) -> None:
            lines.append(json.loads(JsonFormatter().format(record)))

    handler = _Capture()
    logger.addHandler(handler)
    try:
        yield lines
    finally:
        logger.removeHandler(handler)


@contextmanager
def fake_provider(capability_: capabilities.Capability, provider: Any) -> Iterator[Any]:
    """Serve CAPABILITY_ with PROVIDER inside the block (DOM-CAP-006): consumers are tested
    against the fallback and against a fake provider."""
    if not isinstance(provider, capability_.protocol):
        raise TypeError(f"{provider!r} does not implement {capability_.name}")
    capabilities._FAKES[capability_.name] = provider
    try:
        yield provider
    finally:
        capabilities._FAKES.pop(capability_.name, None)


def make_party_type(code: str, *, label: str | None = None, active: bool = True) -> str:
    """Create (or return) the Party Type CODE (guide 21)."""
    if not frappe.db.exists("Party Type", code):
        doc = frappe.get_doc(
            {"doctype": "Party Type", "code": code, "label": label or code, "is_active": active}
        )
        # perm-bypass: test fixtures are created as the system.
        doc.insert(ignore_permissions=True)
    return code


def make_party(
    party_name: str, *, types: Iterable[str] = (), status: str = "Active", **fields: Any
) -> str:
    """Create a Party named PARTY_NAME holding TYPES (created when missing); return its name."""
    doc = frappe.get_doc(
        {
            "doctype": "Party",
            "party_name": party_name,
            "status": status,
            "roles": [{"party_type": make_party_type(code)} for code in types],
            **fields,
        }
    )
    # perm-bypass: test fixtures are created as the system.
    doc.insert(ignore_permissions=True)
    return str(doc.name)


def make_member(user: str, party: str, **fields: Any) -> str:
    """Make USER (a Website User, created when missing) a member of PARTY; return the member."""
    make_user(user, website_user=True)
    doc = frappe.get_doc({"doctype": "Party Member", "user": user, "party": party, **fields})
    # perm-bypass: test fixtures are created as the system.
    doc.insert(ignore_permissions=True)
    return str(doc.name)


def _insert(values: dict[str, Any]) -> Any:
    doc = frappe.get_doc(values)
    # perm-bypass: test fixtures are created as the system.
    doc.insert(ignore_permissions=True)
    return doc


def make_identifier_type(
    code: str, *, label: str | None = None, validation_pattern: str | None = None
) -> str:
    """Create (or return) the Identifier Type CODE (guide 21)."""
    if not frappe.db.exists("Identifier Type", code):
        _insert(
            {
                "doctype": "Identifier Type",
                "code": code,
                "label": label or code,
                "validation_pattern": validation_pattern,
            }
        )
    return code


def make_classification_level(code: str, *, rank: int, **fields: Any) -> str:
    """Create (or return) the Classification Level CODE at RANK (guide 23); FIELDS such as
    `requires_authorisation`, `audit_reads`."""
    if not frappe.db.exists("Classification Level", code):
        _insert(
            {
                "doctype": "Classification Level",
                "code": code,
                "label": fields.pop("label", code),
                "rank": rank,
                **fields,
            }
        )
    return code


def make_authorisation(user: str, level: str, **fields: Any) -> str:
    """Authorise USER for the classification LEVEL from today (DOM-CLS-003); its name."""
    values = {
        "doctype": "Classification Authorisation",
        "user": user,
        "classification_level": level,
        "reason": "Test authorisation",
        "valid_from": frappe.utils.today(),
        **fields,
    }
    name = str(_insert(values).name)
    classification.forget_grants()  # this request's cached grants
    return name


def make_retention_class(
    code: str, *, period_unit: str = "years", retention_period: int = 10, **fields: Any
) -> str:
    """Create (or return) the Retention Class CODE (guide 304)."""
    if not frappe.db.exists("Retention Class", code):
        _insert(
            {
                "doctype": "Retention Class",
                "code": code,
                "label": fields.pop("label", code),
                "period_unit": period_unit,
                "retention_period": retention_period,
                **fields,
            }
        )
    return code


def make_legal_hold(**fields: Any) -> str:
    """Create a Legal Hold with FIELDS (its scope: `scope_type`, `reference_doctype`, ...);
    its name (SEC-REC-004)."""
    values = {"doctype": "Legal Hold", "title": "Test hold", "reason": "Litigation", **fields}
    return str(_insert(values).name)


def make_integration_client(
    name: str, *, party: str, service_user: str, scopes: Iterable[str] = (), **fields: Any
) -> str:
    """Create the Integration Client NAME for PARTY, acting as SERVICE_USER (a member of PARTY)
    with SCOPES (guide 204); its name."""
    values = {
        "doctype": "Integration Client",
        "client_name": name,
        "party": party,
        "service_user": service_user,
        "scopes": [{"scope": scope} for scope in scopes],
        **fields,
    }
    return str(_insert(values).name)


def make_todo(description: str = "Test task", **fields: Any) -> str:
    """Create a ToDo: Frappe's simplest record, for tests that need any record at all."""
    return str(_insert({"doctype": "ToDo", "description": description, **fields}).name)


def make_user_permission(user: str, allow: str, for_value: str, **fields: Any) -> str:
    """Restrict USER to the ALLOW record FOR_VALUE (Frappe's User Permission); its name."""
    values = {
        "doctype": "User Permission",
        "user": user,
        "allow": allow,
        "for_value": for_value,
        **fields,
    }
    return str(_insert(values).name)


def make_security_incident(title: str = "Test incident", **fields: Any) -> str:
    """Create a Security Incident (SEC-INC-001); its name."""
    return str(_insert({"doctype": "Security Incident", "title": title, **fields}).name)


@contextmanager
def fake_request(
    path: str,
    headers: dict[str, str] | None = None,
    *,
    method: str = "GET",
    json_body: Any = None,
    **form: Any,
) -> Iterator[Request]:
    """Make PATH the current request (with HEADERS, METHOD, a JSON body and the form FORM)
    while the block runs: for request hooks and routes that read `frappe.local.request`."""
    previous = getattr(frappe.local, "request", None)
    previous_form = frappe.local.form_dict
    environ = EnvironBuilder(path=path, method=method, headers=headers or {}, json=json_body)
    req = Request(environ.get_environ())
    frappe.local.request = req
    frappe.local.form_dict = frappe._dict(form)
    try:
        yield req
    finally:
        frappe.local.request = previous
        frappe.local.form_dict = previous_form
