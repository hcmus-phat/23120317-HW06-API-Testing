# AI generation log (raw, un-audited)

Each API was generated in **4 guided steps** (not one generic prompt). For every step the
prompt is stored as `stepN_prompt.md` and the AI's verbatim answer as `stepN_output.md`.

| Step | Purpose |
|------|---------|
| 1 | Analyse the spec: endpoints, parameters, roles, preconditions, SEC-xx that apply, ambiguities. No test cases yet. |
| 2 | Domain partitions (EP/BVA) on every parameter + schema-validation cases. |
| 3 | State-transition cases (FR-10 diagram / cancel rules) + security cases (SEC-01..SEC-07). |
| 4 | Consolidate: de-duplicate, renumber, fixed table format, >= 35 cases. |

Generator AI: Claude (sub-agent spawned from Claude Code, model Opus 5.5), given **only** `input/api_specification.md`
and `input/requirements_srs.md` (black-box: no access to SUT source code and no execution).
Audit (VALID / INVALID / INCOMPLETE) is done afterwards in `../testcases/` against the spec and the real SUT run.
