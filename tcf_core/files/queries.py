"""Reads of stored files for administration screens (BE-LAY-001): the quarantine, the files
whose scan is pending, found malware or failed (guide 208 §4). The governance app's Security
Manager screen shows it (SYS-APP-010) and checks who may read it."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict

from tcf_core.privacy.declarations import pii
from tcf_core.sdk import classification
from tcf_core.sdk.pagination import (
    DATE_OPERATORS,
    TEXT_OPERATORS,
    ListPage,
    ListQuery,
    ListSort,
    ListSpec,
)


# A read model for other apps (`sdk.files`), not a portal API type: no `schemas.py`.
class QuarantinedFile(BaseModel):
    """A stored file not released by the antivirus (guide 208 §4)."""

    model_config = ConfigDict(frozen=True)
    name: str
    file_name: str | None = pii(None)  # names may name people
    uploaded_by: str  # the uploader's account id
    uploaded_on: datetime
    size: int | None = None
    content_type: str | None = None
    scan_status: str
    scan_detail: str | None = None  # the signature found, or why the scan failed
    source: str | None = None
    storage_class: str | None = None
    classification: str | None = None
    attached_to_doctype: str | None = None
    attached_to_name: str | None = None


# Not released: waiting for the scanner, malware found, or the scan failed.
QUARANTINED = ("pending", "infected", "failed")

QUARANTINE = ListSpec(
    doctype="File",
    fields={
        "name": "name",
        "file_name": "file_name",
        "uploaded_by": "owner",
        "uploaded_on": "creation",
        "size": "file_size",
        "content_type": "content_type",
        "scan_status": "scan_status",
        "scan_detail": "scan_detail",
        "source": "source",
        "storage_class": "storage_class",
        "classification": "classification",
        "attached_to_doctype": "attached_to_doctype",
        "attached_to_name": "attached_to_name",
    },
    sortable={"uploaded_on", "file_name", "size", "scan_status"},
    filterable={
        "scan_status": {"equals"},
        "uploaded_on": DATE_OPERATORS,
        "uploaded_by": TEXT_OPERATORS,
        "file_name": TEXT_OPERATORS,
        "attached_to_doctype": {"equals"},
    },
    default_sort=[ListSort(field="uploaded_on", order="desc")],
)


def quarantine(query: ListQuery) -> ListPage[QuarantinedFile]:
    """One page of the quarantined files: metadata only, never content. Files of a
    classification the current user holds no authorisation for are left out (DOM-CLS-003)."""
    where: list[Any] = [["scan_status", "in", list(QUARANTINED)], ["object_key", "is", "set"]]
    hidden = classification.restricted_levels()
    if hidden:
        where.append(["classification", "not in", hidden])
    # perm-bypass: an administration report over every stored file; its screen checks the role,
    # restricted levels are filtered above, and only metadata is returned.
    page = QUARANTINE.read(query, filters=where, ignore_permissions=True)
    return ListPage[QuarantinedFile](
        items=[QuarantinedFile(**row) for row in page.items], total=page.total, page=page.page
    )
