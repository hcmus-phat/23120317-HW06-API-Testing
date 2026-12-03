# FR-05 — Product listing and search: Step 2 (domain partitions and schema)

**Endpoint:** `GET http://localhost:3000/api/products[?search=...]` (public)

**Common fixtures (precondition "F"):** with the admin token (`admin@eshop.com` / `Admin123!`), create these products through `POST /api/products` (valid `category_id`, price > 0):
- `QA05 Alpha Phone`
- `QA05 alpha case`
- `QA05 Điện thoại Beta`
- `QA05 Gamma` with description `uniqueDescOnlyQA05`
- `QA05 <b>Bold</b>`

Record their ids. Let N be the product count after setup (from the DB or the admin view). Tests must not rely on ordering.

| ID | Title | Technique (EP/BVA/ST/SEC/SCHEMA) | Preconditions | Request (method, URL, headers, body) | Expected status | Expected response / assertions | Requirement ref |
|----|-------|-----------------------------|---------------|--------------------------------------|-----------------|--------------------------------|-----------------|
| FR05-AI-01 | List all products without the search parameter (guest) | EP (P1: param absent) | F created; no token | `GET /api/products`; no headers; no body | 200 | Body is a JSON array (or a documented wrapper) with length = N. Every fixture id is present. No duplicate `id` values | FR-05 (list all products), API §3.1 |
| FR05-AI-02 | Response schema of the product list | SCHEMA | F created | `GET /api/products` | 200 | Each item has `id` (integer > 0), `name` (non-empty string, ≤ 255 chars), `price` (number > 0), `imageUrl` (string, may be empty), `description` (string or null), `category_id` (integer). No sensitive or unrelated fields (`password`, `email`, `role`, `token`) | FR-05, FR-15, API §3.3, SEC-01 |
| FR05-AI-03 | Content-Type header is JSON | SCHEMA | none | `GET /api/products?search=QA05` | 200 | `Content-Type` starts with `application/json`. The body parses as valid JSON. The response is not `text/html` | FR-05 (safe display), SEC-04 |
| FR05-AI-04 | Search by exact full product name | EP (P4: exact match) | F created | `GET /api/products?search=QA05%20Alpha%20Phone` | 200 | The array contains the item named `QA05 Alpha Phone`. Every returned `name` contains the keyword | FR-05 (search by name), API §3.1 |
| FR05-AI-05 | Search by partial substring (middle of the name) | EP (P5: substring) | F created | `GET /api/products?search=lpha%20Pho` | 200 | Contains `QA05 Alpha Phone`. Every item's `name` contains `lpha Pho`. Completeness: no fixture whose name contains the keyword is missing | FR-05 |
| FR05-AI-06 | Search with a different letter case | EP (P6: case) | F created | `GET /api/products?search=qa05%20ALPHA` | 200 | Expected (case-insensitive): returns both `QA05 Alpha Phone` and `QA05 alpha case`. If only exact-case results come back, log as a spec ambiguity or usability defect | FR-05 (search by name), gap #2 |
| FR05-AI-07 | Search with no matching product returns an empty list | EP (P7: no match) | F created | `GET /api/products?search=zzzxqqq_nomatch_QA05` | 200 | Body is `[]` (length 0). Not 404 or 500. The client can render the empty state | FR-05 (empty state) |
| FR05-AI-08 | Keyword that matches only the description must not match | EP (P8: non-name field) | F created (`QA05 Gamma` with description `uniqueDescOnlyQA05`) | `GET /api/products?search=uniqueDescOnlyQA05` | 200 | Body is `[]`. `QA05 Gamma` is **not** returned, because search is by name only | FR-05 ("theo tên", by name), API §3.1 |
| FR05-AI-09 | Empty search parameter | BVA (length 0) | F created | `GET /api/products?search=` | 200 | Same set of ids as FR05-AI-01 (length = N). No error | FR-05, gap #4 |
| FR05-AI-10 | Whitespace-only search parameter | BVA / EP (P3) | F created | `GET /api/products?search=%20%20%20` | 200 | Does not crash. Expected: all N products (trimmed) or only names that contain spaces. Record the observed behaviour. Every returned item must satisfy the chosen rule consistently | FR-05, gap #4 |
| FR05-AI-11 | Single-character keyword (minimum non-empty length) | BVA (length 1) | F created | `GET /api/products?search=Q` | 200 | Every returned `name` contains `Q` (or `q` if case-insensitive). All 5 QA05 fixtures are included | FR-05 |
| FR05-AI-12 | Keyword of 255 characters (max name length) matches a product with a 255-character name | BVA (255 = max) | Admin created a product whose name is exactly 255 characters (`QA05` + 251 × `x`) | `GET /api/products?search=<same 255-char string>` | 200 | Returns exactly that product, with the full 255-character `name` intact (not truncated) | FR-05, FR-15 (name ≤ 255) |
| FR05-AI-13 | Over-long keyword (256 and 5 000 characters) | BVA (max+1, very large) | F created | `GET /api/products?search=<256 × "a">`; then `?search=<5000 × "a">` | 200 (414 acceptable above the server URL limit) | `[]`, or a graceful 400/414. **Never 500**, and no stack trace in the body | FR-05, gap #8 |
| FR05-AI-14 | Vietnamese keyword with diacritics (URL-encoded UTF-8) | EP (P9: Unicode) | F created | `GET /api/products?search=%C4%90i%E1%BB%87n%20tho%E1%BA%A1i` (`Điện thoại`) | 200 | Contains `QA05 Điện thoại Beta`. The returned `name` keeps its UTF-8 characters intact (no mojibake) | FR-05, FR-21 (Vietnamese) |
| FR05-AI-15 | LIKE wildcard characters are treated literally | EP (P11: wildcards) | F created; no product name contains `%` | `GET /api/products?search=%25` (literal `%`); then `?search=_` | 200 | Expected: `[]` for `%` (no name contains `%`). If all N products come back, the wildcard is not escaped: report as a defect or spec gap. Same check for `_` | FR-05, SEC-05, gap #5 |
| FR05-AI-16 | HTML/script keyword is not reflected as executable markup | SEC / EP (P12) | F created | `GET /api/products?search=%3Cscript%3Ealert(1)%3C%2Fscript%3E` | 200 | Body is `[]` JSON with `Content-Type: application/json`. If the keyword is echoed, it appears only as a JSON string, never as a `text/html` response | FR-05 (keyword displayed safely), SEC-04 |
| FR05-AI-17 | Authorization header variants do not change the public result | EP (header partitions a-e) | F created; valid user token, valid admin token | `GET /api/products?search=QA05` sent 5 times: (a) no header; (b) `Bearer <userToken>`; (c) `Bearer <adminToken>`; (d) `Bearer invalid.jwt.token`; (e) `Basic dGVzdDp0ZXN0` | 200 for (a), (b) and (c); 200 expected for (d) and (e) (401 is a spec gap) | (a), (b) and (c) return identical sets of ids with the 5 fixtures. No token is required. Record the behaviour of (d) and (e); they must not return 500 | FR-05, SEC-02 (public endpoint), gap #9 |
| FR05-AI-18 | Malformed or unexpected query parameters are handled gracefully | EP (P16, P17, P20) | F created | (1) `GET /api/products?search=Alpha&search=Gamma`; (2) `GET /api/products?search[]=Alpha`; (3) `GET /api/products?foo=bar&page=2&limit=1` | 200 or 400 for (1) and (2); 200 for (3) | (1) and (2): no 500 and no stack trace; a JSON body. (3): unknown params are ignored, length = N (no implicit pagination) | FR-05, API §3.1, gaps #10 and #15 |

**Coverage summary**
- **`search`:** absent, empty, whitespace, 1 char, exact, substring, case, no match, description-only, Unicode, wildcards, HTML, 255 / 256 / 5 000 chars, repeated, array.
- **`Authorization`:** absent, user, admin, invalid, wrong scheme.
- **Unknown params:** covered by FR05-AI-18.
- **Schema / Content-Type:** FR05-AI-02 and FR05-AI-03.
- **Deferred to the security step:** deep SQL-injection cases (SEC-05).
