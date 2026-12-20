# Audit trail: monitoring assessment and purposes

- Date: 2026-12-20
- Rules concerned: SEC-PRIV-006, SEC-AUD-010, SEC-OBS-008; GDPR Art. 35; Italian Workers'
  Statute (Law 300/1970) art. 4
- Outcome: **no DPIA is required** for the audit trail as built today
- Review: before the first deployment with employees, by the Data Protection Officer and
  counsel on labour law; again whenever a trigger listed below occurs

## What the audit trail records

Core records an Audit Event for each data change, configuration change, business action,
security event and, for classification levels with `audit_reads`, each read (guide 302). An
event names the acting account, the record, the time, the channel, the IP address and the
user agent. The trail is a hash chain: nobody may change or delete it (SEC-AUD-004, 007). Its
inventory is `tcf_core/audit/constants.py` (`PERSONAL_DATA`), and it is listed in the record
of processing (`record-of-processing.json`).

## Purposes

The audit trail exists only for these purposes:

1. **Security**: detecting and investigating incidents, such as a broken hash chain, malware,
   repeated failed logins or unauthorised access (guide 309);
2. **Accountability and legal obligations**: proving who changed controlled records, and
   when and why (ISO 9001, ISO 27001 A.8.15, NIS2 Art. 21, record-keeping obligations);
3. **Integrity of records**: showing that records and configuration were not changed
   without trace.

It is **not** used to measure, rate or compare employees' performance, working time or
productivity (SEC-AUD-010). No report, export or screen of the platform offers that.

## Assessment

GDPR Art. 35 requires a DPIA when processing is likely to result in a high risk. The
platform's assessment is that the audit trail does not, for these reasons:

- **The purpose is narrow.** The trail records actions on business records and security
  events, for the purposes above. It does not record keystrokes, screens, location,
  communications content or time spent on tasks.
- **It holds no special categories today.** The field-level diffs repeat what the changed
  records hold, and no doctype declares data of GDPR Art. 9 or 10. When one does, this
  assessment is redone (below).
- **Access is limited and read-only.** Only the Auditor and System Manager roles can read
  events. Auditors cannot change anything (SEC-AUD-011). Exports through the audit read API
  (`sdk.audit`) are recorded in the trail too.
- **Nothing is decided automatically about people.** Detectors open incident candidates,
  and people triage them. There is no profiling and no scoring.
- **Retention is bounded.** Audit retention follows the longest retention class of the
  records concerned, never shorter than the `audit` class (SEC-AUD-009). Disposition is not
  built yet (SEC-REC-003).

**Open point for review.** The EDPB guidelines on DPIAs (WP248 rev.01) list "systematic
monitoring" and "vulnerable data subjects", which include employees, among their criteria.
They say that processing meeting two criteria usually needs a DPIA. This assessment holds
that the trail is accountability logging with a narrow purpose, not systematic monitoring of
employees. The Data Protection Officer confirms or overturns that reading before the first
deployment with employees.

## Labour law (SEC-AUD-010)

- Employees are informed of the audit trail, its purposes, what it records and how long it
  is kept, in the privacy notice for staff (GDPR Art. 13). The deploying organisation writes
  and gives that notice.
- In Italy, Workers' Statute art. 4 allows tools used to perform the work and access records.
  The deploying organisation checks with its counsel whether a union agreement or an
  authorisation is needed for its use of the trail. Data from the trail is used only for the
  purposes above.

## When this assessment must be redone

- A feature records more about employees' activity, for example reads at more levels,
  working times or anomaly alerts on individual behaviour (SEC-AUD-020).
- Audit data is used for a new purpose.
- A doctype declares special categories (SEC-PRIV-006). The `personal_data` contract test
  then asks for a DPIA reference.
