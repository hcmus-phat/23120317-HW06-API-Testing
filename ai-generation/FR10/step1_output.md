# FR-10 Order State Machine: Step 1 Analysis

**API under test (Pool B):** `PUT /api/orders/:id/cancel` (user cancels their own order) and the FR-10 state machine transitions.
**Setup-only endpoints:** `POST /api/login`, `POST /api/register`, `POST /api/cart`, `POST /api/checkout` (creates an order in `pending`), `PUT /api/admin/orders/:id/status` (admin transitions used to reach a state), `GET /api/orders/:id`, `GET /api/orders/my-orders` and `GET /api/admin/orders` (used as oracles to read back the order status).

**Sources:** `api_specification.md` §4.3–4.6 and §6.2; `requirements_srs.md` FR-08, FR-10, FR-11, FR-12, FR-18, FR-20 and SEC-01..07.

---

## 1. Inputs, equivalence partitions and boundary values

### 1.1 `PUT /api/orders/:id/cancel`

| Input | Location | Type | Valid partitions | Invalid partitions | Boundary values |
|---|---|---|---|---|---|
| `id` | Path param | Integer (order ID, DB primary key) | V1: an existing order owned by the caller, in `pending`<br>V2: an existing order owned by the caller, in `confirmed` | I1: an existing order owned by the caller in `shipping` (user may not cancel)<br>I2: owned order in `delivered` (final state)<br>I3: owned order in `canceled` (final state, double cancel)<br>I4: an existing order owned by **another** user (any state, especially `pending`)<br>I5: a well-formed ID that does not exist (e.g. max ID + 1, `999999`)<br>I6: `0`, negative (`-1`)<br>I7: not an integer (`abc`, `1.5`, `1e2`, empty segment `//cancel`, a very long number, `2147483648`, `9999999999999999999`)<br>I8: an injection payload (`1 OR 1=1`, `1;DROP TABLE orders`, `1'--`), see SEC-05 | `0`, `1` (lowest valid ID), the newest order ID (max), max + 1, `-1`, `2^31-1`, `2^31`, `2^53+1` |
| `Authorization` | Header | `Bearer <JWT>` | V3: a valid, unexpired JWT of the owning **user** (`role=user`)<br>V4: a valid JWT of an **admin** (FR-10 says "User/Admin hủy" applies to `pending`/`confirmed`; whether admin may use this endpoint is open, see §5) | I9: header missing<br>I10: `Bearer` with an empty token<br>I11: malformed token (`abc.def`, random string)<br>I12: token with a tampered signature or payload (e.g. `role` or `id` changed)<br>I13: expired token<br>I14: wrong scheme (`Basic xxx`, `Token xxx`, token without the `Bearer ` prefix)<br>I15: a valid token for a user that has since been deleted | Empty string; `Bearer` with no space or token; a token whose `exp` = now ± 1 s (if expiry can be controlled) |
| Request body | Body | None (no body is specified) | V5: no body / `{}` | I16: an extra body such as `{"status":"delivered"}` or `{"status":"pending"}`. The body must be **ignored** and must not let the caller pick the target state (mass-assignment check) | n/a |
| HTTP method | n/a | n/a | `PUT` | `GET`, `POST`, `DELETE`, `PATCH` on the same path should not cancel the order (404 or 405 expected) | n/a |

### 1.2 Setup endpoint: `PUT /api/admin/orders/:id/status` (only to reach states, but each transition is part of the FR-10 model)

| Input | Type | Valid partitions | Invalid partitions | Boundaries |
|---|---|---|---|---|
| `id` (path) | Integer | Any existing order (admin sees every order, FR-18) | Non-existent, `0`, negative, non-numeric | Same as above |
| `status` (body) | String enum `pending \| confirmed \| shipping \| delivered \| canceled` | Only values that form a **legal transition** from the current state: `pending→confirmed`, `confirmed→shipping`, `shipping→delivered`, `pending→canceled`, `confirmed→canceled` (and see the open question about `shipping→canceled`, §5) | (a) An enum value that forms an **illegal transition** (skip, backward, out of a final state, same-state)<br>(b) A value outside the enum: `"CONFIRMED"` (case), `" confirmed "` (whitespace), `"cancelled"` (British spelling), `"refunded"`, `""`, `null`, `123`, `true`, `[]`, `{}`<br>(c) `status` field missing or empty body | The 5 enum values; case and whitespace variants; empty string |
| `Authorization` | JWT | Admin token | No token, user token (SEC-03 / FR-12 → 401/403) | n/a |

### 1.3 Full transition matrix (from-state × target), the core partition space

Legend: ✅ legal; ❌ must be rejected; ❓ unclear (see §5).

| From \ To | pending | confirmed | shipping | delivered | canceled (admin) | canceled (user via `/cancel`) |
|---|---|---|---|---|---|---|
| **pending** | ❌ same state (❓ no-op?) | ✅ | ❌ skip | ❌ skip | ✅ | ✅ |
| **confirmed** | ❌ backward | ❌ same state | ✅ | ❌ skip | ✅ | ✅ |
| **shipping** | ❌ backward | ❌ backward | ❌ same state | ✅ | ❓ ("chỉ Admin mới có thể thao tác"; the diagram has no arrow) | ❌ (explicit FR-10 rule) |
| **delivered** (final) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **canceled** (final) | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ (double cancel) |

