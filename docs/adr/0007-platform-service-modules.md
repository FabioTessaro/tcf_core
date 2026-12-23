# 0007 · Core's platform-service modules and their extra files

- Status: accepted
- Date: 2026-12-20
- Guide version: 2.5.0
- Rules concerned: BE-STR-001, BE-STR-002, BE-STR-005, SYS-APP-003

## Context

Guide 200 describes a slice as a feature with a portal API: `api.py`, `service.py`,
`queries.py`, `schemas.py` and the other files it lists (BE-STR-002). Each feature is a
Frappe module listed in `modules.txt` (BE-STR-001).

Most of core is not like that. Core builds infrastructure that feature apps use, and feature
apps build the screens (SYS-APP-003). Its features are platform services: the object store
and antivirus for files, the audit hash chain, the integration router, the health endpoint,
the privacy inventories. Their code does not fit `service.py` and `queries.py` alone. A store
client, a scanner protocol and a download route are separate concerns, and putting them in one
`service.py` would hide that.

The full conformance check of 2026-12-20 found two gaps:

- `account`, `auth`, `launcher`, `health` and `privacy` were not in `modules.txt`;
- core's slices hold files that are not in the BE-STR-002 list, and only
  `tcf_core_shared/requests.py` had an ADR (0005).

## Decision

**Every feature folder is a Frappe module.** `modules.txt` lists `Account`, `Auth`,
`Launcher`, `Health` and `Privacy` too, even when they hold no doctype. The new `Incidents`
module (guide 309) is listed from the start. The folders that are not features stay out:
`sdk/` (core's surface for other apps), `interface/` (BE-INT-001), `tests/` (contract tests),
`locale/`, `public/` and `www/`.

**A platform-service slice may hold more files**, each with one concern and named after it.
The rest of the slice uses them; other features still use only the slice's `service.py`
or `queries.py` (BE-STR-005), and other apps use only `sdk` (BE-SDK-001). The files are:

| Slice | File | Concern |
|---|---|---|
| `audit` | `changes.py` | Doc events that record data and configuration changes of every doctype (SEC-AUD-001, 002) |
| `audit` | `denials.py` | Permission denials recorded as security events (SEC-AUD-001) |
| `auth` | `user.py` | Mixin for Frappe's User (`extend_doctype_class`): account emails in the recipient's language (BE-I18N-003) |
| `files` | `checks.py` | The checks of every upload: type by content, size, source, classification against the storage class (DOM-CLS-005) |
| `files` | `clamav.py` | The ClamAV client behind the `virus_scanner` capability |
| `files` | `download.py` | The download route and signed links (BE-FILE-008, 011) |
| `files` | `file.py` | Mixin for Frappe's File that reads from the object store |
| `files` | `migrate.py` | `bench core-files migrate`: moves files on disk into the store |
| `files` | `policies.py` | The registry of every app's file policies, with Core Settings' tightening applied (BE-FILE-006) |
| `files` | `scan.py` | The antivirus flow: quarantine, scan, release (guide 208 §4) |
| `files` | `setup.py` | The custom fields core adds to File, kept in step on migrate |
| `files` | `storage.py` | Frappe's `write_file` and `delete_file_data_content` hooks |
| `files` | `store.py` | The S3 client of the object store |
| `files` | `transfer.py` | Large-file transfers straight to the store, in parts |
| `health` | `checks.py` | Health checks and the scheduler heartbeat (SEC-OBS-007) |
| `health` | `endpoint.py` | `/api/ext/health` for monitors, behind the site's token (SEC-OBS-007) |
| `integration` | `router.py` | The `/api/ext/` router: authentication, scopes, rate limits, idempotency (guide 204) |
| `party` | `validation.py` | Party, identifier and membership checks shared by the party doctypes |
| `privacy` | `account.py` | An erased account renamed to its pseudonym (ADR 0009) |
| `privacy` | `declarations.py` | The personal-data declaration models and `pii()` (SEC-PRIV-001, 002) |
| `privacy` | `inventory.py` | Reads every app's declarations without a site (the contract test, the record of processing) |
| `privacy` | `ledger.py` | The erasure ledger: subject keys, replayed from the audit archive after a restore (ADR 0009) |
| `privacy` | `redaction.py` | Log redaction (SEC-PRIV-003), used by `sdk.logging` |
| `privacy` | `render.py` | A subject's export as a JSON or PDF file, stored through `sdk.files` (SEC-PRIV-004) |
| `privacy` | `restriction.py` | Restriction of processing: the list, permission, document and e-mail hooks (ADR 0009) |
| `records` | `declarations.py` | The doctype retention declaration model (SEC-REC-005) |
| `records` | `retention.py` | Reads every app's retention declarations (the contract test, `sdk.records`) |
| `tcf_core_shared` | `codes.py` | The code pattern of catalogue records: Party Type, Identifier Type, Classification Level (DOM-PTY-002, 007, DOM-CLS-006) |
| `tcf_core_shared` | `install.py` | `before_app_install`: the `core_sdk_version` check (SYS-DEP-002) |

A new file of this kind is added to this table in the same pull request.

## Consequences

- Feature apps keep the strict slice layout: this ADR is for core's platform services only.
- Module Def names are global on a site: no other app may name a module `Account`, `Auth`,
  `Launcher`, `Health`, `Privacy` or `Incidents`.
- Guide candidate: let platform-service slices of the core app hold more files, each named
  after its concern, in guide 200.
