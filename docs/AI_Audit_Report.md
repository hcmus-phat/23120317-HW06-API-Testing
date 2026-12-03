# AI Audit Report (Mandatory Appendix) — HW06 API Testing

Based on the FIT@HCMUS template *[AI-02] AI Audit Report* and *[AI-03] AI Disclosure Form*.

## 1. Student information

| Field | Value |
|---|---|
| Student name | Nguyễn Đức Phát |
| Student ID | 23120317 |
| Assignment | HW06 — API Testing (AI Use Category 4: AI-assisted production) |
| Date | 2026-12-03 |
| AI tool(s) used | **Claude Code** (CLI agent, model **Claude Opus 5.5**, Anthropic) — main session + 3 sub-agents (one per API) |
| AI used? | [x] Yes  [ ] No |

## 2. Declaration

**I use AI tools for the following tasks:**

1. Generating API test cases from the SUT specification, step by step (4 prompts per API).
2. Drafting the audit (VALID / INVALID / INCOMPLETE), the extension cases, the Postman/Newman scripts, the CI workflow, the evidence-capture scripts, the generator (Agent Skill) code and the Markdown reports.
3. Executing the suites against the local SUT and capturing evidence.

What AI did **not** produce: the generator diagram (drawn by me — HW06 §11). The Postman Console screenshot is a real capture of my own Postman Desktop app on my machine (Claude Code moved the mouse at my request to import, send and capture; the run itself is a real request to `localhost:3000`); the Newman results are real executions on my machine (host `VICTUS16`, `localhost:3000`), not generated text.

How I verified: every expected result was checked against the SRS/API spec; every executable case was run against the real SUT; every bug was reproduced live (screenshots carry host, timestamp and `X-Student-Id`) and confirmed in the SUT source code (`backend/server.js`, `frontend-admin/src/App.jsx`).

## 3. Interaction log

All prompts below are verbatim. Long outputs are stored verbatim in the repository and linked (the template allows "verbatim output or a labelled reference").

| # | Tool | Date / time (UTC+7) | Prompt (verbatim) | AI output |
|---|---|---|---|---|
| 0 | Claude Code (Opus 5.5) | 2026-12-03 ~10:00 | "Đọc và làm HW06, các template ở trong folder. Repo của nhóm: https://github.com/KTPM2026/HW06 (trên này có sẵn issue template). MSSV: 23120317. Tên: Nguyễn Đức Phát. Phân công: [Pool A/B/C assignment list] … Tôi là Phát. Phần pool D mobile app thì ai làm phần nào trên pool A,B thì làm tương tự với mobile." | Plan: select FR-05/FR-10/FR-18, explore SUT, drive a black-box generator sub-agent through 4 steps per API, audit, extend, run Newman, report. Exploratory probing of the SUT with curl (SQLi, state transitions, role checks). |
| 1 | Claude sub-agent (FR-05) | 10:10:49 | `ai-generation/FR05/step1_prompt.md` (analysis only) + the black-box rules (read only the spec + SRS, no source, no HTTP) | `ai-generation/FR05/step1_output.md` — 20 partitions for `search`, SEC applicability table, inferred schema, 17 ambiguities |
| 2 | Claude sub-agent (FR-10) | 10:10:49 | `ai-generation/FR10/step1_prompt.md` | `ai-generation/FR10/step1_output.md` — 15 ambiguities incl. admin cancel from shipping |
| 3 | Claude sub-agent (FR-18) | 10:10:49 | `ai-generation/FR18/step1_prompt.md` | `ai-generation/FR18/step1_output.md` — 19 ambiguities |
| 4–6 | sub-agents FR-05/10/18 | 10:12:16 | `step2_prompt.md` (EP/BVA + schema, ~15–18 cases) | `step2_output.md` — 18 cases each |
| 7–9 | sub-agents FR-05/10/18 | 10:13:32 | `step3_prompt.md` (state transitions + SEC-01..07) | `step3_output.md` — 20 / 24 / 22 cases |
| 10–12 | sub-agents FR-05/10/18 | 10:14:44 | `step4_prompt.md` (consolidate ≥ 35, fixed table) | `step4_output.md` — **36 / 40 / 39** cases (final AI lists that were audited) |
| 13 | Claude Code (Opus 5.5) | 10:17–10:30 | (same session) audit + extension + Postman encoding | `testcases/audit_data.py`, `postman/src/*.cases.js`; I/AI disagreements are listed in §4 |
| 14 | Claude Code | 10:20–10:40 | (same session) execution, evidence, reports | `reports/local/*`, `evidence/screenshots/*`, `docs/*`, `testcases/*.xlsx` |

