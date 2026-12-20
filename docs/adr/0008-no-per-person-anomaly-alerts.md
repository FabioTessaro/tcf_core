# 0008 · No anomaly alerts on individual people's behaviour

- Status: accepted
- Date: 2026-12-20
- Guide version: 2.5.0
- Rules concerned: SEC-AUD-020 (SHOULD), SEC-AUD-010, SEC-PRIV-006, SEC-INC-002

## Context

SEC-AUD-020 says anomaly alerts SHOULD exist for three things: bulk downloads, access to
controlled data outside working hours, and repeated permission denials. Each alert watches
what one person does and compares it with a norm, such as a volume, a time of day or a count.

The platform has assessed that its audit trail needs no DPIA
(`docs/privacy/audit-trail-assessment.md`). The assessment rests on the trail being
accountability logging, not systematic monitoring of employees. Alerts on individual
behaviour would be that kind of monitoring. They would also need working hours per person,
which is employment data. And under SEC-AUD-010 and Italian Workers' Statute art. 4, using
such data needs documented purposes and may need a union agreement.

## Decision

Core builds no alerts on individual people's behaviour. The data stays available, and an
investigation reads it on demand:

- **Permission denials** are recorded as security events. Repeats of one denial (same
  user, method and path) within a minute count as one event (`audit/denials.py`). Auditors
  filter them with `sdk.audit.events`.
- **Downloads** of files at classification levels with `audit_reads` are recorded as reads
  (DOM-CLS-004), and so are reads of records at those levels. Auditors filter them the same
  way.
- **Attacks on accounts** are detected: repeated failed logins open a security incident
  candidate (SEC-INC-002, `incidents/service.py`). This alert is about the account under
  attack, not about how an employee works.

## Consequences

- SEC-AUD-020 is a documented deviation and leaves the open rules.
- A deployment that wants these alerts adds them in its own app after a DPIA, and must redo the
  audit trail assessment.
- Guide candidate: SEC-AUD-020 could name the DPIA and labour-law conditions under which the
  alerts apply.
