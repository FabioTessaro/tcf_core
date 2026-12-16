# tcf_core

Targets Platform Architecture Guide 1.10.0.

The core of the TCF systems

`tcf_core` is a **core app** of the platform (guide chapter 11).
It owns the portal (the Vue shell every app plugs into), the backend and
frontend sdks other apps import, and the platform services.

| Path | Holds |
|---|---|
| `tcf_core/hooks.py` | Frappe wiring only (BE-STR-003) |
| `tcf_core/modules.txt` | One Frappe module per feature, plus `Tcf Core Shared` (BE-STR-001) |
| `tcf_core/tcf_core_shared/` | Code shared by two or more features (BE-STR-004) |
| `tcf_core/sdk/` | The backend sdk: the only part of this app other apps import (BE-SDK-001) |
| `tcf_core/www/portal.py` | The portal page controller; `portal.html` is written by the frontend build |
| `frontend/` | The portal: shell, core features, sdk, shared code, styles, and the toolchain that builds, lints and tests every app's frontend (guide 10) |
| `docs/` | `conformance.md` and the ADRs of this repository |

## Working on it

The checkout lives in `frappe-bench/apps/tcf_core` of the development
environment. Recipes run in the development container (ADR 0002):

```bash
just                       # list the recipes
just setup                 # platform checkout, dependencies, hook environments
just ci                    # what CI runs on every pull request
just test-backend          # Frappe tests on the minimal test site
```

The portal is served at `/portal` of the development site once built
(`just build`). `just dev` starts the Vite dev server with hot reload: open
the portal at <http://localhost:5173/portal>. Its pages still come from the
bench (login wall, boot data); everything else is proxied to it.

Shared tool configuration (`ruff.toml`, `mypy.ini`, `.pre-commit-config.yaml`,
…) comes from the platform repository at the commit pinned in the `justfile`:
change it there, then `just sync-config` (DEL-TOOL-003).

## Conformance

This repository targets the guide; the rules that do not hold yet are listed in
[`docs/conformance.md`](docs/conformance.md). It switches to "Conforms to" when
that list is empty and CI passes (FND-CONF-006). Until then it is not added to
`platform.lock` (FND-CONF-005).

## Licence

AGPL-3.0 — see `LICENSE`.
