"""Portal API of the user's own account."""

import frappe

from tcf_core.account import service
from tcf_core.account.schemas import LanguageIn, PreferencesIn
from tcf_core.sdk.api import portal_api


@portal_api(write=True)
def set_language(data: LanguageIn) -> None:
    """Change the language of the current user's account."""
    service.set_language(frappe.session.user, data.code)


@portal_api(write=True)
def set_preferences(data: PreferencesIn) -> None:
    """Store preferences on the current user's account; a null value removes one
    (FE-SDK-004)."""
    service.set_preferences(frappe.session.user, data.values)
