# FR-18 Order management (admin) - GET /api/admin/orders, PUT /api/admin/orders/:id/status (Pool C)

Student: Nguyễn Đức Phát - 23120317. Oracle = SRS/API spec (not observed behaviour).
Verdicts: **VALID** (correct as generated), **INVALID** (wrong oracle / out of scope / destructive), **INCOMPLETE** (right idea, needed correction).
Action: kept / fixed / dropped / merged (same request and oracle executed under another ID).

## 1. AI-generated cases - audit

| ID | Title (AI) | Technique | Verdict | Action | Reasoning | Correction | Result |
|---|---|---|---|---|---|---|---|
| FR18-AI-01 | Admin lists all orders: response schema and Content-Type | EP, SCHEMA | **VALID** | kept | Schema + Content-Type of list (created_at, user_name accepted). | - | PASS |
| FR18-AI-02 | List contains the orders of every user | EP | **VALID** | kept | FR-18: admin sees orders of all users. | - | PASS |
| FR18-AI-03 | List without an Authorization header | EP (invalid token: missing) | **VALID** | kept | SEC-02 missing token. | - | PASS |
| FR18-AI-04 | List with a malformed or wrong-scheme token | EP (invalid token: format) | **INCOMPLETE** | fixed | 401 only; spec does not fix the code. | Accept 401/403. | PASS |
| FR18-AI-05 | List with a valid token of a normal user | EP (invalid role), SEC | **VALID** | kept | SEC-03 user role on admin list. | - | FAIL (BUG-FR18-01) |
| FR18-AI-06 | List with unexpected query parameters, including an injection string | EP (invalid query), SEC | **VALID** | kept | Unknown query params / injection ignored. | - | PASS |
| FR18-AI-07 | Valid update pending → confirmed: response and side effects | EP, SCHEMA, ST | **VALID** | kept | Valid update + side-effect read-back. | - | PASS |
| FR18-AI-08 | :id lower boundary values 0 and -1 | BVA | **VALID** | kept | BVA 0 and -1 (split 08/08b). | - | PASS |
| FR18-AI-09 | :id = existing maximum + 1 (non-existent) | BVA | **VALID** | kept | BVA max+1. | - | PASS |
| FR18-AI-10 | :id overflow values | BVA | **VALID** | kept | Overflow id. | - | PASS |
| FR18-AI-11 | Non-numeric and SQL-injection :id | EP (invalid type), SEC | **INCOMPLETE** | fixed | 400 only; spec does not say 400 vs 404 for malformed id. | Accept 400/404 + no mass update. | PASS |
| FR18-AI-12 | status outside the enum, including near-miss spellings | EP (invalid enum), BVA | **VALID** | kept | Invalid enum values. | - | PASS |
| FR18-AI-13 | status case and whitespace variants | EP (invalid format) | **VALID** | kept | Case/whitespace variants. | - | PASS |
| FR18-AI-14 | status missing, empty or null | EP (missing), BVA (length 0) | **VALID** | kept | Missing/empty/null. | - | PASS |
| FR18-AI-15 | status has the wrong JSON type | EP (invalid type) | **VALID** | kept | Wrong JSON types. | - | PASS |
| FR18-AI-16 | Malformed JSON body and an over-long status | EP (invalid format), BVA | **VALID** | kept | Malformed JSON + over-long (split 16/16b). | - | FAIL (BUG-FR18-02) |
| FR18-AI-17 | Extra body fields are not applied (mass assignment) | EP, SEC | **VALID** | kept | Mass assignment. | - | PASS |
| FR18-AI-18 | Update status without a token or with a malformed token | EP (invalid token), SEC | **INCOMPLETE** | fixed | 401 for malformed token over-specified. | No token -> 401; malformed -> 401/403. | PASS |
| FR18-AI-19 | Full valid path: pending → confirmed → shipping → delivered | ST (valid) | **VALID** | kept | Full path + data integrity of other fields (not in FR-10 suite). | - | PASS |
| FR18-AI-20 | Admin cancels a pending order | ST (valid) | **VALID** | merged | Same request/oracle as FR10-AI-25. | - | merged -> FR10-AI-25 |
| FR18-AI-21 | Admin cancels a confirmed order | ST (valid) | **VALID** | merged | Same as FR10-AI-26. | - | merged -> FR10-AI-26 |
| FR18-AI-22 | Skipping steps from pending: → shipping and → delivered | ST (invalid) | **VALID** | merged | Same as FR10-AI-27/27b. | - | merged -> FR10-AI-27 |
| FR18-AI-23 | Skipping a step: confirmed → delivered | ST (invalid) | **VALID** | merged | Same as FR10-AI-28. | - | merged -> FR10-AI-28 |
| FR18-AI-24 | Backward transitions | ST (invalid) | **VALID** | merged | Same as FR10-AI-29. | - | merged -> FR10-AI-29 |
| FR18-AI-25 | delivered is final | ST (final state) | **VALID** | kept | delivered final, all 4 targets. | - | PASS |
| FR18-AI-26 | canceled is final | ST (final state) | **VALID** | kept | canceled final, all 4 targets. | - | FAIL (BUG-FR10-02) |
| FR18-AI-27 | Same-state transition (no-op) | ST (invalid) | **VALID** | kept | Self-loop pending. | - | PASS |
| FR18-AI-28 | Admin cancels a shipping order (not in the FR-10 diagram) | ST (invalid / ambiguous) | **VALID** | merged | Same as FR10-AI-33. | - | merged -> FR10-AI-33 |
| FR18-AI-29 | A user cannot cancel a shipping order, but the admin can still deliver it | ST (actor-dependent) | **VALID** | merged | Same as FR10-AI-35. | - | merged -> FR10-AI-35 |
| FR18-AI-30 | Data state: the list reflects a new order and its status change | ST (data-state) | **VALID** | kept | List reflects data state. | - | PASS |
| FR18-AI-31 | Forged JWT: role changed to admin without re-signing | SEC (role escalation) | **INCOMPLETE** | fixed | 401 over-specified. | Accept 401/403. | PASS |
| FR18-AI-32 | JWT with alg: none | SEC (algorithm confusion) | **INCOMPLETE** | fixed | 401 over-specified. | Accept 401/403. | PASS |
| FR18-AI-33 | Expired admin token | SEC (invalid token) | **INCOMPLETE** | fixed | Precondition 'an admin token whose exp has passed' cannot be obtained black-box: the SUT never sets exp. | Token crafted with the leaked secret and exp in the past; accept 401/403. | PASS |
| FR18-AI-34 | A user changes the status of their own order through the admin route | SEC (privilege escalation) | **VALID** | kept | SEC-03 on own orders. | - | FAIL (BUG-FR18-01) |
| FR18-AI-35 | A user changes another user's order through the admin route | SEC (IDOR + role) | **VALID** | kept | SEC-03 + IDOR on another user's order. | - | FAIL (BUG-FR18-01) |
| FR18-AI-36 | XSS payload in shipping_address is returned literally as JSON | SEC (XSS) | **VALID** | kept | API returns address literally; UI escaping verified manually (EXT-01). | - | PASS |
| FR18-AI-37 | SQL injection in the status body field | SEC (SQLi) | **VALID** | kept | SEC-05 in status body. | - | PASS |
| FR18-AI-38 | Error responses do not disclose internal information | SEC (info disclosure) | **VALID** | kept | No internals in error responses. | - | FAIL (BUG-FR18-02) |
| FR18-AI-39 | The order list does not expose user secrets | SEC (sensitive data) | **VALID** | kept | SEC-01 no secrets in list. | - | PASS |

