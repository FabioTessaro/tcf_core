"""Error codes of data-subject request support (guide 30, guide 305)."""

from frappe.utils.translations import N_

from tcf_core.sdk.errors import ErrorCatalog, ErrorCode


class PrivacyErrors(ErrorCatalog):
    namespace = "core.privacy"

    # SEC-PRIV-004, GDPR Art. 18: restricted data is kept but not processed.
    RESTRICTED = ErrorCode(
        409,
        N_("Processing of this person's data is restricted: the record can only be read."),
    )
    ALREADY_RESTRICTED = ErrorCode(
        409, N_("Processing of this person's data is already restricted.")
    )
    NOT_RESTRICTED = ErrorCode(409, N_("Processing of this person's data is not restricted."))
    # GDPR Art. 18(3): the person is told before a restriction is lifted.
    NOTICE_REQUIRED = ErrorCode(
        409, N_("Tell the person that the restriction will be lifted before lifting it.")
    )
    STANDARD_ACCOUNT = ErrorCode(409, N_("The Administrator and Guest accounts cannot be erased."))
    LAST_SYSTEM_MANAGER = ErrorCode(
        409,
        N_("This is the last enabled System Manager: give the role to someone else first."),
    )
    SUBJECT_NOT_FOUND = ErrorCode(404, N_("No such person."))
