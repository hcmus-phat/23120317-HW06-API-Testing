# FR-05 — Product listing and search: Step 1 analysis

**API under test:** Pool A, FR-05. `GET /api/products` with an optional `search` query string.
**Sources:** `api_specification.md` §3.1, `requirements_srs.md` FR-05, FR-12, FR-15 and SEC-01..SEC-07.
**Nature:** public, read-only endpoint. No token is required, and the endpoint must not change any data.

---

## 1. Inputs, equivalence partitions and boundary values

### 1.1 Path parameters
None. `GET /api/products` has no path parameter. `GET /api/products/:id` belongs to FR-06 and is out of scope.

### 1.2 Query parameters

#### `search` (string, optional). Spec: "`?search=keyword` để tìm kiếm sản phẩm theo tên" (search products by name)

| # | Partition | Example | Valid / Invalid | Expected behaviour (derived) |
|---|-----------|---------|-----------------|------------------------------|
| P1 | Parameter absent | `/api/products` | Valid | Returns **all** products (FR-05: "danh sách tất cả sản phẩm", the list of all products) |
| P2 | Parameter present but empty | `?search=` | Valid (edge) | Not specified. The reasonable expectation is the same result as P1 (all products) |
| P3 | Whitespace only | `?search=%20%20` | Edge | Not specified. Either all products (trimmed) or only names that contain spaces |
| P4 | Exact full product name | `?search=<existing full name>` | Valid | Result contains that product |
| P5 | Substring / partial match (prefix, middle, suffix) | `?search=pho` (for "iPhone") | Valid | Result contains every product whose name contains the keyword. Partial matching is assumed ("tìm theo tên", search by name) |
| P6 | Different letter case | `?search=IPHONE` vs `iphone` | Valid | Case-insensitive matching is expected (usability). **Not specified** |
| P7 | Keyword with no match | `?search=zzzxqqq_nomatch` | Valid | `200` with an **empty array** `[]`. The empty state is shown by the UI, so the API must not return 404 or 500 |
| P8 | Keyword that matches only description/category, not the name | `?search=<word only in description>` | Valid | Must **not** match, because search is by **name** only |
| P9 | Vietnamese / Unicode / diacritics | `?search=Điện thoại`, `?search=dien thoai` | Valid | Matches names with the same diacritics. Diacritic-insensitive matching is **not specified** |
| P10 | SQL meta-characters / SQL injection | `?search=' OR '1'='1`, `?search=%' --`, `?search='; DROP TABLE products;--`, `?search=' UNION SELECT ...` | Invalid / malicious | Treated as a literal string: `200` and usually `[]`. No SQL error, no 500, no extra rows or columns, no data change (SEC-05) |
| P11 | LIKE wildcards | `?search=%`, `?search=_` | Edge | Ideally literal (only names containing `%` or `_`). If wildcards are not escaped, `%` returns all products. **Not specified** |
| P12 | HTML/script payload | `?search=<script>alert(1)</script>`, `?search=<img src=x onerror=alert(1)>` | Malicious | `200` with `[]`. The API must not reflect the payload in an executable way, and the response must be JSON with `Content-Type: application/json` (SEC-04, FR-05 "hiển thị an toàn", display safely) |
| P13 | Very long string | 255, 256, 1 000, 10 000 chars; around 8 KB (URL length limit) | Boundary | `200` and `[]` (or matches). Never 500. Above the server URL limit, `414`/`431` is acceptable |
| P14 | Single character | `?search=a` | Boundary (min non-empty length = 1) | All products whose name contains "a" |
| P15 | Numeric keyword | `?search=123` | Valid | Treated as text and matched against the name |
| P16 | Repeated parameter | `?search=a&search=b` | Edge | Express parses it as an array. Not specified. Must not cause a 500 |
| P17 | Array/object syntax | `?search[]=a`, `?search[x]=1` | Invalid type | Not specified. Expected `400` or graceful handling. Must not cause a 500 |
| P18 | URL-encoded special characters | `?search=%26`, `?search=a%2Bb`, `?search=%00` | Edge | Decoded correctly. Null byte handled without a crash |
| P19 | Leading/trailing spaces around a valid keyword | `?search=%20iphone%20` | Edge | Trimming is **not specified** |
| P20 | Unknown query parameters | `?foo=bar`, `?category_id=1`, `?page=2&limit=5` | Not in spec | Ignored, so the full list is returned. Pagination and filtering are not specified |

**Boundaries for `search` length:** 0 (empty), 1, typical length, 255 (the max product-name length from FR-15), 256, and a very large value (thousands of characters, up to the URL limit).

**Boundaries for result-set size:** 0 results, exactly 1 result, many results, and every product (a keyword such as a common letter).

