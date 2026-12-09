# Conformance

This repository **targets** Platform Architecture Guide 1.8.0
(`FND-CONF-001`). It switches to "Conforms to" when the list of open rules
below is empty and CI passes (`FND-CONF-006`); until then it stays out of
`platform.lock` (`FND-CONF-005`).

## Open rules

| Rule | What is missing | Closes when |
|---|---|---|
| BE-API-032 | `just api-diff` is inactive (ADR 0001) | A release tag exists and the core sdk exports the contracts |
| BE-SDK-002, BE-SDK-020, CT-ERR-001…008 | The sdk has only `boot` and `roles`: no API decorators, error catalog, pagination, capabilities, party, settings, realtime, jobs, files, audit, esign, classification, records, logging, testing modules (guide 202) | Each module exists as its first user needs it |
| DEL-CD-003 | `tcf_core.sdk.audit.record_deploy`, which every platform deploy calls (step 8), does not exist | The audit module exists |
| SYS-DEP-002 | Core does not refuse to install an app outside its `core_sdk_version` range | The install check exists |
| SYS-ACC-002, SYS-ACC-006 | The portal page does not redirect guests from protected paths; no request guard for Website Users | The page controller and the request guard exist |
| CT-BOOT-001, 003, 004, FE-CACHE-004 | Boot data has only `csrf_token`, `lang` and `session`: no `available_languages`, `parties`, `capabilities`, `settings`, `portal_boot` hook, `build_id`, `X-Build-Id` header or reload prompt | The boot sdk module and the client exist |
| CT-REG-001, 002 | No app-list method; the launcher view is blank | The launcher is built |
| FE-SHELL-002, 003, 004 | The guard checks the session only (no roles or party types); the login view is blank, so no destination to validate; errors are not reported with `trace_id` | The auth views, the client and the app routes exist |
| FE-CLI-002, 004, 005, FE-CACHE-005 | `shared/frappe` has only `session.ts`: no client, call, resource, realtime, errors, permissions; no `ConnectionBanner` | The first API call |
| Guide 403 | The backend contract tests do not exist | The sdk exists |
| CT-GEN-001, guide 31 | No API types, error catalog or role constants exporters | The sdk modules they read exist |
| TST-STR-004, TST-E2E-001 | The mandatory core journeys (guide 404) have no specs | The views they exercise exist |
| TST-STR-001 | Accessibility runs in component tests only: the e2e spec has no axe scan, and `tests/integration/` is empty | The views and journeys exist |
| CMP-REG-003, CMP-TRC-003 | No traceability rows for the norms the app covers | The first feature covering a norm |

## Implemented

| Rule | Where |
|---|---|
| DEL-REPO-004 | README, `SECURITY.md`, `justfile`, `.pre-commit-config.yaml`, `.github/workflows/ci.yml`, `docs/adr/`, lockfiles, `renovate.json` |
| DEL-CI-002, DEL-TOOL-003 | `ci.yml` calls the platform's `ci-app.yml` at `platform_ref`; `just sync-config` / `just check-config` |
| BE-STR-001, 003, 004 | `modules.txt`, `hooks.py` (wiring only), `tcf_core_shared/` |
| SYS-DEP-004, BE-SDK-001 | import-linter contracts in `pyproject.toml` (`just lint`) |
| FE-COMP-001…007, 010, 011 | `frontend/plugins/` (`discover-apps`, `emit-shared-assets`, `copy-index-html`), `vite.config.ts`, `src/app/router/register-apps.ts` |
| FE-STR-001, 004 | `frontend/eslint.config.js` (eslint-plugin-boundaries) |
| FE-CLI-001 | `frontend/eslint.config.js` (`fetch`, `XMLHttpRequest` and `axios` outside `shared/frappe/client.ts`) |
| FE-CLI-003 | `Form` and `FormField` in `src/shared/components/forms/`, `useFormField` in `src/shared/composables/` (server errors mapped to fields by name) |
| FE-SHELL-001, 005, FE-CACHE-002, 003 | Auth routes only are public; catch-all route; `www/portal.py` (`no_cache`); `src/app/providers/error-handler.ts` |
| FE-I18N-002, 003, 004 | `src/shared/i18n/merge-locales.ts`, `tests/contract/locales-parity.test.ts` |
| FE-I18N-005 | Built-in texts from `common.*` in `src/shared/i18n/locales/`; a typed `texts` prop on every shared component (`src/shared/i18n/text-overrides.ts`), read by `useTexts`; `tests/contract/texts.test.ts`; ADR 0003 |
| FE-STY-001, 002, 004, 005, 006 | `src/styles/themes/` (tokens, light and dark themes, scales), `tailwind.preset.ts` (scales replaced by tokens), `stylelint.config.js` (raw values only in token and typography files, lengths only through tokens), `tests/contract/tokens.test.ts`, `tests/contract/component-folders.test.ts` (scoped component SCSS, abstracts only through `_index.scss`) |
| FE-TYP-001…003 | `src/styles/typography/` (typefaces, scripts, devices, roles, resolver), `type-<role>` utilities, `tests/contract/typography.test.ts` |
| FE-FONT-001…004 | `src/assets/fonts/` (Noto Sans, Noto Sans Mono, `LICENSE.txt`, `SOURCE.md`), `plugins/copy-index-html.ts` (critical font preload) |
| FE-ICON-001…005, FE-ASSET-001 | `src/assets/icons/material-symbols/`, `plugins/emit-shared-assets.ts` (subset font, stylesheet, `public/shared-assets/` with manifest version), `Icon` and `Logo` in `src/shared/components/primitives/`, `public/` favicons, `tests/contract/icons.test.ts` |
| Guide 101 (component categories) | `frontend/eslint.config.js` (direction primitives → forms, overlays, data, feedback → layout, navigation); shared behaviour in `src/shared/composables/` and `src/shared/directives/`; media components in `data/` (ADR 0003) |
| FE-STR-003, 005 | Component folders in `src/shared/components/`, `src/app/layouts/` and `src/platform/*/views/`, private parts in their component's folder (ADR 0003); `tests/contract/component-folders.test.ts` |
| TST-FE-001, 002, TST-STR-003 | `vitest.config.ts` (every app's frontend, coverage thresholds), `tests/setup.ts` (MSW, unhandled requests fail) |
| TST-STR-002 | Test names cite the rule IDs they verify, beside the specification section (ADR 0003) |
| TST-STR-005 | `tests/utils/texts.ts` (`tk`: texts asserted through keys), `tests/contract/texts.test.ts` |
| Guide 403 (frontend contract tests) | `tests/contract/`: `tokens`, `typography`, `icons`, `locales-parity`, `manifests`, `texts`, `component-folders` |
| DEL-TOOL-001, 002 | Storybook for component stories (`just storybook`), `vitest-axe` for the axe layer, the runtime libraries `@floating-ui/dom`, `@tanstack/vue-virtual` and Luxon (ADR 0003) |

## Recorded deviations

| Rule | Decision |
|---|---|
| FE-STY-003 | Component styling, layout and spacing included, stays in the component's SCSS file, which follows its specification page (ADR 0003) |
