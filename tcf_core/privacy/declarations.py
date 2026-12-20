"""Personal-data declarations (guide 305, SEC-PRIV-001, 002).

Each feature declares, in its `constants.py`, the personal data of every doctype it owns:

    PERSONAL_DATA = {
        "Leave Request": Inventory(
            purpose="Employees request leave and their managers approve it",
            legal_basis="contract",
            fields={
                "employee_user": PersonalField(category="identification", subject="user"),
                "reason": PersonalField(category="health", special=True),
            },
            erasure="anonymise",
            erasure_reason="Leave is kept for payroll for ten years",
        ),
    }
    NO_PERSONAL_DATA = frozenset({"Leave Type"})

and marks the fields of its pydantic schemas that carry personal data with `pii()`.

Nothing here touches the database: the declarations are code, read the same way with or
without a site.
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

# What kind of personal data a field holds (SEC-PRIV-001).
Category = Literal[
    "identification",  # names, user ids, national or tax identifiers
    "contact",  # e-mail addresses, phone numbers, postal addresses
    "employment",  # job titles, functions, roles in an organisation
    "financial",  # bank accounts, salaries
    "health",  # sickness, disability, medical data (a special category)
    "online",  # IP addresses, user agents, device identifiers
    "free_text",  # text written by people that may name or describe anyone
]

# The legal basis of the processing (GDPR Art. 6(1)).
LegalBasis = Literal[
    "consent",
    "contract",
    "legal_obligation",
    "vital_interests",
    "public_task",
    "legitimate_interests",
]

# What erasure (SEC-PRIV-004) does to a record of the doctype:
# - delete: the record is deleted; anonymised instead when other records link to it;
# - anonymise: its personal fields are emptied or replaced, the record stays;
# - retain: nothing changes, for the reason given (a retention or legal obligation).
# A record under legal hold is never changed (SEC-REC-004).
Erasure = Literal["delete", "anonymise", "retain"]

# Whose data a field identifies: the User it links to, or the Party it links to.
Subject = Literal["user", "party"]


class PersonalField(BaseModel):
    """One field of a doctype that holds personal data."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    category: Category
    # A special category of GDPR Art. 9 (health, beliefs, biometrics, ...): needs a DPIA
    # (SEC-PRIV-006).
    special: bool = False
    # The field holds the data subject's User (a Link to User) or Party (a Link to Party):
    # data-subject requests find the subject's records through it.
    subject: Subject | None = None


class Inventory(BaseModel):
    """The personal data of one doctype (SEC-PRIV-001)."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    purpose: str = Field(min_length=1)
    legal_basis: LegalBasis
    fields: dict[str, PersonalField] = Field(min_length=1)
    # Each record of the doctype is itself about a subject: a Party that is a person, or a
    # User (the account itself).
    subject: Subject | None = None
    # Ignored for child tables: their rows follow their parent (deleted or anonymised with it).
    erasure: Erasure = "delete"
    # Why the record is anonymised or retained rather than deleted.
    erasure_reason: str = ""

    @model_validator(mode="after")
    def _reason_for_keeping(self) -> Inventory:
        if self.erasure != "delete" and not self.erasure_reason.strip():
            raise ValueError(f"erasure {self.erasure!r} needs an erasure_reason")
        return self

    @property
    def categories(self) -> list[str]:
        return sorted({f.category for f in self.fields.values()})

    @property
    def special(self) -> bool:
        return any(f.special for f in self.fields.values())

    def subject_fields(self, kind: Subject) -> list[str]:
        """The fields that hold a subject of KIND."""
        return [name for name, f in self.fields.items() if f.subject == kind]


def pii(default: Any = ..., **kwargs: Any) -> Any:
    """A pydantic field that carries personal data (SEC-PRIV-002):

    class MemberOut(BaseModel):
        email: str = pii()
        full_name: str = pii(max_length=140)
    """
    extra = dict(kwargs.pop("json_schema_extra", None) or {})
    extra["pii"] = True
    return Field(default, json_schema_extra=extra, **kwargs)


def is_pii(model: type[BaseModel], field: str) -> bool:
    """Whether FIELD of MODEL is marked with `pii()`."""
    info = model.model_fields.get(field)
    extra = info.json_schema_extra if info else None
    return isinstance(extra, dict) and extra.get("pii") is True