### 1.3 Headers
| Header | Type | Partitions | Expected |
|--------|------|-----------|----------|
| `Authorization` | `Bearer <JWT>` (optional, not required) | (a) absent; (b) valid user token; (c) valid admin token; (d) malformed or expired token; (e) wrong scheme (`Basic xxx`) | Public endpoint, so (a), (b) and (c) all return `200` with the **same** product list. Not specified: whether an invalid token (d)/(e) is ignored (`200`) or rejected (`401`). The tester should expect `200`, because the resource is public |
| `Accept` | MIME | `application/json`, `*/*`, `text/html` | JSON is returned |
| `Content-Type` | n/a | GET has no body | Ignored |

### 1.4 Body
None (GET). If a body is sent with GET, the server must ignore it. A body must not act as a search parameter or change any data.

### 1.5 HTTP method (negative partitions for this route)
- `GET` is the endpoint under test.
- `POST/PUT/DELETE /api/products` belong to FR-15 (admin). Out of scope here, except that FR-05 relies on them for data setup.
- `PATCH`, `HEAD` and `OPTIONS` are not specified. `HEAD` should behave like GET without a body.

---

## 2. Roles, actors and preconditions

### 2.1 Actors
| Actor | Token | Expected access |
|-------|-------|-----------------|
| Guest (anonymous) | none | Full access to the list and search (public) |
| Registered user (`test@eshop.com`) | user JWT | Same result as guest |
| Admin (`admin@eshop.com`) | admin JWT | Same result as guest. FR-05 defines no admin-only fields |
| Attacker | none or forged token | Same public data. Must not extract other tables through `search` (SEC-05) |

### 2.2 Preconditions and data state that influence the result
1. **Product catalogue state**
   - Empty catalogue: `GET /api/products` returns `200 []`.
   - Seeded catalogue (default data): returns N products, where N equals the DB count.
   - Known test fixtures: products created through admin `POST /api/products` (or `import-products`) with controlled names, for example a unique prefix such as `QA05_Alpha`, `QA05_alpha_beta`, a name with diacritics, and a name with `%` or `_`. These give deterministic search assertions.
2. **Products with special names:** names that contain HTML (`<b>x</b>`), quotes, or the maximum 255 characters. Used to verify safe output and exact matching.
3. **Recently mutated data:** after admin create, update or delete, the list must reflect the change (consistency with FR-15). A deleted product must not appear. An updated name must be searchable under the new name and not under the old one.
4. **Category state:** a product whose category was deleted. Behaviour in the list is not specified.
5. **Token state:** irrelevant to authorization (public endpoint), but relevant to the robustness check (an invalid token must not break a public read).
6. **Order and cart state:** no influence on this endpoint.
7. **Server state:** DB reachable. Concurrent requests should give consistent results.

---

## 3. Applicable security requirements

| ID | Applies? | Reason |
|----|----------|--------|
| SEC-01 (password not plaintext) | **Indirectly.** The response must not leak user or password data | If `search` is injectable (UNION-based), password hashes or plaintext could be exfiltrated. The response schema must also contain only product fields |
| SEC-02 (secure APIs require JWT) | **Applies (as a negative/scope check)** | GET /api/products is intentionally public, so it must **not** require a token. Verify that a guest gets `200`, and that the public route exposes no sensitive data that would require a token |
| SEC-03 (admin role check) | **Partially.** Not for GET, but for the sibling write methods on the same route | GET must stay public. The admin role check applies to POST/PUT/DELETE on `/api/products` (FR-12). For FR-05, only the boundary between public read and protected write matters, and that is covered by FR-15 tests |
| SEC-04 (escape user input on display) | **Applies** | FR-05 explicitly requires that the search keyword is "hiển thị an toàn" (displayed safely, without rendering HTML). At API level: the payload in `search` must not be reflected unescaped in an HTML response. The response must be `application/json`. Product names with HTML must be returned as data (and rendered escaped by the UI) |
| SEC-05 (parameterized queries) | **Strongly applies** | `search` is the only free-text input and is almost certainly used in a `LIKE` query. It is the main SQL-injection vector: tautology, UNION, error-based, stacked queries and comment truncation |
| SEC-06 (profile must not change role) | **No** | Unrelated (profile update) |
| SEC-07 (OTP entropy) | **No** | Unrelated (password reset) |

Related non-SEC checks: error messages must not leak a stack trace or SQL text (information disclosure, which supports SEC-05), and the endpoint must not modify data (it is a GET).

---

## 4. Expected response schema

### 4.1 Status codes
| Situation | Expected | Source |
|-----------|----------|--------|
| List or search succeeds (including 0 results) | `200 OK` | Implied by the spec (a success response is **not explicitly specified** for §3.1) |
| Malformed `search` (array/object) | `400` or `200` (graceful) | **Not specified** |
| Server/DB error | `500` with a generic message | **Not specified**. Must not occur for any client input |
| Over-long URL | `414` | Server-level behaviour, **not specified** |

