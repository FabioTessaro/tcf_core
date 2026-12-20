"""Frappe's User, sending its emails in the recipient's language (BE-I18N-003):
`extend_doctype_class` mixin.

Frappe renders the welcome, password reset and password notification emails in the language of
the request that sends them: an administrator's when they create the account, the browser's on
a reset requested from the sign-in page. They are rendered here in the account's own language,
else the site's.
"""

from __future__ import annotations

from typing import Any

import frappe
from frappe.translate import get_user_lang, print_language


class PlatformUser:
    """Mixed into Frappe's User class (`hooks.py`: `extend_doctype_class`). Each method that
    writes an account email, its subject included, runs in the recipient's language."""

    name: str

    def password_reset_mail(self, *args: Any, **kwargs: Any) -> Any:
        with print_language(recipient_language(self.name)):
            return super().password_reset_mail(*args, **kwargs)  # type: ignore[misc]  # the mixin's base is Frappe's User

    def send_welcome_mail_to_user(self, *args: Any, **kwargs: Any) -> Any:
        with print_language(recipient_language(self.name)):
            return super().send_welcome_mail_to_user(*args, **kwargs)  # type: ignore[misc]  # as above

    def send_password_notification(self, *args: Any, **kwargs: Any) -> Any:
        with print_language(recipient_language(self.name)):
            return super().send_password_notification(*args, **kwargs)  # type: ignore[misc]  # as above

    def send_login_mail(self, *args: Any, **kwargs: Any) -> Any:
        with print_language(recipient_language(self.name)):
            return super().send_login_mail(*args, **kwargs)  # type: ignore[misc]  # as above


def recipient_language(user: str) -> str:
    """The language USER's emails are written in: theirs, else the site's (BE-I18N-003)."""
    return str(get_user_lang(user) if frappe.db.exists("User", user) else frappe.local.lang)
