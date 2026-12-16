# 0005 · Core's request hooks and the files the core app adds

- Status: accepted
- Date: 2026-12-14
- Guide version: 1.9.0
- Rules concerned: BE-STR-002, BE-STR-003, SYS-LIFE-001, SEC-MOD-020, SEC-MOD-021,
  SEC-BASE-007, CT-BOOT-003, CT-ERR-001, DOM-SET-002, guide 31

## Context

The guide asks core for platform-wide request behaviour: a trace id per request
(SYS-LIFE-001), a `before_request` guard for external users (SEC-MOD-020), the
`X-Build-Id` header on every response (CT-BOOT-003), security headers
(SEC-BASE-007), and the error envelope for every error a portal or integration
client receives (CT-ERR-001). BE-STR-002 lists the files of a slice and has no
place for request hooks; `hooks.py` holds wiring only (BE-STR-003). Two more
files have no place in the layout of guide 200: the catalog exporter of guide
31, and core's settings accessor, because the core app's `public/` folder is
also Frappe's static asset folder.

## Decision

- **Request hooks** live in `tcf_core/tcf_core_shared/requests.py`, wired in
  `hooks.py`:
  - `before_request`: takes the client's `X-Trace-Id` or creates one, then
    runs the guard.
  - `auth_hooks`: the guard again. Frappe authenticates API keys and tokens
    after the `before_request` hooks, so service accounts are known only there.
  - `after_request`: `X-Trace-Id`, `X-Build-Id`, `X-Content-Type-Options`,
    `Referrer-Policy`, a strict Content-Security-Policy on the portal page
    (`frame-ancestors 'self'` elsewhere, where Desk keeps Frappe's pages), and
    Frappe's own JSON errors rewritten as envelopes for requests that carry
    `X-Trace-Id` (the platform's clients; Desk sends none and keeps Frappe's
    format).
- **The guard** applies to Website Users on `/api/` paths and RPC calls: it
  allows the methods declared with an sdk decorator (the registry of
  `tcf_core.sdk.api`, SEC-MOD-021), login and logout, and the two methods the
  socket.io server calls. Pages (the portal, the website, file downloads)
  check permissions themselves and are not blocked.
- **The catalog exporter** is `tcf_core/sdk/errors_export.py`, run by
  `just generate`. It writes to `frontend/src/shared/frappe/generated/`.
- **Core's settings accessor** is `tcf_core/public/settings.py`, as DOM-SET-002
  says. Because `public/` is also Frappe's asset folder, its Python files are
  served as static files. They hold no secrets (DOM-SET-003), and the source
  is public under AGPL anyway.

## Consequences

- One more file in `tcf_core_shared/`, and one in `sdk/` that apps never
  import.
- A Website User calling a method without an sdk decorator is refused even if
  Frappe whitelists it. The `whitelist` contract test (guide 403) closes the
  remaining gap, a method in `api.py` without a decorator.
- Guide candidates: a place for request hooks in guide 200; the collision of
  `<app>/public/` (backend surface) with Frappe's asset folder.

## Update (guide 2.0.0)

Both guide candidates became rules. Request hooks are BE-STR-007. The backend
surface moved to `<app>/interface/` and `<app>/public/` holds static files only
(BE-STR-008), so core's settings accessor is now
`tcf_core/interface/settings.py` and is no longer served as a static file.

## Review

When the integration router exists: service accounts must then reach only it.
