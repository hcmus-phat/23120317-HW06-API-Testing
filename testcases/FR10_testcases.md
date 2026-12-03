# FR-10 Order state machine - PUT /api/orders/:id/cancel + transitions (Pool B)

Student: Nguyễn Đức Phát - 23120317. Oracle = SRS/API spec (not observed behaviour).
Verdicts: **VALID** (correct as generated), **INVALID** (wrong oracle / out of scope / destructive), **INCOMPLETE** (right idea, needed correction).
Action: kept / fixed / dropped / merged (same request and oracle executed under another ID).

## 1. AI-generated cases - audit

| ID | Title (AI) | Technique | Verdict | Action | Reasoning | Correction | Result |
|---|---|---|---|---|---|---|---|
| FR10-AI-01 | Owner cancels own pending order | EP / ST | **VALID** | kept | Valid edge pending -> canceled (user). | - | PASS |
| FR10-AI-02 | Owner cancels own confirmed order | EP / ST | **VALID** | kept | Valid edge confirmed -> canceled (user). | - | PASS |
| FR10-AI-03 | Owner cannot cancel a shipping order | EP / ST | **VALID** | kept | FR-10: user must not cancel when shipping. | - | FAIL (BUG-FR10-01) |
| FR10-AI-04 | Owner cannot cancel a delivered order (final state) | EP / ST | **VALID** | kept | Final state delivered. | - | PASS |
| FR10-AI-05 | Double cancel of an already canceled order | EP / ST | **VALID** | kept | Final state canceled. | - | PASS |
| FR10-AI-06 | IDOR: User B cancels User A's pending order | SEC / EP | **INCOMPLETE** | fixed | Oracle fixed to 403 only; spec does not define the code and 404 is a valid privacy-preserving answer (OWASP API1). | Accept 403 or 404 + status unchanged. | PASS |
| FR10-AI-07 | IDOR: User B cancels User A's confirmed orders (enumerating 3 IDs) | SEC | **INVALID** | dropped | Same partition as AI-06 repeated on 3 ids (redundant, ISTQB EP: one value per partition). | - | NOT RUN |
| FR10-AI-08 | Cancel without an Authorization header | SEC / EP | **VALID** | kept | SEC-02 missing token -> 401. | - | PASS |
| FR10-AI-09 | Cancel with a malformed or tampered token | SEC / EP | **INCOMPLETE** | fixed | Over-specified 401; spec only says 'valid JWT required'. | Accept 401/403. | PASS |
| FR10-AI-10 | Empty Bearer token / missing Bearer  prefix | SEC / BVA | **INCOMPLETE** | fixed | Same as AI-09; split variants kept: no 'Bearer ' prefix. | Accept 401/403. | PASS |
| FR10-AI-11 | Forged JWT with role:"admin" (bad signature / alg:none) on the admin endpoint | SEC | **INCOMPLETE** | fixed | Over-specified 401. | Accept 401/403. | PASS |
| FR10-AI-12 | Forged JWT impersonating User A (id claim changed in TOKEN_B) | SEC | **INCOMPLETE** | fixed | Over-specified 401; token built in pre-request script. | Accept 401/403. | PASS |
| FR10-AI-13 | Token of a deleted user | SEC | **VALID** | kept | Deleted user's token must stop working (SEC-02 + FR-19). | - | FAIL (BUG-FR10-03) |
| FR10-AI-14 | Non-existent order ID = max + 1 | BVA / EP | **VALID** | kept | BVA max+1 (used orderId+1000 to stay non-existent). | - | PASS |
| FR10-AI-15 | Lower boundary IDs 0 and -1 | BVA | **VALID** | kept | BVA 0 (-1 same partition, omitted). | - | PASS |
| FR10-AI-16 | Non-numeric and overflow IDs | EP / BVA | **VALID** | kept | Non-numeric id; 1.5 and overflow merged (same partition). | - | PASS |
| FR10-AI-17 | SQL injection in the :id of the cancel endpoint | SEC | **VALID** | kept | SEC-05 on :id. | - | PASS |
| FR10-AI-18 | Extra body fields on cancel are ignored (mass assignment) | EP / SEC | **VALID** | kept | Mass assignment on cancel. | - | PASS |
| FR10-AI-19 | Admin status endpoint rejects values outside the enum | EP / BVA | **VALID** | merged | Admin status enum validation belongs to FR-18 input validation; executed there as FR18-AI-12..15. | - | merged -> FR18-AI-12 |
| FR10-AI-20 | User token on the admin status endpoint (role escalation) | SEC | **VALID** | kept | SEC-03: user drives own order through admin route. | - | FAIL (BUG-FR18-01) |
| FR10-AI-21 | No token on the admin status endpoint | SEC | **VALID** | kept | SEC-02 no token on admin route. | - | PASS |
| FR10-AI-22 | Schema of a successful cancel response | SCHEMA | **VALID** | kept | Schema of success response. | - | PASS |
| FR10-AI-23 | Schema of an error response for an illegal transition | SCHEMA | **VALID** | kept | Schema of error response. | - | PASS |
| FR10-AI-24 | Full forward lifecycle pending→confirmed→shipping→delivered | ST | **VALID** | kept | Forward lifecycle (prepareOrder runs the first 2 edges with 200 checks). | - | PASS |
| FR10-AI-25 | Admin cancels a pending order | ST | **VALID** | kept | Valid edge pending -> canceled (admin). | - | PASS |
| FR10-AI-26 | Admin cancels a confirmed order | ST | **VALID** | kept | Valid edge confirmed -> canceled (admin). | - | PASS |
| FR10-AI-27 | Illegal skips from pending (to shipping, to delivered) | ST | **VALID** | kept | Invalid skips; split into 27 and 27b (one request per case). | - | PASS |
| FR10-AI-28 | Illegal skip confirmed→delivered | ST | **VALID** | kept | Invalid skip confirmed -> delivered. | - | PASS |
| FR10-AI-29 | Illegal backward transitions | ST | **VALID** | kept | Backward; reduced to shipping -> confirmed (confirmed -> pending covered in FR18-AI-25 style checks). | - | PASS |
| FR10-AI-30 | Final state delivered: no transition out | ST | **VALID** | kept | Final delivered (4 targets executed in FR18-AI-25). | - | PASS |
| FR10-AI-31 | Final state canceled: no resurrection | ST | **VALID** | kept | Final canceled; split 31 (->delivered) and 31b (->confirmed). | - | FAIL (BUG-FR10-02) |
| FR10-AI-32 | Same-state transitions are rejected | ST | **VALID** | kept | Self-loop rejected (strict reading of diagram). | - | PASS |
| FR10-AI-33 | Admin cancel from shipping (edge missing from the diagram) | ST | **VALID** | kept | Ambiguous edge: diagram chosen as oracle; ambiguity documented in report §Spec ambiguities. | - | PASS |
| FR10-AI-34 | Path: confirm, then user cancel, then admin tries to ship | ST | **VALID** | kept | 1-switch path. | - | PASS |
| FR10-AI-35 | Path: ship, then user cancel is refused, then delivery still works | ST | **VALID** | kept | 1-switch path with actor change. | - | FAIL (BUG-FR10-01) |
| FR10-AI-36 | SQL injection in the admin status body | SEC | **VALID** | kept | SEC-05 in status body. | - | PASS |
| FR10-AI-37 | SQL injection in :id of the admin status endpoint | SEC | **VALID** | kept | SEC-05 in admin :id. | - | PASS |
| FR10-AI-38 | XSS payload in shipping_address is handled safely across transitions | SEC | **INCOMPLETE** | fixed | Expected result contains a UI check ('no alert in admin list') that cannot be executed by an API tool. | API part kept; UI part executed manually as FR18-EXT-01. | PASS |
| FR10-AI-39 | No information disclosure in error responses | SEC | **VALID** | kept | Info disclosure on illegal transitions. | - | PASS |
| FR10-AI-40 | Race: user cancel vs admin ship on the same confirmed order | SEC / ST | **INVALID** | dropped | True parallelism is not available in a sequential Newman run (result would be non-deterministic); concurrency is not specified in the SRS. | - | NOT RUN |

