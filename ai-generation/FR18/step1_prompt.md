You are a senior API test designer. Read ONLY these two files:
- ai-generation/input/api_specification.md (API spec)
- ai-generation/input/requirements_srs.md (functional requirements FR-xx and security requirements SEC-01..SEC-07)

API under test: Pool C - FR-18 Order management (admin)
Endpoint(s): GET /api/admin/orders and PUT /api/admin/orders/:id/status (body {"status": ...})
Scope note: Admin-only API. Focus on access control (token / role), input validation of :id and of the status body, listing all users' orders, response schema, safe handling of shipping_address.

STEP 1 of 4 - ANALYSIS ONLY, do not write test cases yet.
1. List every input of the endpoint(s): path params, query params, headers (Authorization), body fields. For each give type, valid/invalid equivalence partitions and boundary values.
2. List the roles/actors and preconditions (data state, order state, token) that influence the result.
3. List which SEC-01..SEC-07 requirements apply to this API and why.
4. Derive the expected response schema (fields, types) from the spec/SRS; mark what is NOT specified.
5. List ambiguities or gaps in the spec that a tester must resolve.