### 4.2 Body (derived)
The spec does not state the response format. The format below is inferred from the product body in §3.3 and from FR-05/FR-06:

```json
[
  {
    "id": 1,                     // integer, unique, > 0              (inferred, :id in §3.2)
    "name": "string",            // non-empty, <= 255 chars            (FR-15, §3.3)
    "price": 100000,             // number > 0, VND                    (FR-15, §3.3)
    "description": "string",     // may be empty/null                  (§3.3)
    "imageUrl": "string",        // URL or "" (§6.3 shows "")          (§3.3, FR-05 image)
    "category_id": 1             // integer FK to categories           (§3.3, FR-15)
  }
]
```

| Field | Type | Required in response | Specified? |
|-------|------|---------------------|-----------|
| top level | JSON **array** of product objects | yes | **NOT specified.** It could also be wrapped, for example `{ "products": [...] }` or `{ data, total }` |
| `id` | integer | yes | Implied only |
| `name` | string | yes (FR-05 shows the name) | Field name from §3.3 |
| `price` | number (integer VND) | yes (FR-05 shows the price) | Field name from §3.3. Formatting with ₫ and thousands separators is a **UI concern**. The API should return a raw number. **Not specified** |
| `imageUrl` | string | yes (FR-05 shows the image) | Field name from §3.3. The DB/API column could be `image_url`, which is **NOT specified** |
| `description` | string or null | optional | §3.3 |
| `category_id` | integer | optional | §3.3 |
| `category_name` / nested `category` | string/object | ? | **NOT specified** (FR-06 shows the category on the detail page only) |
| `alt` text | n/a | n/a | FR-05 alt text is a UI concern, probably derived from `name` |
| `created_at`, `stock`, etc. | ? | ? | **NOT specified** |
| Sensitive fields (user data, passwords, internal flags) | must be **absent** | — | Implied by SEC-01/SEC-05 |

Headers: `Content-Type: application/json` is expected (**not specified**, but needed for SEC-04).

### 4.3 Semantic properties of a correct response
- With no `search`, the result contains **all** products (count equals the DB count). No implicit limit is specified.
- With `search=k`, **every** returned item's `name` contains `k` (soundness), and **every** product whose name contains `k` is returned (completeness).
- No duplicates. Each `id` is unique.
- Order is **not specified** (by id? by name? newest first?).
- Calling the endpoint is idempotent and has no side effects.

---

## 5. Ambiguities and gaps the tester must resolve

1. **Response format:** a bare array or a wrapper object? Exact field names (`imageUrl` vs `image_url`), and whether the category name is joined in. The spec gives no example response for §3.1.
2. **Match semantics:** substring, prefix or exact match? Case-sensitive? Diacritic-insensitive for Vietnamese (`dien thoai` vs `Điện thoại`)? Are leading/trailing spaces trimmed?
3. **Search scope:** the spec says "theo tên" (by name). Should the description or category name also match? The tester assumes name only.
4. **Empty or whitespace `search`:** return all products, or no products?
5. **LIKE wildcards (`%`, `_`):** must they be escaped and treated literally? Not specified. A literal match is the safe expectation.
6. **No-result behaviour:** `200 []` (assumed) versus `404`. FR-05 only describes the UI empty state.
7. **Status codes and error format:** no error responses are defined for this endpoint (malformed parameter, DB failure). There is no defined error schema (`{error}` vs `{message}`).
8. **Max keyword length / input validation:** no limit is defined. Should over-long input return `400`?
9. **Invalid `Authorization` on a public endpoint:** should it be ignored (200) or rejected (401)?
10. **Pagination, sorting and filtering:** none are specified (`page`, `limit`, `category_id`, `sort`). Are unknown parameters ignored? Is there any maximum list size?
11. **Default ordering** of the list is not defined, so tests must not rely on order.
12. **Price representation:** integer or decimal, and the currency. The SRS describes ₫ formatting only for the UI.
13. **Visibility of inactive/deleted products or products with deleted categories:** not specified.
14. **Safe display (SEC-04) at API level:** the requirement is written for the UI. At API level the tester must decide the assertion: JSON content-type and no HTML reflection. The API is **not** expected to HTML-escape data inside JSON.
15. **Repeated or array-typed `search` parameter** (`search=a&search=b`, `search[]=`): behaviour is undefined and could crash a `LIKE` concatenation.
16. **Success response for §3.1 is not documented at all**, unlike §1.1. Even "200 OK" is an assumption.
17. **Data setup dependency:** creating deterministic fixtures needs the admin API (FR-15), so FR-05 tests depend on FR-12/FR-15 working correctly, or on the default seed data, whose exact contents are not listed in the SRS.
