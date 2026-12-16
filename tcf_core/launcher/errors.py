"""Error codes of the launcher (guide 30)."""

from frappe.utils.translations import N_

from tcf_core.sdk.errors import ErrorCatalog, ErrorCode


class LauncherErrors(ErrorCatalog):
    namespace = "core.launcher"
    generic = N_("The apps could not be loaded. Try again.")

    APP_UNAVAILABLE = ErrorCode(422, N_("This app is not available."))
