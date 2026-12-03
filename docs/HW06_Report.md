# HW06 – API Testing — Main Report

| | |
|---|---|
| Student | **Nguyễn Đức Phát** — **23120317** |
| Group | KTPM2026 (group repo / issue tracker: https://github.com/KTPM2026/HW06) |
| Personal repo | https://github.com/hcmus-phat/23120317-HW06-API-Testing |
| SUT | EShop — https://github.com/ttbhanh/eshop-sut (commit `85af3ba`), backend at `http://localhost:3000` |
| Tools | Claude Code (Claude Opus 5.5) as AI assistant, Postman v2.1 collection + Newman 6.2.3 (+ htmlextra), GitHub Actions, Python/Playwright for evidence |
| Date | 2026-12-03 |

## 1. API selection (one per pool, no overlap inside the group)

Group assignment (Pool A/B/C): Long FR-01/09/12, Như FR-02/08/19, Lân FR-04/07/16, Hùng FR-06/11/17, **Phát FR-05/10/18**.
Pool D (mobile) is excluded by the HW06 statement (backend API only).

| # | Pool | Feature | Endpoints under test | Why it is interesting |
|---|---|---|---|---|
| API 1 | A | **FR-05** Product listing & search | `GET /api/products[?search=]` | only free-text input of the catalogue → SEC-05 (SQLi), SEC-04 (safe display), schema |
| API 2 | B | **FR-10** Order state machine | `PUT /api/orders/:id/cancel` + transitions driven through `PUT /api/admin/orders/:id/status` | 5 states, final states, actor-dependent cancel rule |
| API 3 | C | **FR-18** Order management (admin) | `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` | access control SEC-02/03, input validation, listing |

Scope split between API 2 and API 3: the **transition matrix** is executed once, in FR-10; FR-18 covers the admin endpoint's **access control, input validation, listing and data integrity**. AI cases of FR-18 that duplicated FR-10 transitions were audited as VALID but *merged* (not re-executed).

## 2. Process (pipeline applied to each API)

```
spec + SRS ─► (1) AI generation in 4 guided steps ─► (2) human audit ─► (3) extension ─► (4) Postman/Newman ─► (5) bugs → GitHub Issues
                 ai-generation/<API>/stepN_*.md       testcases/*.md     EXT cases       reports/, CI          docs/Bug_Report.md
```

1. **Generate with AI — step by step.** A Claude sub-agent received *only* `api_specification.md` and the SRS (`README.md` of the SUT) — black-box, no source code, no execution — and was driven through four separate prompts in one conversation per API (prompts and verbatim outputs in `ai-generation/<API>/`):
   1. analysis only (inputs, partitions, roles, preconditions, applicable SEC-xx, schema, ambiguities);
   2. EP/BVA on every input + schema validation;
   3. state transitions + security SEC-01..07;
   4. consolidation to ≥ 35 cases in a fixed table format.
2. **Audit.** Every AI case was labelled VALID / INVALID / INCOMPLETE with a reason that cites the SRS/spec or an ISTQB technique, and corrected (`testcases/FR05|FR10|FR18_testcases.md`, Excel sheet per API). **The oracle is always the specification, never the observed behaviour.**
3. **Extend.** ≥ 5 own cases per API, focused on security and state transitions, with an explanation of why the AI missed each one.
4. **Execute.** Audited + extended cases were encoded in `postman/src/*.cases.js` and compiled into one Postman collection (`postman/build_collection.js`). A collection-level pre-request script adds `X-Student-Id: 23120317` to every request and logs it to the console. Order states are prepared through **valid** transitions only (`lib.prepareOrder(state)`), and each case reads the order back to assert the state really changed / did not change.
5. **Report bugs** in `docs/Bug_Report.md` and as issues in the group tracker with a screenshot each.

## 3. Results overview

| API | AI generated | VALID | INVALID | INCOMPLETE | Added by student | Executed | Passed | Failed |
|---|---|---|---|---|---|---|---|---|
| FR-05 | 36 | 28 | 5 | 3 | 6 | 38 | 24 | 14 |
| FR-10 | 40 | 32 | 2 | 6 | 5 | 44 | 35 | 9 |
| FR-18 | 39 | 33 | 0 | 6 | 5 | 39 (38 Newman + 1 manual UI) | 28 | 11 |
| **Total** | **115** | **93** | **7** | **15** | **16** | **121** | **87** | **34** |

"Executed" counts split sub-cases (e.g. AI-27/27b) separately and excludes dropped/merged cases. Every failed case maps to a reported bug — no failure is caused by a wrong test.
Newman full run: 336 requests, 457 assertions, 55 failed assertions (`reports/local/newman_full_report.html`, `newman_cli_full.txt`). Data-driven run: 10 iterations, 48 assertions, 0 failed.

**Bugs: 16** (5 Critical, 4 High, 3 Medium, 4 Low) — see §7 and `docs/Bug_Report.md`. 7 of them were revealed only by the student's extension cases or the manual UI test.

## 4. API 1 — FR-05 Product listing & search

**Generation.** 36 cases: EP/BVA on `search` (absent, empty, whitespace, 1/255/5000 chars, exact, substring, case, Vietnamese, wildcards, unknown params), data-state (create/rename/delete), SEC-05 (tautology, comment, UNION, blind, stacked), SEC-04, SEC-01, schema.

**Audit highlights** (full table: `testcases/FR05_testcases.md`).

| Case | Verdict | Reason / correction |
|---|---|---|
| AI-10 whitespace → "trimmed, returns all" | INVALID → fixed | Oracle invented; the AI itself listed trimming as unspecified in step 1. Oracle reduced to 200 + JSON array. |
| AI-19 empty catalogue (delete all products) | INVALID → dropped | Destructive on a shared DB; partition already covered by AI-07. |
| AI-22, AI-24, AI-36 | INVALID → dropped | FR-15 / FR-12 behaviour, outside FR-05; AI-36 would really delete data. |
| AI-02 schema | INCOMPLETE → fixed | Added `additionalProperties:false`, integer ids ("shape exactly matches"). |
| AI-16 XSS | INCOMPLETE → fixed | Payloads without a quote never reach the HTML error path → EXT-01. |
| AI-34 forged token | INCOMPLETE → fixed | Real forgery uses the hard-coded secret → FR18-EXT-03. |

**Extensions (AI missed).**

| ID | Case | Why the AI missed it |
|---|---|---|
| EXT-01 | Reflected XSS via 500 `text/html` DB-error page (`x' '<img src=x onerror=…>`) | Assumed JSON errors; did not chain "break SQL" + "inject HTML". |
| EXT-02 | Blind SQLi reads admin password char by char | Tested *that* an oracle exists, not the attacker's goal. |
| EXT-03 | Result ⊆ full catalogue (metamorphic) | Only single-response oracles. |
| EXT-04 | `BÀN PHÍM` vs `Bàn phím` | ASCII bias: case and diacritics tested separately. |
| EXT-05 | List item = detail item | Prompt scoped to one endpoint. |
| EXT-06 | `X-Powered-By` disclosure | Not in SEC-01..07, AI stays inside the listed requirements. |

**Execution.** 38 executed, 24 passed, 14 failed → BUG-FR05-01 (SQLi, critical), -02 (500 HTML + reflected XSS), -03 (wildcards), -04 (non-admin product creation), -05 (Vietnamese case); EXT-05 = existing team issue #1; EXT-06 observation.
Data-driven run (`postman/data/fr05_search_data.csv`, 10 rows × 5 assertions) — all pass.

## 5. API 2 — FR-10 Order state machine

**State model used as oracle** (SRS FR-10 diagram + FR-20):

| from \ to | pending | confirmed | shipping | delivered | canceled (admin) | canceled (user `/cancel`) |
|---|---|---|---|---|---|---|
| pending | ✗ self | ✓ | ✗ skip | ✗ skip | ✓ | ✓ |
| confirmed | ✗ back | ✗ self | ✓ | ✗ skip | ✓ | ✓ |
| shipping | ✗ back | ✗ back | ✗ self | ✓ | ✗ (diagram; ambiguous text) | ✗ (FR-10/FR-20) |
| delivered | ✗ final | ✗ final | ✗ final | ✗ final | ✗ final | ✗ final |
| canceled | ✗ final | ✗ final | ✗ final | ✗ final | ✗ final | ✗ final |

Covered: all 6 valid edges, all invalid cells of interest (skips, backward, self-loops, both final states, shipping cancel by user/admin), 1-switch paths (AI-34/35) and one 2-switch path (EXT-02).

**Audit highlights.** INVALID: AI-07 (redundant EP), AI-40 (race condition — not deterministic in a sequential Newman run, not specified). INCOMPLETE: AI-06/09/10/11/12 over-specified `401`/`403` — the spec only says a valid JWT is required, so both are accepted and the essential oracle is *rejection + state unchanged*; AI-38 had a UI expectation an API tool cannot check (moved to FR18-EXT-01). AI-19 (enum validation) merged into FR-18.

**Spec ambiguity documented.** FR-10 text: "khi đơn ở `shipping`, User không được tự hủy — chỉ Admin mới có thể thao tác" vs. a diagram without `shipping → canceled`. Decision: the diagram is the oracle (also consistent with FR-20); the SUT agrees (400).

**Extensions.** EXT-01 role-escalation chain (`PUT /api/users/me {role:"admin"}` → re-login → confirm own order) — the AI declared SEC-06 "not applicable" because the profile endpoint belongs to another feature; EXT-02 2-switch path combining two defects (user cancels a shipping order, admin then "delivers" the canceled order); EXT-03 id alias `0<id>` (SQLite type affinity — knowledge limitation); EXT-04 entry state cannot be injected at checkout; EXT-05 JWT without `exp` (spec silent → AI treated it as out of scope).

**Execution.** 44 executed, 35 passed, 9 failed → BUG-FR10-01 (user cancels shipping), -02 (canceled → delivered), -03 (deleted user's token), -04 (role escalation), -05 (no exp), -06 (id alias), plus BUG-FR18-01 via AI-20.

## 6. API 3 — FR-18 Order management (admin)

**Audit highlights.** 7 transition cases merged into FR-10 (same request + oracle). INCOMPLETE: AI-04/18/31/32 (401 over-specified), AI-11 (400 vs 404 for malformed id not specified), AI-33 (precondition "expired admin token" impossible black-box because the SUT never sets `exp` → token crafted with the leaked secret and `exp` in the past; the SUT correctly rejects it).

**Extensions.** EXT-01 *manual* UI test: stored XSS in Web Admin › Đơn hàng (Playwright, screenshot shows the injected script ran and changed `document.title` to `XSS-23120317`); EXT-02 status update with no body / no Content-Type → 500 TypeError with stack trace; EXT-03 admin token forged with `SECRET_KEY` hard-coded in the public SUT repo; EXT-04 escalation chain → read all orders; EXT-05 valid admin JWT sent as `Basic <jwt>` accepted.

**Execution.** 39 executed, 28 passed, 11 failed → BUG-FR18-01 (no role check), -02 (stack-trace disclosure), -03 (hard-coded JWT secret), -04 (scheme not checked), -05 (stored XSS in admin UI), plus BUG-FR10-02 and -04.

## 7. Bugs (details, screenshots and issue links in `docs/Bug_Report.md`)

| Bug | Sev. | Title | Found by |
|---|---|---|---|
| BUG-FR05-01 | Critical | SQL injection in search leaks users' e-mails + plaintext passwords | AI + EXT |
| BUG-FR05-02 | High | 500 `text/html` DB error reflects payload (reflected XSS) | AI + EXT |
| BUG-FR05-03 | Low | LIKE wildcards not escaped | AI |
| BUG-FR05-04 | Critical | `POST /api/products` without admin check | AI |
| BUG-FR05-05 | Low | Case-insensitive search only for ASCII | EXT |
| BUG-FR10-01 | High | User cancels a `shipping` order | AI |
| BUG-FR10-02 | High | `canceled → delivered` accepted | AI |
| BUG-FR10-03 | Medium | Deleted user's JWT still valid | AI |
| BUG-FR10-04 | Critical | `role=admin` via profile update → full order control | EXT |
| BUG-FR10-05 | Medium | JWT never expires | EXT |
| BUG-FR10-06 | Low | `0<id>` addresses order `<id>` | EXT |
| BUG-FR18-01 | Critical | Admin order APIs without role check | AI |
| BUG-FR18-02 | Medium | Missing/malformed body → HTML stack trace | AI + EXT |
| BUG-FR18-03 | Critical | Hard-coded JWT secret → forged admin token | EXT |
| BUG-FR18-04 | Low | `Basic <jwt>` accepted | EXT |
| BUG-FR18-05 | High | Stored XSS in Web Admin orders page | EXT (manual) |

**Filed on the group tracker as issues [#25–#40](https://github.com/KTPM2026/HW06/issues?q=is%3Aissue+author%3Ahcmus-phat)** (one per bug, group template, screenshot embedded; page captures in `evidence/issues/`).

Several overlap with issues already filed by a team-mate for FR-06/FR-11/FR-17 (#1, #5, #9–#14, #18, #22); my issues reference them as "Related" and add the FR-05/10/18 reproduction.

## 8. Postman features used

| Feature | Where |
|---|---|
| Collection (v2.1) with **folders** per API and a Setup folder | `postman/HW06_23120317.postman_collection.json` |
| **Environment** (baseUrl, studentId, credentials as `secret` type, ciMode, knownBugs) | `postman/local.postman_environment.json` |
| **Collection variables** (tokens, ids, shared JS library stored as a variable and loaded with `eval`) | collection `variable` |
| **Collection-level pre-request script** — header `X-Student-Id` on every request + console log | collection `event.prerequest` |
| **Collection-level test script** (response-time budget on every request) | collection `event.test` |
| Request **pre-request scripts** with chained `pm.sendRequest` (state setup, JWT crafting with CryptoJS) | FR-10/FR-18 cases |
| **Test scripts**: `pm.test`, Chai `expect`, `pm.response.to.have.jsonSchema` (**schema validation**) | all cases |
| **Dynamic data** (`Date.now()` unique e-mails), variable chaining between requests | Setup, EXT cases |
| `pm.execution.skipRequest()` — conditional skipping in CI | collection pre-request |
| **Data-driven run** (Collection Runner / `newman -d` with CSV) | `HW06_23120317_FR05_datadriven.postman_collection.json` + `postman/data/fr05_search_data.csv` |
| **Console** logging (`console.log` evidence of the header) | Newman CLI output / Postman Console |
| **Newman** CLI with reporters `cli`, `htmlextra`, `junit`, `json` | `reports/` |
| **CI** (Newman in GitHub Actions) | `.github/workflows/api-tests.yml`, `docs/CICD_Report.md` |
| Workspace / Monitor / Mock server | require a Postman cloud account → to be done by the student in the Postman app (see §11 checklist); not claimed as done here |

### 8.1 Evidence: X-Student-Id in the Postman app

Collection + environment imported into Postman Desktop (v11, host VICTUS16), environment *HW06 EShop - localhost (23120317)* selected, `SETUP-01` / `SETUP-02` sent against `localhost:3000`. The Console shows the pre-request log `[X-Student-Id=23120317] SETUP-01 Login admin -> POST …` and the request headers contain `X-Student-Id: "23120317"`:

![Postman Console](../evidence/postman_console_x_student_id.png)

Collection-level pre-request script that adds the header (`pm.request.headers.upsert`):

![Pre-request script](../evidence/postman_prerequest_x_student_id.png)

## 9. CI/CD

See `docs/CICD_Report.md`. Pipeline: checkout test repo + SUT → `npm ci` → start backend on `localhost:3000` → build collection → Newman (CI mode: test cases listed in `ci/known_bugs.txt` are skipped so the regression suite is green) → data-driven run → upload HTML/JUnit artifacts. Two sample commits: all-passing, and one where a known-bug line is removed so exactly one test case runs and fails.

## 10. Agent Skill — AI-driven test generator (G9.5)

`generator/SKILL.md` (reusable Claude Code skill), `generator/api_test_generator.py` (spec parser + rule-based EP/BVA, FR-10 transition table, SEC catalogue, optional 4-step LLM chain, Postman skeleton export), `generator/DESIGN.md` (components + pseudocode). Example output for the three APIs: `generator/out/`. The diagram `generator/diagram.png` is **drawn by the student** in draw.io (anti-AI-cheat rule):

![Generator diagram](../generator/diagram.png)

## 11. Items the student must still do by hand (anti-AI-cheat)

- [x] Screenshot of the **Postman Console** showing `[X-Student-Id=23120317] …` → §8.1, `evidence/postman_console_x_student_id.png`.
- [x] **Self-drawn** generator diagram → `generator/diagram.png` (§10).
- [ ] Optional: Postman workspace / monitor / mock server screenshots if you want to claim them.
- [ ] Review the AI Critique and Audit wording (`docs/AI_Audit_Report.md`) — it must be your own reflection.

## 12. References

- EShop SUT and SRS — https://github.com/ttbhanh/eshop-sut
- ISTQB Certified Tester Foundation Level Syllabus v4.0 (2023): §4.2.1 Equivalence Partitioning, §4.2.2 Boundary Value Analysis, §4.2.4 State Transition Testing.
- OWASP API Security Top 10 (2023): API1 BOLA, API2 Broken Authentication, API5 Broken Function Level Authorization, API8 Security Misconfiguration — https://owasp.org/API-Security/
- OWASP Cheat Sheets: SQL Injection Prevention, XSS Prevention, JSON Web Token — https://cheatsheetseries.owasp.org/
- RFC 7519 (JWT, `exp` claim), RFC 6750 (Bearer token usage), RFC 9110 (HTTP semantics, 401 vs 403).
- CWE-89 (SQL Injection), CWE-79 (XSS), CWE-798 (Hard-coded Credentials), CWE-209 (Error message information exposure).
- Postman docs: scripting reference, Collection Runner data files, Newman — https://learning.postman.com/docs/
- newman-reporter-htmlextra — https://github.com/DannyDainton/newman-reporter-htmlextra
- Hardman, P. (2025). A Post-AI Learning Taxonomy. Anthropic (2025). Building reliable AI test agents.