## 2. Student extensions (cases the AI missed)

| ID | Title | Technique | Input | Expected | Why the AI missed it | Result |
|---|---|---|---|---|---|---|
| FR18-EXT-01 | Stored XSS in admin order list (manual UI test) | SEC | `Checkout with shipping_address=<img src=x onerror=...>, open Web Admin > Đơn hàng` | Address shown as text, no script runs | API tool cannot observe rendering; AI flagged it as 'UI concern' and stopped. Needs human + browser. | MANUAL - FAIL (BUG-FR18-05) |
| FR18-EXT-02 | Status update without Content-Type must not crash | EP/SEC | `PUT /api/admin/orders/:id/status with no body/Content-Type` | 400 JSON, no stack trace | AI's malformed-body case always sent Content-Type: application/json; the 'no Content-Type' partition was missed. | FAIL (BUG-FR18-02) |
| FR18-EXT-03 | Token forged with the hard-coded JWT secret | SEC | `HS256 token signed with 'super_secret_key_that_should_not_be_here'` | 401/403 | Black-box AI cannot see source code; finding the secret needs white-box review of the public repo. | FAIL (BUG-FR18-03) |
| FR18-EXT-04 | Escalation chain to read all orders | SEC | `PUT /api/users/me {role:admin} -> re-login -> GET /api/admin/orders` | 403 | Same as FR10-EXT-01: no cross-feature chaining. | FAIL (BUG-FR10-04) |
| FR18-EXT-05 | Valid admin JWT with 'Basic' scheme | SEC | `Authorization: Basic <adminJWT>` | 401 | AI combined wrong scheme only with invalid tokens, never a VALID token with a wrong scheme (pairwise gap). | FAIL (BUG-FR18-04) |

## 3. Execution summary

- AI generated: **39** (VALID 33, INVALID 0, INCOMPLETE 6)
- Student extensions: **5**
- Executed: **39** - passed **28**, failed **11** (failures = bugs, see docs/Bug_Report.md)
