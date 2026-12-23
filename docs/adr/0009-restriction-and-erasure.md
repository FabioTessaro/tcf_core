# 0009 · Restriction of processing, erased accounts and the erasure ledger

- Status: accepted
- Date: 2026-12-20
- Guide version: 2.5.0
- Rules concerned: SEC-PRIV-004 (MUST), SEC-AUD-004, SEC-REC-005; GDPR Art. 17, 18, 19

## Context

SEC-PRIV-004 asks for a core service for restriction of processing, but the guide does not
say how a restricted record is marked or what the restriction blocks. The product owner
decided this on 2026-12-20.

Erasure had two more gaps:

- An erased account kept its id, which in Frappe is the person's e-mail address. That id
  stays in every record's `owner` and `modified_by`, and in every link to the account.
- Restoring a backup taken before an erasure brings the person's data back.

## Decision

**Restriction.** A Processing Restriction record lists the records `locate` finds for the
person. Records saved later with the person's data join the list. While the restriction is
active, those records:

- are left out of lists, link fields, reports and search (`permission_query_conditions` on
  every doctype, and list endpoints that read without permissions) for everyone but the
  Data Protection Officer;
- are not served to the integration API;
- are read-only for everyone but the Data Protection Officer;
- are the subject of no e-mail, and no e-mail goes to the person. The only exception is the
  notice that the restriction will be lifted.

Lifting a restriction requires the date the person was told (Art. 18(3)). Erasure ends a
restriction without notice, because the person asked for more.

**Erased accounts.** Once an erased account has been anonymised, it is renamed to
`erased-<hash>@erased.<site>`. Frappe rewrites every link to it, and a background job
rewrites `owner` and `modified_by` in every table except the audit trail's. The audit trail
keeps the original id, because its events never change (SEC-AUD-004).

**Erasure ledger.** Each erasure's audit event carries the subject's key: an HMAC-SHA256 of
who was erased, keyed with the site's encryption key. The key identifies nobody on its own.
The audit archive (SEC-AUD-005) holds these events outside the database. After a restore,
`bench --site <site> core-privacy replay-erasures --archive <dir> --since <backup date>`
erases again everyone whose key matches.

**Controlled records.** Erasure never deletes a record its doctype's retention declaration
says is declared (SEC-REC-005). It anonymises it instead.

## Consequences

- The Administrator account holds every role, the Data Protection Officer included, so it is
  exempt from the restriction like the officer.
- Desk lists are filtered like every other list. A System Manager does not see restricted
  records in them.
- The archive is copied every hour, so an erasure done in the hour before a failure may be
  missing from it. The request records in the governance app list every erasure, so they
  can be checked by hand.
- Frappe's own copies, such as Version documents, comments and communications, are not
  covered by the inventories. No platform doctype tracks Frappe versions today.
- This is a guide candidate: how a restricted record is marked and what it blocks.
