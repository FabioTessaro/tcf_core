"""Portal API of the user's own account."""

import frappe

from tcf_core.account import service
from tcf_core.account.schemas import LanguageIn
from tcf_core.sdk.api import portal_api


@portal_api(write=True)
def set_language(data: LanguageIn) -> None:
    """Change the language of the current user's account."""
    service.set_language(frappe.session.user, data.code)
