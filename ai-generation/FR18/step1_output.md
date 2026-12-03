# FR-18 Order Management (Admin): Step 1, Analysis

**API under test (Pool C):**
- `GET /api/admin/orders`: list all orders in the system (all users).
- `PUT /api/admin/orders/:id/status`: change an order's status. Body: `{"status": "<value>"}`.

**Sources:** api_specification.md §6 and §6.2; requirements_srs.md FR-10, FR-12, FR-18, SEC-01..SEC-07.

---

## 1. Inputs, Equivalence Partitions and Boundary Values

### 1.1 `GET /api/admin/orders`

| Input | Location | Type | Valid partitions | Invalid partitions | Boundary values / special values |
|---|---|---|---|---|---|
| `Authorization` | Header | String, `Bearer <JWT>` | V1: `Bearer <valid, unexpired JWT with role='admin'>` | I1: header missing<br>I2: empty value `""`<br>I3: wrong scheme (`Token xxx`, `bearer` lowercase, no `Bearer ` prefix, `Bearer` with no token)<br>I4: malformed JWT (random string, missing segment, invalid base64)<br>I5: JWT with an invalid signature (payload tampered, e.g. `role` changed from `user` to `admin`)<br>I6: expired JWT<br>I7: valid JWT with `role='user'` (non-admin)<br>I8: JWT with `alg: none`<br>I9: valid JWT of an admin user that was later deleted (if detectable) | `Bearer ` + exactly 3 dot-separated segments; token expiry `exp = now ± 1s`; extra spaces (`Bearer  <token>`) |
| Query params | Query | none specified | V2: no query parameters | I10: unexpected parameters (`?user_id=2`, `?status=pending`, `?id=1 OR 1=1`). These should be ignored or rejected and must not filter, break or inject | N/A (not specified, see §5) |
| Body | n/a | none | No body | A body sent with GET should be ignored | N/A |

### 1.2 `PUT /api/admin/orders/:id/status`

| Input | Location | Type | Valid partitions | Invalid partitions | Boundary values / special values |
|---|---|---|---|---|---|
| `Authorization` | Header | String, `Bearer <JWT>` | Same as V1 | Same as I1–I9 | Same as above |
| `Content-Type` | Header | String | `application/json` | Missing; `text/plain`; `application/x-www-form-urlencoded` | N/A |
| `:id` | Path | Positive integer (order ID) | V3: ID of an existing order (any owner) | I11: non-existent integer ID (e.g. `999999`)<br>I12: `0`<br>I13: negative (`-1`)<br>I14: non-numeric (`abc`)<br>I15: decimal (`1.5`)<br>I16: SQL-injection payload (`1 OR 1=1`, `1;DROP TABLE orders`)<br>I17: very large (`2147483648`, `9999999999999999999`)<br>I18: empty segment (`/api/admin/orders//status`)<br>I19: leading zeros / whitespace (`01`, `%201`) | `1` (smallest valid), `0`, `-1`, max existing ID, max existing ID + 1, `2^31-1`, `2^31`, `2^53+1` |
| `status` | Body (JSON) | String enum: `pending`, `confirmed`, `shipping`, `delivered`, `canceled` | V4: a value in the enum that is a **valid transition** from the current state (see 1.3) | I20: a value in the enum but an **invalid transition** (see 1.3)<br>I21: value outside the enum (`completed`, `cancelled` with British spelling, `refunded`)<br>I22: case variants (`Confirmed`, `CONFIRMED`)<br>I23: leading/trailing whitespace (`" confirmed "`)<br>I24: empty string `""`<br>I25: `null`<br>I26: wrong type (number `1`, boolean `true`, array `["confirmed"]`, object `{}`)<br>I27: field missing (`{}`)<br>I28: injection payload (`confirmed' OR '1'='1`, `<script>alert(1)</script>`)<br>I29: very long string (e.g. 10 000 chars) | Shortest enum values: `shipping`, `pending` (7–8 chars); first and last enum values; one-character mutation of an enum value (`confirme`, `confirmedd`) |
| Extra body fields | Body | any | Only `status` | I30: extra fields that try to change other columns (`total_amount`, `user_id`, `shipping_address`, `id`). These must be ignored | N/A |
| Body format | Body | JSON | Well-formed JSON object | I31: malformed JSON (`{status: confirmed`), empty body, JSON array at the root | N/A |

### 1.3 State-transition partitions for `status` (FR-10)

Valid transitions (V4):

| From | To | Valid? |
|---|---|---|
| pending | confirmed | Yes |
| pending | canceled | Yes |
| confirmed | shipping | Yes |
| confirmed | canceled | Yes |
| shipping | delivered | Yes |

Invalid transitions (I20). Every other pair of states is invalid:

| From | Invalid targets |
|---|---|
| pending | shipping (skips a step), delivered (skips steps), pending (no-op, see §5) |
| confirmed | pending (backwards), delivered (skips a step), confirmed (no-op) |
| shipping | pending, confirmed (backwards), canceled (**ambiguous**, see §5), shipping (no-op) |
| delivered (final) | pending, confirmed, shipping, canceled, delivered |
| canceled (final) | pending, confirmed, shipping, delivered, canceled |

