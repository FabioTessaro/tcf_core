"""Retention declarations of an app's doctypes (guide 304, SEC-REC-001, 002, 005).

Each feature declares, in its `constants.py`, the retention class of every doctype holding
business data and the state at which a record becomes a controlled record:

    from <core-app>.sdk.records import Retention

    RETENTION = {
        "Leave Request": Retention(retention_class="hr-leave", declared_at="submit"),
        "Complaint": Retention(
            retention_class="quality-complaint",
            declared_at="status",
            states=frozenset({"Closed"}),
        ),
    }

`declared_at`: `creation` (a record from the start), `submit` (submitted or cancelled),
`status` (its `status` is one of `states`), or `never` (master data that is never a record on
its own, for the `reason` given: Frappe keeps it while records link to it). A declared record
cannot be deleted through Desk or the API (SEC-REC-005); erasure anonymises it instead
(SEC-PRIV-004).
"""

from __future__ import annotations

from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from tcf_core.records.constants import CODE_PATTERN

DeclaredAt = Literal["creation", "submit", "status", "never"]


class Retention(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    retention_class: str = Field(pattern=CODE_PATTERN)
    declared_at: DeclaredAt
    # declared_at="status": the values of the record's `status` that declare it.
    states: frozenset[str] = frozenset()
    # declared_at="never": why the doctype holds no records of its own.
    reason: str = ""

    @model_validator(mode="after")
    def _complete(self) -> Self:
        if self.declared_at == "status" and not self.states:
            raise ValueError("declared_at 'status' needs the states that declare a record")
        if self.declared_at != "status" and self.states:
            raise ValueError("states are only for declared_at 'status'")
        if self.declared_at == "never" and not self.reason.strip():
            raise ValueError("declared_at 'never' needs a reason")
        return self
