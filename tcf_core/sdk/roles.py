"""Core role constants (guide 202), exported to the portal by the roles
exporter (guide 31). Declare each role once here and use the constant."""

# Read-only access to the audit trail, without System Manager rights (SEC-AUD-011).
AUDITOR = "Auditor"

# Manages parties, their types, identifiers and members in Desk (guide 21).
PARTY_MANAGER = "Party Manager"

# Approves disposition lists and manages retention classes and legal holds (SEC-REC-003).
RECORDS_MANAGER = "Records Manager"

# Edits Core Settings: portal name, capability providers, rate limits, sessions (SYS-APP-010).
PLATFORM_ADMINISTRATOR = "Platform Administrator"

# Classification levels and authorisations, the file policy tightening, security incidents
# (DOM-CLS-003, BE-FILE-006, SEC-INC-001).
SECURITY_MANAGER = "Security Manager"

# Integration clients, their scopes and their keys (BE-API-011).
INTEGRATION_MANAGER = "Integration Manager"

# Data-subject requests, the record of processing, personal-data breaches (guide 305, SEC-INC-004).
DATA_PROTECTION_OFFICER = "Data Protection Officer"

# Accounts, role assignment and the access review (SEC-BASE-010), never System Manager or
# Access Manager itself.
ACCESS_MANAGER = "Access Manager"