## 2. Student extensions (cases the AI missed)

| ID | Title | Technique | Input | Expected | Why the AI missed it | Result |
|---|---|---|---|---|---|---|
| FR10-EXT-01 | Role escalation chain then self-confirm own order | SEC/ST | `register -> PUT /api/users/me {role:admin} -> re-login -> PUT /api/admin/orders/:id/status` | 403, order stays pending | AI marked SEC-06 'not applicable' to this API because the profile endpoint is elsewhere; it does not chain endpoints across features. | FAIL (BUG-FR10-04) |
| FR10-EXT-02 | 2-switch path shipping -(user cancel)-> canceled -(admin)-> delivered | ST | `cancel on shipping order, then admin delivered` | (400, 200) never (200, 200) | AI generated 0- and 1-switch coverage only; 2-switch paths that combine two defects need state-transition depth the prompt did not request. | FAIL (BUG-FR10-01, BUG-FR10-02) |
| FR10-EXT-03 | Non-canonical id alias '0<id>' | EP/BVA | `PUT /api/orders/0{{id}}/cancel` | 400/404, order unchanged | AI chose 1.5 / abc / overflow; leading-zero alias is a partition only visible if you know SQLite type affinity (model/knowledge limitation). | FAIL (BUG-FR10-06) |
| FR10-EXT-04 | Initial state cannot be injected at checkout | ST/SEC | `POST /api/checkout {status:'delivered'}` | Order created as pending | AI focused on transitions and never tested the entry state of the machine. | PASS () |
| FR10-EXT-05 | Session token must expire | SEC | `POST /api/login, decode JWT` | payload has exp | Spec never mentions expiry, so the AI listed it as 'not specified' and did not test it (it treats gaps as out of scope). | FAIL (BUG-FR10-05) |

## 3. Execution summary

- AI generated: **40** (VALID 32, INVALID 2, INCOMPLETE 6)
- Student extensions: **5**
- Executed: **44** - passed **35**, failed **9** (failures = bugs, see docs/Bug_Report.md)