Timestamps of the generation steps: `ai-generation/timestamps.log`; commit history: `git_log.txt`.

## 4. Audit table — one row per artifact

### 4.1 Test cases (per-case detail in `testcases/FR05|FR10|FR18_testcases.md`)

| (1) Prompt + Tool | (2) AI Output | (3) Verdict | (4) Reasoning (ISTQB / spec) | (5) Student fix |
|---|---|---|---|---|
| Claude, 10:14 FR-05 step 3/4 | FR05-AI-10: whitespace search "is trimmed → returns all N products" | **INVALID** | ISTQB FL 4.0 §1.4: the expected result must be derived from the test basis; SRS FR-05 says nothing about trimming (AI's own step 1 listed it as a gap). | Oracle → 200 + JSON array + no SQL/stack text. |
| Claude FR-05 step 3 | FR05-AI-19: delete all products, expect `[]` | **INVALID** | Destructive on a shared SUT (breaks other cases and team-mates); EP partition "empty result" already covered by AI-07. | Dropped. |
| Claude FR-05 step 3 | FR05-AI-22 / AI-24 / AI-36 | **INVALID** | Oracles of FR-15/FR-12 (update isolation, `price > 0`, write protection) — outside FR-05; AI-36 step 1 would really delete a product. | Dropped (AI-25 keeps the non-destructive SEC-03 check). |
| Claude FR-05 step 2 | FR05-AI-02 schema (types only) | **INCOMPLETE** | HW06 §6.1 "response shape exactly matches the spec" → extra properties must be rejected. | JSON-schema with `additionalProperties:false`, integer ids. |
| Claude FR-05 step 3 | FR05-AI-16 XSS payloads without quotes | **INCOMPLETE** | Never reaches the HTML error branch; error guessing (ISTQB §4.4.1) should combine weaknesses. | + FR05-EXT-01 (found BUG-FR05-02). |
| Claude FR-10 step 3 | FR10-AI-06/09/10/11/12 expect exactly 401 / 403 | **INCOMPLETE** | Spec (SEC-02) only requires "a valid JWT"; RFC 9110 allows 401 or 403/404 (BOLA hiding). Over-specified oracle would report non-bugs. | Accept {401,403} or {403,404} + state unchanged. |
| Claude FR-10 step 3 | FR10-AI-40 parallel cancel vs ship | **INVALID** | Not executable deterministically in a sequential Newman run; concurrency not specified. | Dropped; noted as future work (k6/parallel runner). |
| Claude FR-10 step 4 | FR10-AI-07 three IDOR ids | **INVALID** | Redundant EP values (one representative per partition). | Dropped. |
| Claude FR-10 step 3 | FR10-AI-38 "no alert in admin UI" | **INCOMPLETE** | UI behaviour is not observable from an API test. | API part kept; UI part executed manually (FR18-EXT-01, found BUG-FR18-05). |
| Claude FR-18 step 3 | FR18-AI-33 "admin token whose exp has passed" | **INCOMPLETE** | Precondition unattainable: the SUT never issues `exp`. | Token crafted with the leaked secret and a past `exp`; SUT rejects it (pass). |
| Claude FR-18 step 4 | FR18-AI-20…24, 28, 29 | **VALID (merged)** | Identical request + oracle to FR10-AI-25…35. | Not re-executed; cross-referenced. |
| Claude FR-18 step 2 | FR18-AI-11 malformed id → exactly 400 | **INCOMPLETE** | 400 vs 404 not specified. | Accept 400/404 + no mass update. |

### 4.2 Other AI-generated artifacts

| Artifact | Verdict | Check performed / fix |
|---|---|---|
| Postman collection builder + `lib.prepareOrder` | INCOMPLETE → fixed | First version not re-runnable (fixtures accumulated → 4 false failures in a second run); added teardown of `QA05*` fixtures; verified two consecutive CI-mode runs = 0 failures. |
| JWT signer in Postman sandbox | INCOMPLETE → fixed | `const CryptoJS` clashed with the sandbox global (SyntaxError); renamed. |
| Generator `api_test_generator.py` | INCOMPLETE → fixed | Parser missed `?search=` on the next line, inline `{"status":…}` bodies and FR-12 admin auth for product/category writes; fixed and re-run (`generator/out/`). |
| Data-driven CSV (DD-09 `a`, max 5) | INVALID → fixed | Upper bound wrong once fixtures exist; changed to 200. |
| Bug report / issue bodies | VALID | Every bug re-executed live (`scripts/capture_evidence.py`) and confirmed in source code. |

### 4.3 Summary of AI accuracy (115 AI-generated test cases)

| Metric | Count | Percentage |
|---|---|---|
| Total AI-generated test cases audited | 115 | 100 % |
| VALID (accepted as-is, incl. 8 merged duplicates) | 93 | 80.9 % |
| INVALID (rejected or oracle replaced) | 7 | 6.1 % |
| INCOMPLETE (acceptable after edits) | 15 | 13.0 % |
| Bugs found by AI cases | 9 / 16 | 56 % |
| Bugs found only by student extensions / manual test | 7 / 16 | 44 % |

## 5. AI Critique (≈ 270 words)

The AI was strong at systematic coverage: given the spec in four separate steps it produced clean partitions, a complete 5×5 transition table and a long SQL-injection catalogue, and 81 % of its 115 cases were usable as written. Its weaknesses were of three kinds. **Wrong oracles:** where the spec was silent it filled the gap with a plausible guess and stated it as fact ("whitespace is trimmed", "invalid token → exactly 401"), although in step 1 it had itself listed these points as ambiguities; it did not carry its own analysis into later steps. **Scope and safety blindness:** it proposed deleting the whole catalogue and sending an unauthenticated DELETE on a shared SUT, and it drifted into neighbouring features (FR-15, FR-12) because their endpoints share a path. **Missing chains:** every case it wrote tests one weakness on one endpoint. It declared SEC-06 "not applicable" to orders, so it never tried *profile → role=admin → admin order API*; it tested wrong auth schemes only with invalid tokens; it never combined a quote with an HTML payload to reach the reflected-XSS error page; and black-box it could not find the hard-coded JWT secret. Seven of the sixteen bugs, including two critical ones, came only from my extensions. The causes are partly the prompt (I scoped each sub-agent to one API and told it not to read code), partly model behaviour (bias toward the listed requirements, English/ASCII test data, single-request oracles), and partly the API (undocumented error formats). The principle I take away: **use the AI for breadth, keep the oracle and the attacker's goal for myself** — every expected result must be traced back to the specification, every destructive step reviewed before it runs, and the most valuable tests are the cross-feature, multi-step ones that a single-endpoint prompt cannot see.

## 6. Privacy checklist ([AI-05])

- [x] No personal data of classmates entered into the AI (team names only as given in the assignment list; no e-mails).
- [x] Course materials were not pasted wholesale; the AI read the public SUT spec.
- [x] Every prompt and output is logged (`ai-generation/`, this report).
- [x] All AI-generated code was executed and tested.
- [x] AI Critique included.
- [ ] Student signature / oral-defense readiness — to be confirmed by the student.
