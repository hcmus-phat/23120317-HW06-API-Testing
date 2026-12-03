You are a senior API test designer. Read ONLY these two files:
- ai-generation/input/api_specification.md (API spec)
- ai-generation/input/requirements_srs.md (functional requirements FR-xx and security requirements SEC-01..SEC-07)

API under test: Pool B - FR-10 Order state machine
Endpoint(s): PUT /api/orders/:id/cancel (user cancels own order) together with the transitions of the FR-10 state machine (pending -> confirmed -> shipping -> delivered, cancel rules). Order creation via POST /api/checkout and admin transitions via PUT /api/admin/orders/:id/status may be used only as setup steps to reach a given state.
Scope note: Focus on the state machine: every valid and invalid transition, final states, who (user/admin) may cancel, cancel of another user's order.

STEP 1 of 4 - ANALYSIS ONLY, do not write test cases yet.
1. List every input of the endpoint(s): path params, query params, headers (Authorization), body fields. For each give type, valid/invalid equivalence partitions and boundary values.
2. List the roles/actors and preconditions (data state, order state, token) that influence the result.
3. List which SEC-01..SEC-07 requirements apply to this API and why.
4. Derive the expected response schema (fields, types) from the spec/SRS; mark what is NOT specified.
5. List ambiguities or gaps in the spec that a tester must resolve.
