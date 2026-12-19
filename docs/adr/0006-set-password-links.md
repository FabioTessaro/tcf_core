# 0006 · Which emails lead to the portal's set-password page

- Status: accepted
- Date: 2026-12-19
- Guide version: 2.1.0
- Rules concerned: FE-SHELL-010, FE-SHELL-011, BE-API-022, BE-API-036, SEC-AUD-001, SEC-OBS-005

## Context

FE-SHELL-010 says password-reset emails SHOULD lead to the portal's
set-password page, and that Frappe's own `/update-password` page stays for
Desk-only flows. Frappe sends a link to `/update-password` from three places:

1. core's password-reset request and the expired-password sign-in, which core
   now handles itself;
2. the welcome email of a new user;
3. the "Reset password" action on a User in Desk.

Frappe builds the link inside `User._reset_password`, so changing the last two
means overriding Frappe's User controller or its email templates. That work
belongs with the Desk style pass, which will restyle those emails and pages
anyway.

## Decision

- Core's reset request and the expired-password sign-in send a link to
  `/portal/set-password?key=…`. Frappe makes and stores the key and sends its
  own email template; only the link's address is the portal's
  (`tcf_core.auth.service.send_reset_link`).
- **Not yet:** welcome emails and Desk's "Reset password" keep Frappe's
  `/update-password` page until the Desk style pass. This is a recorded
  deviation from FE-SHELL-010, which is a SHOULD rule. It does not block core's
  first release.
- The page checks the key when it opens (`check_reset_key`), so an invalid or
  expired link says so before the person types anything. That endpoint and
  `set_password` are POST only, so keys never appear in URLs that servers log.
  Both are guest auth endpoints (BE-API-022).
- Frappe's strength check compares the new password with the signed-in user,
  who is Guest during a reset. `set_password` compares it with the account's own
  name, email and birth date instead. Frappe still applies its policy.
- After a successful save the account is signed in, as Frappe does, and the
  portal loads again at the launcher. Browsers' password managers save
  the new password because the page has a real form, a hidden `username` field
  holding the account's email, two `new-password` fields, and a full page load
  after the save.
- Until a mail server exists, a developer reads the link in its own
  development log, `logs/tcf_core.auth.dev_links.log`. It is written there only
  in developer mode and only when no outgoing Email Account exists, and then no
  email is attempted. A reset link is a credential, so this file is the one
  exception SEC-OBS-005 allows (guide 2.1.0): it is never shipped to the
  central log store, and nothing is written there on any other site.

## Consequences

- `set_password` calls Frappe's private helpers
  (`_get_user_for_update_password`, `reset_user_data`) to keep key checks,
  expiry and the policy in Frappe (BE-API-022). A Frappe upgrade that changes
  them fails `tcf_core.auth.tests.test_service`.
- The e2e accounts `e2e.reset.desktop@example.com` and
  `e2e.reset.mobile@example.com` get a known reset key from the seed, because
  Frappe stores only the key's hash.
- **Follow-up (Desk style pass):** send welcome emails and Desk's
  "Reset password" to the portal page too, then remove the deviation.
- The password-manager form and keys sent by POST only became guide rules in
  2.2.0 (FE-SHELL-011, BE-API-036).
