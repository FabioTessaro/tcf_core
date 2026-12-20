"""Constants of the account feature."""

from tcf_core.privacy.declarations import Inventory, PersonalField

# The languages of the portal (BE-I18N-004): the registry of the frontend
# (frontend/src/shared/i18n/languages.ts), and a .po file each besides English.
# tests/test_languages.py keeps the three in step.
PORTAL_LANGUAGES = ("en", "it", "de", "es", "fr", "ja", "zh")

# Roles every account holds automatically: not granted, so not in the access review
# (SEC-BASE-010).
AUTOMATIC_ROLES = frozenset({"All", "Guest", "Desk User"})

# Personal data of Frappe's User, the account itself (SEC-PRIV-001, 004): core declares it,
# as Frappe declares none. Erasing an account anonymises these fields and disables it; its
# id stays, because the audit trail names it.
FRAMEWORK_PERSONAL_DATA = {
    "User": Inventory(
        purpose="Accounts of employees and external contacts: sign-in, roles, notifications",
        legal_basis="contract",
        subject="user",
        fields={
            "email": PersonalField(category="contact"),
            "first_name": PersonalField(category="identification"),
            "middle_name": PersonalField(category="identification"),
            "last_name": PersonalField(category="identification"),
            "full_name": PersonalField(category="identification"),
            "username": PersonalField(category="identification"),
            "birth_date": PersonalField(category="identification"),
            "gender": PersonalField(category="identification"),
            "user_image": PersonalField(category="identification"),
            "banner_image": PersonalField(category="identification"),
            "phone": PersonalField(category="contact"),
            "mobile_no": PersonalField(category="contact"),
            "location": PersonalField(category="contact"),
            "interest": PersonalField(category="free_text"),
            "bio": PersonalField(category="free_text"),
            "email_signature": PersonalField(category="free_text"),
            "last_ip": PersonalField(category="online"),
        },
        erasure="anonymise",
        erasure_reason=(
            "The account's id stays, disabled, because the audit trail names it (SEC-AUD-004)"
        ),
    ),
}