Total: 5 states × 5 targets = 25 pairs, of which 5 are clearly valid, 1 is ambiguous (shipping→canceled) and 19 are invalid.

---

## 2. Roles / Actors and Preconditions

### 2.1 Actors

| Actor | How to obtain | Expected access |
|---|---|---|
| Anonymous (no token) | Send no `Authorization` header | Denied (401) |
| Authenticated normal user (`role='user'`) | `POST /api/login` as `test@eshop.com` / `Test1234!` | Denied (403) to both endpoints, including for the user's **own** order |
| Admin (`role='admin'`) | `POST /api/login` as `admin@eshop.com` / `Admin123!` | Allowed |
| Attacker with a forged or tampered token | Change the JWT payload (`role:'admin'`) without re-signing, or use `alg:none` | Denied (401) |
| Holder of an expired token | Old token | Denied (401) |

### 2.2 Preconditions and data state

| # | Precondition | Why it matters |
|---|---|---|
| P1 | Admin and test user accounts exist and can log in | Needed to obtain tokens |
| P2 | Orders exist from **at least two different users** (e.g. test user plus a newly registered user, created via `POST /api/cart` + `POST /api/checkout`) | Checks that "all users' orders" are listed, not only the admin's own |
| P3 | Order list state: empty DB / 1 order / many orders | Boundary for the list (empty array vs. populated) |
| P4 | One order in **each** state: pending, confirmed, shipping, delivered, canceled | Needed for the state-transition tests. Orders are created as `pending` at checkout, then driven forward with the API under test (or canceled with `PUT /api/orders/:id/cancel`) |
| P5 | An order whose `shipping_address` contains HTML/JS (`<script>alert(1)</script>`, `<img src=x onerror=alert(1)>`), quotes, SQL meta-characters and Unicode/Vietnamese text | Checks safe, unaltered storage and return (FR-18, SEC-04) |
| P6 | A non-existent order ID (e.g. max ID + 1000) | 404 tests |
| P7 | Token state: valid / expired / tampered / user-role | Access-control tests |
| P8 | Each test is isolated: a fresh order per transition test, because transitions are destructive and final states cannot be reversed | Repeatability |
| P9 | Optionally, an order owned by the admin itself | The admin can manage any order, including its own |

---

## 3. Applicable Security Requirements

| SEC | Applies? | Reason / what to verify |
|---|---|---|
| SEC-01 (passwords not plaintext) | **Indirect** | If the order list embeds user data (a join with users), the response must **not** expose `password` or password hashes. Related to FR-19, which says no password exposure |
| SEC-02 (valid JWT required) | **Yes** | Both endpoints need a valid token. Test missing, malformed, expired and invalid-signature tokens |
| SEC-03 (check `role='admin'`, not just the token) | **Yes, core** | A valid `role='user'` token must get 403 on GET and PUT. Also, a tampered `role` claim must be rejected by signature verification. FR-12 restates this |
| SEC-04 (escape user input for display) | **Yes** | FR-18 explicitly says `shipping_address` must be displayed safely. At API level: the payload must be stored and returned as literal data (not executed and not partially stripped), the response must be `Content-Type: application/json` (not `text/html`), and the admin UI must render it as text (UI check, outside pure API scope) |
| SEC-05 (parameterized queries) | **Yes** | `:id` and `status` reach SQL. Injection payloads in `:id` (`1 OR 1=1`) must not update several or all orders. `status` payloads must not cause SQL errors, 500s or DB error leaks. Unknown query params on GET must not alter the query |
| SEC-06 (profile update must not change `role`) | **Analogous only** | Not directly about this endpoint, but the same mass-assignment principle applies: extra body fields on PUT status (`user_id`, `total_amount`, `shipping_address`) must not modify those columns |
| SEC-07 (OTP entropy) | **No** | Not related to order management |

