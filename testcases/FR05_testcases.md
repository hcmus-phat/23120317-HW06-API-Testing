# FR-05 Product listing & search - GET /api/products?search= (Pool A)

Student: Nguyễn Đức Phát - 23120317. Oracle = SRS/API spec (not observed behaviour).
Verdicts: **VALID** (correct as generated), **INVALID** (wrong oracle / out of scope / destructive), **INCOMPLETE** (right idea, needed correction).
Action: kept / fixed / dropped / merged (same request and oracle executed under another ID).

## 1. AI-generated cases - audit

| ID | Title (AI) | Technique | Verdict | Action | Reasoning | Correction | Result |
|---|---|---|---|---|---|---|---|
| FR05-AI-01 | List all products without the search parameter (guest) | EP | **VALID** | kept | Matches FR-05 'danh sách tất cả sản phẩm'; uniqueness check is a sound invariant. | - | PASS |
| FR05-AI-02 | Response schema of each product item | SCHEMA | **INCOMPLETE** | fixed | Schema listed types but did not forbid extra properties nor fix integer types; 'response shape exactly matches spec' (HW06 §6.1) needs additionalProperties:false. | Added JSON-schema with additionalProperties:false, integer id/category_id. | PASS |
| FR05-AI-03 | Content-Type is JSON | SCHEMA | **VALID** | kept | Content-Type JSON is the API-level form of SEC-04 'hiển thị an toàn'. | - | PASS |
| FR05-AI-04 | Search by exact full name | EP | **VALID** | kept | EP valid partition: exact name. | - | PASS |
| FR05-AI-05 | Search by partial substring | EP | **VALID** | kept | EP valid partition: substring (search 'theo tên'). | - | PASS |
| FR05-AI-06 | Search is case-insensitive | EP | **VALID** | kept | ASCII case-insensitivity; consistent with SQLite LIKE. Unicode case not covered -> EXT-04. | - | PASS |
| FR05-AI-07 | No-match keyword returns an empty array | EP | **VALID** | kept | Empty-state partition must be 200 [] (FR-05 empty state is UI; API must not 404). | - | PASS |
| FR05-AI-08 | Description-only keyword does not match (search by name only) | EP | **VALID** | kept | Scope partition: name only, not description. | - | PASS |
| FR05-AI-09 | Empty search parameter (length 0) returns all products | BVA | **VALID** | kept | BVA length 0. | - | PASS |
| FR05-AI-10 | Whitespace-only search is treated as empty | BVA | **INVALID** | fixed | Oracle 'trimmed -> all N products' is invented: SRS/spec say nothing about trimming (AI's own step-1 listed it as a gap). ISTQB: expected result must come from the test basis. | Oracle changed to: 200, JSON array, no error/SQL text. | PASS |
| FR05-AI-11 | Single-character keyword (minimum non-empty length) | BVA | **VALID** | kept | BVA length 1. | - | PASS |
| FR05-AI-12 | 255-character keyword matches a 255-character product name | BVA | **VALID** | kept | BVA 255 = max name length from FR-15; fixture created through admin API. | - | PASS |
| FR05-AI-13 | Over-long keyword (256 and 5 000 chars) is handled gracefully | BVA | **VALID** | kept | BVA very long input (5000). 256-variant omitted as redundant (no 255 limit on the keyword itself). | - | PASS |
| FR05-AI-14 | Vietnamese keyword with diacritics | EP | **VALID** | kept | Vietnamese diacritics (FR-21 Vietnamese UI). | - | PASS |
| FR05-AI-15 | LIKE wildcards are treated literally | EP / SEC | **VALID** | kept | Searching for literal '%' must not behave as wildcard; spec = search by name. | - | FAIL (BUG-FR05-03) |
| FR05-AI-16 | Reflected-XSS payload in search is never returned as HTML | SEC | **INCOMPLETE** | fixed | Only payloads without a quote were used, so the HTML error path was never reached; real reflected XSS is via the 500 text/html page. | Kept JSON check; added FR05-EXT-01 for the error path. | PASS |
| FR05-AI-17 | Public endpoint: guest, user and admin get identical results | EP / SEC | **VALID** | kept | Public endpoint must not depend on token (SEC-02 scope). | - | PASS |
| FR05-AI-18 | Malformed or unknown query parameters | EP | **VALID** | kept | Repeated/unknown params must not crash; merged 3 sub-requests into one URL. | - | PASS |
| FR05-AI-19 | Empty catalogue returns an empty array | ST | **INVALID** | dropped | Requires deleting ALL products from the shared SUT DB: destructive, breaks every later test and team-mates' runs; 'empty array' partition already covered by AI-07. | - | NOT RUN |
| FR05-AI-20 | Absent → Created: a new product appears in the list and in search | ST | **VALID** | kept | Data-state: Absent -> Created. | - | PASS |
| FR05-AI-21 | Created → Updated (rename): search reflects the new name only | ST | **VALID** | kept | Data-state: Created -> Renamed. | - | PASS |
| FR05-AI-22 | Updating one product leaves the others unchanged | ST | **INVALID** | dropped | Tests FR-15 (update isolation), not FR-05; out of the selected API scope. | - | NOT RUN |
| FR05-AI-23 | Created → Deleted: the product disappears | ST | **VALID** | kept | Data-state: Created -> Deleted (uses own fixture only). | - | PASS |
| FR05-AI-24 | Invalid create (negative price) does not change the list | ST | **INVALID** | dropped | Oracle is about POST /api/products validation (FR-15 'price > 0'), not listing; out of scope. | - | NOT RUN |
| FR05-AI-25 | Non-admin create attempt does not change the list | ST / SEC | **VALID** | kept | FR-12: data-changing product APIs require admin; effect visible in the public list. | - | FAIL (BUG-FR05-04) |
| FR05-AI-26 | Repeated reads are idempotent with no side effects | ST | **VALID** | kept | Idempotent GET. | - | PASS |
| FR05-AI-27 | SQL injection: tautology | SEC | **VALID** | kept | SEC-05 tautology. | - | FAIL (BUG-FR05-01) |
| FR05-AI-28 | SQL injection: comment truncation / LIKE breakout | SEC | **VALID** | kept | SEC-05 comment truncation; reduced to variant (1). | - | FAIL (BUG-FR05-01) |
| FR05-AI-29 | SQL injection: UNION exfiltration of users | SEC | **VALID** | kept | SEC-05 UNION; reduced to the 6-column variant that matches the products table (others are noise). | - | FAIL (BUG-FR05-01) |
| FR05-AI-30 | SQL injection: boolean/subquery blind | SEC | **VALID** | kept | SEC-05 boolean-blind oracle. | - | FAIL (BUG-FR05-01) |
| FR05-AI-31 | SQL injection: stacked DROP does not modify data | SEC | **VALID** | kept | SEC-05 stacked query; non-destructive check that table survives. | - | FAIL (BUG-FR05-01) |
| FR05-AI-32 | Special characters do not cause errors or leak internals | SEC | **VALID** | kept | Info disclosure on special chars; reduced to the single quote (others redundant). | - | FAIL (BUG-FR05-02) |
| FR05-AI-33 | Stored-XSS product name is returned as an inert literal JSON string | SEC | **VALID** | kept | Stored XSS data returned as inert JSON string. | - | PASS |
| FR05-AI-34 | Invalid, forged or wrong-scheme token does not break the public read or escalate privileges | SEC | **INCOMPLETE** | fixed | Covers malformed/alg=none tokens but misses the realistic forgery: HS256 secret is hard-coded in the public SUT repo. | Kept (malformed token); forgery with leaked secret added as FR18-EXT-03. | PASS |
| FR05-AI-35 | List response contains no sensitive data | SEC | **VALID** | kept | SEC-01 no sensitive data in list. | - | PASS |
| FR05-AI-36 | Write methods on the products route require an admin | SEC | **INVALID** | dropped | Belongs to FR-12/FR-15 (write protection) and step (1) DELETE without token would really delete data on this SUT; represented non-destructively by AI-25. | - | NOT RUN |

## 2. Student extensions (cases the AI missed)

| ID | Title | Technique | Input | Expected | Why the AI missed it | Result |
|---|---|---|---|---|---|---|
| FR05-EXT-01 | Reflected XSS through the HTML DB-error page | SEC | `search=x' '<img src=x onerror=alert(1)>` | No 5xx, never text/html, payload not reflected | The AI assumed error responses are JSON (spec gives no error format) and never combined an SQL-breaking quote with an HTML payload. Black-box prompt + no chaining of two weaknesses. | FAIL (BUG-FR05-02) |
| FR05-EXT-02 | Blind SQLi extracts admin password char by char | SEC | `search=zzz' OR (SELECT substr(password,1,1) FROM users WHERE role='admin')='A' --  vs  ='B'` | Response independent of secret data | AI tested a generic boolean oracle but not the impact (credential extraction) - it does not reason about the attacker goal; prompt asked for 'SQL injection' categories, not exploitation. | FAIL (BUG-FR05-01) |
| FR05-EXT-03 | Search results are a subset of the full catalogue | SCHEMA/SEC | `search=x' UNION SELECT 999,'FAKE <b>row</b>',1,'d','',1--` | Every returned item exists in the unfiltered list | AI's oracles check each response alone; a cross-response invariant (result ⊆ catalogue) is a metamorphic relation it did not think of. | FAIL (BUG-FR05-01) |
| FR05-EXT-04 | Vietnamese case-insensitivity (BÀN PHÍM) | EP | `search=BÀN PHÍM` | Finds 'Bàn phím cơ Keychron Q1' like IPHONE finds iPhone | AI covered ASCII case and diacritics separately but not their combination; model bias toward English test data. | FAIL (BUG-FR05-05) |
| FR05-EXT-05 | List item equals detail for same id | SCHEMA | `GET /api/products/2 vs list item id 2` | Deep-equal (price stays number) | Prompt was scoped to one endpoint, so cross-endpoint consistency was outside the AI's view. | FAIL (OBS (#1)) |
| FR05-EXT-06 | No X-Powered-By header | SEC | `GET /api/products` | Header absent | Not mentioned in SEC-01..07; the AI only generates from listed requirements, not from general hardening knowledge (OWASP A05). | FAIL (OBS-FR05-02) |

## 3. Execution summary

- AI generated: **36** (VALID 28, INVALID 5, INCOMPLETE 3)
- Student extensions: **6**
- Executed: **38** - passed **24**, failed **14** (failures = bugs, see docs/Bug_Report.md)