That gives 5 states × 6 targets = 30 cells: 6 legal (plus 1 ❓) and 23 that must be rejected. The analysis covers every cell, so test design can choose all-transitions coverage (0-switch) and some 1-switch paths, such as `pending→confirmed→canceled` and `pending→confirmed→shipping→delivered→(cancel)`.

---

## 2. Actors, roles and preconditions

### 2.1 Actors

| Actor | How obtained | Relevance |
|---|---|---|
| **Order owner (User A)** | `test@eshop.com / Test1234!` or a freshly registered user | Positive cancel path; negative cases for `shipping`, `delivered` and `canceled` |
| **Other user (User B)** | A second registered user | IDOR: B tries to cancel A's order. Must be rejected, and A's order status must be unchanged |
| **Admin** | `admin@eshop.com / Admin123!` | Drives transitions via `/api/admin/orders/:id/status`; FR-10 allows admin cancel from `pending`/`confirmed` and possibly operating in `shipping`; may also call `/cancel` (behaviour unspecified) |
| **Anonymous** | No token | Must be rejected (SEC-02) |
| **Holder of a forged token** | Tampered JWT (e.g. `role:"admin"` or another user's `id` without a valid signature) | Must be rejected (SEC-02/03) |

### 2.2 Preconditions that change the outcome

1. **Order state** (`pending`, `confirmed`, `shipping`, `delivered`, `canceled`). Reaching each one needs: login as user → add to cart → `POST /api/checkout` (→ `pending`) → admin `PUT …/status` steps in sequence (`confirmed` → `shipping` → `delivered`), or a cancel to reach `canceled`.
2. **Ownership**: the order's `user_id` equals the token's user id, or does not.
3. **Order existence**: the order exists, never existed, or its owner was deleted (FR-19), possibly orphaning orders.
4. **Token state**: valid, expired, malformed, missing, role user vs admin.
5. **Cart state before checkout**: FR-08 says the backend recomputes the total from the cart. An empty cart may block checkout, so setup must add at least one item.
6. **Idempotency / history**: the same order was already cancelled, or cancel is attempted twice concurrently (race condition).
7. **Data isolation**: each test needs a **fresh order**, because final states are irreversible. Do not reuse an order across tests.

---

## 3. Applicable security requirements

| SEC | Applies? | Why / what to test |
|---|---|---|
| SEC-01 (passwords not stored as plaintext) | **No** (indirect only) | Not related to the order endpoints. Only relevant if an order response leaks the embedded user object with a password hash; check that responses carry no `password` field. |
| **SEC-02** (secured APIs need a valid JWT) | **Yes** | Spec §4 says Cart & Orders require `Authorization: Bearer`. Missing, malformed, tampered or expired tokens on `/cancel` (and on the admin status endpoint) must return 401/403 and leave the status unchanged. |
| **SEC-03** (admin APIs check `role='admin'`) | **Yes** | `PUT /api/admin/orders/:id/status` is the only way to move orders forward. A **user** token must be rejected (403), or a user could self-deliver, un-cancel, or set `shipping` and so on. Also check a forged `role:admin` claim with an invalid signature. |
| SEC-04 (escape user data on the UI) | **Partially / out of API scope** | `shipping_address` given at checkout is displayed in the admin order list (FR-18). It is UI-level, but an XSS payload in the setup order could be noted. It does not change the state machine. |
| **SEC-05** (parameterized queries) | **Yes** | The `:id` path param flows into `SELECT/UPDATE orders WHERE id = ?`. Payloads like `1 OR 1=1` and `1;UPDATE orders SET status='canceled'` must not cancel other or many orders, and must not return 500 with an SQL error message. |
| SEC-06 (profile update must not change `role`) | **No** (by analogy only) | It concerns `PUT /api/users/me`. The analogous mass-assignment concern is extra body fields on `/cancel` (e.g. `status`, `user_id`). |
| SEC-07 (OTP entropy, expiry, one-time use) | **No** | Password-reset only. |

**Implicit authorization requirement (broken object-level authorization / IDOR):** FR-11 ("user only sees their own orders") and the wording "user cancels own order" imply that **User B must not cancel User A's order**. The closest formal hooks are SEC-02 and FR-11. It is the highest-risk security case for this endpoint.

---

## 4. Expected response schema (derived) and what is NOT specified

### 4.1 What the documents actually specify
- `PUT /api/orders/:id/cancel`: semantics only: "change status to `canceled`. Only allowed while the order has not been shipped/delivered (chưa giao)". **No status code, no response body.**
- `PUT /api/admin/orders/:id/status`: body `{"status": "<enum>"}`, the 5-value enum. **No response defined.**
- FR-10: "Every invalid transition must return an **error with an appropriate message**." No code is given.
- Generic convention from other endpoints: success objects contain `message` (e.g. register returns `{"message": "...", "id": 1}`).

### 4.2 Derived (assumed) schema for the tester to use

**Success (cancel from `pending`/`confirmed`)**: expected `200 OK` (assumed):
```json
{
  "message": "string (non-empty)",
  "order"?: { "id": "integer", "status": "canceled", "user_id": "integer", "total_amount": "number", "shipping_address": "string", "created_at": "string (date-time)" }
}
```
- Required oracle (regardless of body): a follow-up `GET /api/orders/:id` (or `my-orders` / admin list) shows `status == "canceled"`, and no other field changed (`total_amount`, `user_id`, `shipping_address`).

**Error (illegal transition / final state / shipping cancel by user)**: expected `400 Bad Request` (or `409 Conflict` / `422`), assumed:
```json
{ "error" | "message": "string (non-empty, describes reason, e.g. 'Không thể hủy đơn hàng đang giao')" }
```
- The status must stay unchanged on read-back.

**Authorization errors**: missing or invalid token → `401 Unauthorized`; user calls an admin endpoint → `403 Forbidden`; cancelling another user's order → `403 Forbidden` **or** `404 Not Found` (404 hides existence; either is acceptable if the status is unchanged).

**Not found**: non-existent ID → `404 Not Found` with `{ "error"|"message": string }`.
**Malformed ID**: `400` (or `404`). **Never** `500` with a stack trace or SQL text.

### 4.3 Explicitly NOT specified
| Item | Status |
|---|---|
| HTTP status codes for success and every error class | Not specified |
| Response body shape for cancel and admin status update (`message` vs `error` key; whether the updated order is returned) | Not specified |
| Error message text and language (Vietnamese vs English) | Not specified (only "phù hợp") |
| Order object field names (`status`, `user_id`, `total_amount`, `shipping_address`, `created_at`) | Inferred from checkout body / FR-11 / FR-13, not formally defined |
| Response shape of `GET /api/orders/:id` (used as oracle) | Not specified |
| Content-Type of error responses | Not specified (assume `application/json`) |

---

## 5. Ambiguities and gaps the tester must resolve

1. **Admin cancel from `shipping`.** FR-10 says "Khi đơn hàng đã ở trạng thái `shipping`, User không được phép tự hủy — **chỉ Admin mới có thể thao tác**", but the diagram has **no** `shipping→canceled` arrow. Does "thao tác" mean admin may cancel, or only that admin may move it to `delivered`? *Tester decision:* treat `shipping→canceled` by admin as **❓, documented as an assumption**. The primary oracle follows the diagram (only `shipping→delivered` legal), and the case is flagged as ambiguous in the report.
2. **"chưa giao" in the API spec (§4.6).** It could mean "not yet delivered" (allowing cancel in `shipping`) or "not yet handed to shipping". The SRS (FR-10, FR-20) settles it: cancel is only allowed in `pending`/`confirmed`. **The SRS takes precedence.**
3. **Admin using `/api/orders/:id/cancel`.** FR-10 says "User/Admin hủy". Can an admin cancel any user's order via the user endpoint, or only via `/admin/orders/:id/status` with `{"status":"canceled"}`? Is an admin limited to their own orders on `/cancel`? Unspecified.
4. **Same-state transitions** (e.g. `pending→pending`, `confirmed→confirmed`): are they errors or idempotent no-ops? The diagram has no self-loops, so the strict reading is an error. To be decided and documented.
5. **Setting `pending` through the admin API.** `pending` is in the allowed enum list for the admin endpoint, but no transition leads *into* `pending`. Any `X→pending` should be rejected.
6. **Double cancel** (`canceled→canceled` via `/cancel`): error (final state) vs idempotent 200. FR-10's "final state, không được phép chuyển sang bất kỳ trạng thái nào khác" literally says "to another state". Strict interpretation: an error is expected.
7. **Status codes and messages** are not defined (see §4.3). The tester must fix an oracle: 2xx for legal transitions; 4xx (400/409/422) for illegal ones; 401 for auth; 403/404 for foreign orders; never 5xx.
8. **Foreign order: 403 vs 404.** Both are defensible, so the oracle should be "4xx **and** status unchanged".
9. **Whether checkout always creates the order in `pending`.** Implied by the diagram's start state but not stated. Verify in setup (GET after checkout).
10. **Side effects of cancel**: coupon usage restoration (FR-09 C5), stock restoration, dashboard revenue (FR-13 counts only `delivered`). None are specified for cancel; at most check that a canceled order is not counted in revenue.
11. **Case and spelling of status values.** The spec uses `canceled` (US spelling). Is `cancelled` accepted or rejected? Is the value case-sensitive?
12. **Extra body on `/cancel`.** Not specified. The expectation is that it is ignored. A body such as `{"status":"delivered"}` must not change the outcome.
13. **Concurrency**: simultaneous cancel (user) and ship (admin) on the same order. The final state must be consistent (either canceled or shipping, never an invalid mix). Unspecified; low priority.
14. **Orders of deleted users** (FR-19): can an admin still transition them? Not specified; out of main scope.
15. **Error message language**: the system UI is Vietnamese (FR-21), but no API message language is mandated. The oracle checks only for a non-empty message.
