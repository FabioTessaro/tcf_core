"""Constants of the auth feature."""

# Frappe's login protection (SEC-BASE-002, SEC-RATE-004): failed attempts before the account
# is locked, and how long it stays locked. Frappe's own defaults are 10 attempts, 60 seconds.
LOGIN_ATTEMPTS_BEFORE_LOCK = 5
LOCK_SECONDS = 600

# Frappe's password policy: zxcvbn strength score of at least 3 (SEC-BASE-002).
MINIMUM_PASSWORD_SCORE = 3

# Sessions end after this long without activity (SEC-BASE-003), unless Core Settings says
# otherwise: 8 hours for System Users, 2 hours for Website Users.
SESSION_MINUTES_SYSTEM_USERS = 480
SESSION_MINUTES_WEBSITE_USERS = 120
# Frappe records a session's activity at most every ten minutes: a shorter lifetime would end
# the sessions of active users.
MIN_SESSION_MINUTES = 15
