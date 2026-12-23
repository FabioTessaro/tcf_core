"""Background jobs of data-subject request support (BE-ASYNC-002)."""

from __future__ import annotations

import frappe
from frappe.query_builder import Table

from tcf_core.privacy.constants import AUDIT_TABLES


def rewrite_owner_fields(old: str, new: str) -> None:
    """Point `owner` and `modified_by` at an erased account's pseudonym in every table but the
    audit trail's (SEC-AUD-004). Neither column is indexed: one table at a time, each
    committed. Running it again is safe (BE-ASYNC-004)."""
    for name in frappe.db.get_tables():
        if name in AUDIT_TABLES:
            continue
        columns = {c.get("name") for c in frappe.db.get_table_columns_description(name)}
        table = Table(name)
        for field in ("owner", "modified_by"):
            if field in columns:
                frappe.qb.update(table).set(table[field], new).where(table[field] == old).run()
        frappe.db.commit()  # nosemgrep: each table's rewrite is kept, whatever follows