Related functional requirements: **FR-12** (all `/api/admin/*` need a valid JWT and admin role), **FR-10** (state machine, final states, "invalid transitions return an error with an appropriate message"), **FR-18** (list all users' orders, transitions per FR-10, safe `shipping_address`), FR-13 (revenue counts only `delivered` orders, which is a side effect of status changes).

---

## 4. Expected Response Schema

The spec gives **no response bodies or status codes** for these endpoints. The following is derived from the data model implied by the other endpoints (checkout body, FR-11 fields, FR-13 fields).

### 4.1 `GET /api/admin/orders`: success (expected 200)

`Content-Type: application/json`. Body: a JSON **array** of order objects (it might instead be wrapped, e.g. `{orders: [...]}`. **Not specified**).

| Field | Type | Source / basis | Specified? |
|---|---|---|---|
| `id` | integer | Order ID, used in `:id`; FR-11 "Mã đơn" | Implied |
| `user_id` | integer | Owner. Needed to show "all users' orders" | Implied (not named) |
| `total_amount` | number (VND, > 0) | Checkout body; FR-13 | Implied |
| `status` | string enum {pending, confirmed, shipping, delivered, canceled} | §6.2, FR-10 | Yes (values) |
| `shipping_address` | string (returned exactly as stored, not HTML-encoded or stripped) | Checkout body; FR-18 | Implied |
| `created_at` (or similar) | string date/datetime | FR-11 "Ngày đặt" | **Name and format not specified** |
| User info (`user_name`, `email`, ...) | string | Useful for admin; may be joined | **Not specified**. If present, must **not** contain `password` or the hash |
| Order items | array | Not mentioned | **Not specified** |

Constraints to verify:
- Contains orders from **every** user (count equals the total number of orders; FR-13 "total orders" should match).
- Each `status` value is in the enum.
- Empty system returns `[]` with 200 (assumed).
- Sort order: **not specified**.
- No sensitive fields (`password`, reset tokens).

### 4.2 `PUT /api/admin/orders/:id/status`

| Case | Expected code (assumed, REST convention) | Expected body | Specified? |
|---|---|---|---|
| Valid transition | 200 | Success message and/or the updated order with the new `status` | **Not specified** |
| Invalid transition (FR-10) | 400 (or 409/422) | `{ "error"/"message": "<appropriate message>" }`; state unchanged | Error is required, **code and format not specified** |
| Status not in enum / missing / wrong type | 400 | Error message; state unchanged | **Not specified** |
| Order not found | 404 | Error message | **Not specified** |
| Invalid `:id` format | 400 (or 404) | Error message | **Not specified** |
| No or invalid token | 401 | Error message | **Not specified** (convention) |
| Non-admin token | 403 | Error message | **Not specified** (convention) |
| Server error | Must not occur for any client input; no stack trace or SQL error leakage | n/a | n/a |

Side effects to verify after PUT, by calling `GET /api/admin/orders` (and `GET /api/orders/:id` as the owner):
- Only the targeted order's `status` changes. `total_amount`, `shipping_address`, `user_id` and other orders stay unchanged.
- After a rejected request, the status is unchanged.

---

## 5. Ambiguities and Gaps the Tester Must Resolve

1. **HTTP status codes** are not specified for any outcome (success, invalid transition, invalid enum, not found, 401 vs 403). Decision: use REST conventions (200/400/404/401/403) and accept 409/422 for invalid transitions if documented as an assumption.
2. **Response body format** of both endpoints is not specified: is it an array or wrapped, which field names, is the updated order returned, is the error key `error` or `message`.
3. **`shipping` → `canceled` by Admin**: FR-10's diagram only shows cancel from `pending` and `confirmed`, but the text says "when the order is `shipping`, the User may not cancel; **only Admin can act**". It is unclear whether Admin may cancel a `shipping` order. FR-20 says cancel only from pending/confirmed (for users). The tester must decide and document the expected result (recommended: test it and report it as a spec ambiguity).
4. **Same-state transitions** (e.g. `pending` → `pending`): no-op success or error? Not specified. Strictly by the diagram, it is not a valid transition, so expect an error.
5. **Skipping steps** (e.g. `pending` → `delivered`) is not explicitly forbidden in text, but it is not in the diagram. Treat it as invalid ("every invalid transition must return an error").
6. **Case and whitespace sensitivity of `status`** (`Confirmed`, `" confirmed "`): not specified. Assume an exact match.
7. **Spelling**: the spec uses `canceled` (American). Whether `cancelled` is accepted is not specified. Treat it as invalid.
8. **Invalid `:id` format**: 400 or 404 is not specified.
9. **Pagination, filtering and sorting** for `GET /api/admin/orders` are not specified. Behaviour with unknown query params is undefined.
10. **Does the list include user info** (name/email)? Unspecified. If yes, password exposure must be checked.
11. **Safe display of `shipping_address`** is a UI requirement. At API level it is unclear whether the backend should sanitize/encode on input, or store raw and rely on output escaping. Recommended: the API returns data **unchanged** as JSON (`application/json`) and the UI escapes it. If the API returns HTML-encoded text, document it as a deviation or an acceptable design.
12. **Token expiry duration** is not specified, so expired-token tests need a crafted or old token.
13. **Admin deleted after issuing the token**, or role downgraded: should the old token still work? Not specified.
14. **Side effects of status changes**: e.g. does `canceled` restore stock or coupon usage, does `delivered` affect FR-13 revenue? Only the revenue rule is specified (FR-13).
15. **Concurrency** (two admins changing the same order at the same time) is not specified.
16. **Audit trail / `updated_at`** is not specified.
17. **Extra body fields** on PUT: ignored or rejected? Not specified. They must not be applied (mass-assignment).
18. **Method/route mismatch** (e.g. `PATCH`, `POST` on the status route, `GET /api/admin/orders/:id`) is not specified. Expect 404/405.
19. **Default seed data**: the SRS does not say whether orders exist initially, so the tester must create orders via checkout as a precondition.
