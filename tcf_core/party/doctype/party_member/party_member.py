"""Party Member: the user acts for the party; the basis of party scoping (DOM-PTY-006)."""

from __future__ import annotations

import frappe
from frappe.model.document import Document

from tcf_core.party.errors import PartyErrors
from tcf_core.party.validation import check_validity
from tcf_core.sdk.party import WEBSITE_USER


class PartyMember(Document):  # type: ignore[misc]  # Frappe is untyped
    def validate(self) -> None:
        check_validity([self])
        # SEC-MOD-003: external users are Website Users, never given Desk access.
        if frappe.db.get_value("User", self.user, "user_type") != WEBSITE_USER:
            raise PartyErrors.MEMBER_NOT_EXTERNAL()
        duplicate = frappe.db.exists(
            "Party Member", {"user": self.user, "party": self.party, "name": ["!=", self.name]}
        )
        if duplicate:
            raise PartyErrors.MEMBER_DUPLICATE()
        if self.is_primary:
            # One primary party per user: the new primary replaces the old one.
            # perm-bypass: the user's other memberships, whoever may edit this one.
            others = frappe.get_all(
                "Party Member",
                filters={"user": self.user, "is_primary": 1, "name": ["!=", self.name]},
                pluck="name",
            )
            for name in others:
                frappe.db.set_value("Party Member", name, "is_primary", 0)
