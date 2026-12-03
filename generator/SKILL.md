---
name: eshop-api-test-generator
description: Generate, audit and run API test cases for one EShop SUT endpoint from api_specification.md + SRS, step by step (analysis -> EP/BVA + schema -> state transitions + security -> consolidate), then hand the cases to a human audit before exporting them to a Postman collection and running Newman. Use when asked to "generate API tests for <endpoint>" on the EShop SUT or a spec with the same Markdown format.
---

# EShop API test generator (HW06 Agent Skill)

## Inputs
- `SPEC` - path to `api_specification.md` (endpoint list, bodies)
- `SRS` - path to the requirements file (FR-xx, SEC-01..SEC-07, FR-10 state diagram)
- `ENDPOINT` - e.g. `GET /api/products`, `PUT /api/admin/orders/:id/status`
- `PREFIX` - test-case id prefix, e.g. `FR05`

## Procedure (do every step; never collapse them into one prompt)

1. **Parse + rule-based draft (deterministic).**
   `python generator/api_test_generator.py --spec SPEC --endpoint "ENDPOINT" --prefix PREFIX --out generator/out`
   This gives EP/BVA rows for every parameter, the FR-10 transition table (if the endpoint
   changes order status) and the SEC catalogue rows that apply to the endpoint's auth level.

2. **Step 1 - analysis prompt.** Ask the LLM (black-box: spec + SRS only, no source code) to list
   inputs, partitions, roles, preconditions, applicable SEC-xx, expected schema and spec
   ambiguities. Save the prompt as `ai-generation/PREFIX/step1_prompt.md` and the verbatim answer as
   `step1_output.md`.

3. **Step 2 - partitions + schema.** Give the LLM the step-1 analysis and the rule-based draft;
   ask for EP/BVA cases on every input and schema cases. Save prompt/output as step2.

4. **Step 3 - state transitions + security.** Ask for FR-10 transitions (valid, invalid, final
   states, who may cancel) and SEC-01..07 cases (SQLi, XSS reflection, IDOR, missing/forged token,
   role escalation, error-disclosure). Save as step3.

5. **Step 4 - consolidate** to >= 35 cases in the fixed table format. Save as step4.

6. **Human audit gate (mandatory).** For each case the student sets VALID / INVALID / INCOMPLETE
   with a reason that cites the SRS/spec, fixes it, and adds >= 5 own cases (`PREFIX-EXT-xx`).
   Do not export UNREVIEWED cases.

7. **Export + run.** Write the audited cases into `postman/src/NN_PREFIX.cases.js`, then
   `node postman/build_collection.js` and
   `newman run postman/HW06_23120317.postman_collection.json -e postman/local.postman_environment.json -r cli,htmlextra`.
   Every request carries `X-Student-Id` via the collection pre-request script.

8. **Log.** Append tool, timestamp, prompt and output of every LLM call to `docs/AI_Audit_Report.md`.

## Guard-rails
- Expected results come from the SPEC/SRS, never from observed SUT behaviour; a mismatch is a bug
  candidate, not a reason to change the oracle.
- Mark spec ambiguities explicitly (e.g. admin cancel from `shipping`) instead of guessing silently.
- Security cases must be non-destructive (no DROP/DELETE payloads that change shared data).
