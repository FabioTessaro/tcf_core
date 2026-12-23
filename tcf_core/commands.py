"""bench commands of the core app."""

from __future__ import annotations

import json

import click  # type: ignore[import-not-found]  # click comes with Frappe
import frappe
from frappe.commands import get_site, pass_context


@click.command("core-health")  # type: ignore[untyped-decorator]  # click is untyped here
@pass_context  # type: ignore[untyped-decorator]  # Frappe is untyped
def core_health(context: object) -> None:
    """Run the health checks (SEC-OBS-007) and print them as JSON; exit 1 when one fails."""
    from tcf_core.health import checks

    site = get_site(context)
    with frappe.init_site(site):
        frappe.connect()
        try:
            results = checks.run()
        finally:
            frappe.destroy()
    ok = checks.healthy(results)
    click.echo(json.dumps({"site": site, "status": "ok" if ok else "failing", "checks": results}))
    if not ok:
        raise SystemExit(1)


@click.group("core-files")  # type: ignore[untyped-decorator]  # click is untyped here
def core_files() -> None:
    """File storage of the core app (guide 208)."""


@core_files.command("setup")  # type: ignore[untyped-decorator]  # click is untyped here
@click.option(  # type: ignore[untyped-decorator]  # click is untyped here
    "--origin", "origins", multiple=True, help="Another origin browsers upload from."
)
@pass_context  # type: ignore[untyped-decorator]  # Frappe is untyped
def files_setup(context: object, origins: tuple[str, ...]) -> None:
    """Create the missing buckets and let the site's origin upload to them (CORS)."""
    from frappe.utils import get_url

    from tcf_core.files import store

    site = get_site(context)
    with frappe.init_site(site):
        frappe.connect()
        try:
            if not store.configured():
                click.echo(json.dumps({"site": site, "skipped": "no object store configured"}))
                return
            created = store.ensure_buckets([get_url(), *origins])
        finally:
            frappe.destroy()
    click.echo(json.dumps({"site": site, "buckets_created": created}))


@core_files.command("migrate")  # type: ignore[untyped-decorator]  # click is untyped here
@click.option("--dry-run", is_flag=True, help="Only count the files on disk.")  # type: ignore[untyped-decorator]
@pass_context  # type: ignore[untyped-decorator]  # Frappe is untyped
def files_migrate(context: object, dry_run: bool) -> None:
    """Move the files still on the server's disk into the object store."""
    from tcf_core.files import migrate

    site = get_site(context)
    with frappe.init_site(site):
        frappe.connect()
        frappe.set_user("Administrator")
        try:
            result = migrate.migrate(dry_run=dry_run)
        finally:
            frappe.destroy()
    click.echo(json.dumps({"site": site, "dry_run": dry_run, **result}, default=str))
    if result["skipped"]:
        raise SystemExit(1)


@click.group("core-privacy")  # type: ignore[untyped-decorator]  # click is untyped here
def core_privacy() -> None:
    """Data-subject requests of the core app (guide 305)."""


@core_privacy.command("replay-erasures")  # type: ignore[untyped-decorator]  # click is untyped
@click.option(  # type: ignore[untyped-decorator]  # click is untyped here
    "--archive",
    required=True,
    type=click.Path(exists=True, file_okay=False),
    help="A folder holding the site's audit archive (its .jsonl files).",
)
@click.option(  # type: ignore[untyped-decorator]  # click is untyped here
    "--since", default=None, help="Only erasures from this date on: the backup's date."
)
@pass_context  # type: ignore[untyped-decorator]  # Frappe is untyped
def replay_erasures(context: object, archive: str, since: str | None) -> None:
    """After a backup is restored: erase again everyone erased since (SEC-PRIV-004, ADR 0009)."""
    from pathlib import Path

    from tcf_core.privacy import ledger

    site = get_site(context)
    with frappe.init_site(site):
        frappe.connect()
        frappe.set_user("Administrator")
        try:
            keys = ledger.keys_from_archive(Path(archive), since)
            erased = ledger.replay(keys, "Erasure replayed after a backup was restored")
            frappe.db.commit()  # nosemgrep: a command's work is kept once done
        finally:
            frappe.destroy()
    click.echo(json.dumps({"site": site, "erasures": len(keys), "erased_again": len(erased)}))


commands = [core_health, core_files, core_privacy]
