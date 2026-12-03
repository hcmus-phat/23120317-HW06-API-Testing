STEP 3 of 4 - STATE TRANSITIONS + SECURITY.
Continue numbering from step 2. Write:
(a) state-transition / data-state test cases relevant to this API (FR-10: pending -> confirmed -> shipping -> delivered; cancel only from pending/confirmed; delivered and canceled are final; user may not cancel a shipping order). If the API is stateless, use data-state cases (e.g. results before/after data changes) instead.
(b) security test cases for every SEC-01..SEC-07 item that applies (e.g. SQL injection, XSS payload handling, IDOR, missing/invalid/forged token, role escalation, information disclosure in errors).
Aim for about 15-20 cases.
Output format for test cases (Markdown table, one row per case):
| ID | Title | Technique (EP/BVA/ST/SEC/SCHEMA) | Preconditions | Request (method, URL, headers, body) | Expected status | Expected response / assertions | Requirement ref |
