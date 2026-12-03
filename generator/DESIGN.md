# AI-driven API test generator — design (G9.5 Create)

## Diagram (drawn by the student in draw.io)

![Generator architecture](diagram.png)

Solid arrows = main pipeline C1 → C8; dashed arrows = feedback loops (C5 → C3 audit findings become new rules, C8 → C5 a missed bug becomes an EXT case) and the prompt/response exchange with the LLM. Colours: blue = deterministic code, purple = AI, orange = human, green = execution.

## Components (boxes to draw)

| # | Component | Input | Output | Implementation |
|---|-----------|-------|--------|----------------|
| C1 | **Spec Parser** | `api_specification.md` | `Endpoint{method, path, auth, params[]}` | `parse_spec()` — regex over Markdown (endpoint lines, inline/fenced JSON bodies, `?query=`) |
| C2 | **Requirement Linker** | SRS (FR-xx, SEC-xx, FR-10 diagram) | rules attached to the endpoint (auth level from FR-12, state table, SEC list) | `classify()`, `VALID_TRANSITIONS`, auth rule in `parse_spec()` |
| C3 | **Technique engine** (rule-based) | Endpoint + rules | draft cases: EP/BVA per param kind, ST table, SEC catalogue, SCHEMA | `gen_cases()` with `PARTITIONS`, `SECURITY` tables |
| C4 | **LLM step chain** | spec + draft | extra cases the rules cannot know (business ambiguities, chained attacks) | `llm_extend()` — 4 prompts in ONE conversation: analysis → partitions/schema → state/security → consolidate |
| C5 | **Human audit gate** | all cases (verdict = UNREVIEWED) | VALID / INVALID / INCOMPLETE + fixes + own EXT cases | manual, in `testcases/*.md` |
| C6 | **Exporter** | audited cases | Markdown, JSON, `postman/src/*.cases.js` | `to_markdown()`, `to_postman_skeleton()` |
| C7 | **Runner** | collection + environment (+ CSV data) | Newman CLI / HTML / JUnit reports | `build_collection.js` + Newman (local + GitHub Actions) |
| C8 | **Feedback loop** | failed assertions | bug reports (GitHub Issues), `ci/known_bugs.txt` | manual triage |

Arrows: C1 → C2 → C3 → C4 → C5 → C6 → C7 → C8, plus C5 → C3 (audit findings become new rules,
e.g. "always test `shipping → canceled` for both user and admin") and C8 → C5 (a bug the AI missed
becomes an EXT case).

## Pseudocode

```text
function GENERATE_TESTS(specFile, srsFile, endpointName, prefix):
    endpoints ← PARSE_SPEC(read(specFile))                 # C1
    ep ← find e in endpoints where e.method+e.path = endpointName
    rules ← LINK_REQUIREMENTS(ep, read(srsFile))           # C2: auth level, SEC list, state table

    draft ← []                                             # C3
    for p in ep.params:
        for (label, value, expected) in PARTITIONS[p.kind]:
            draft.add(case(p, label, value, expected, technique="EP/BVA"))
    if ep changes order status:
        for src in STATES:
            for dst in targets(ep):
                ok ← (src,dst) ∈ VALID_TRANSITIONS and not (ep is user-cancel and src = shipping)
                draft.add(case("src→dst", expected = ok ? 200 : 400 + "state unchanged", technique="ST"))
    for sec in SECURITY_CATALOGUE where applies(sec, ep.auth, ep.params):
        draft.add(case(sec, technique="SEC"))
    draft.add(case("schema", technique="SCHEMA"))

    conversation ← [spec]                                  # C4 (optional)
    for step in [ANALYSE, PARTITIONS_SCHEMA, STATE_SECURITY, CONSOLIDATE]:
        conversation.add(prompt(step, ep, draft))
        answer ← LLM(conversation);  conversation.add(answer);  LOG(step, prompt, answer)
    cases ← MERGE_DEDUP(draft, parse_table(answer)), all with verdict = UNREVIEWED

    for c in cases:                                        # C5 human gate
        c.verdict, c.fix ← HUMAN_REVIEW(c, spec, srs)
    cases ← cases ∪ HUMAN_EXTENSIONS(prefix)               # >= 5 EXT cases
    require all c.verdict ≠ UNREVIEWED

    EXPORT(cases → markdown, json, postman cases.js)       # C6
    report ← NEWMAN_RUN(collection, env, header X-Student-Id) # C7
    for f in report.failures: TRIAGE(f) → bug issue | test fix  # C8
    return cases, report
```

## Design decisions (made by the student)
1. **Rules first, LLM second** — the deterministic draft guarantees every parameter and every
   state pair is covered; the LLM is used for what rules cannot know (ambiguities, chained attacks).
2. **Black-box LLM** — the LLM sees only spec + SRS, so the oracle is the specification, not the code.
3. **Mandatory human gate** — cases stay UNREVIEWED until audited; nothing is exported unreviewed.
4. **Oracle = spec, not observation** — a mismatch with the running SUT becomes a bug candidate.
5. **State setup via valid transitions only** — `prepareOrder(state)` in `postman/src/lib.js`.
