"""Read models of the user's own account (BE-LAY-001)."""

from tcf_core.account.schemas import AccountBoot
from tcf_core.sdk import preferences


def portal_boot() -> AccountBoot:
    """Core's boot data for a signed-in user: their preferences, so the portal draws saved
    layouts from the first paint (CT-BOOT-001, FE-SDK-004)."""
    return AccountBoot(preferences=preferences.all_for())
