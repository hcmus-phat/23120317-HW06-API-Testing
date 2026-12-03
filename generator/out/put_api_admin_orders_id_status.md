# Generated cases: PUT /api/admin/orders/:id/status

| ID | Title | Technique | Request | Expected | Assertions | Ref | Verdict |
|---|---|---|---|---|---|---|---|
| FR18-GEN-01 | id (path): valid existing id | EP/BVA | `{"path": {"id": "{{id}}"}}` | 200 | status 200; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-02 | id (path): non-existent id | EP/BVA | `{"path": {"id": 999999}}` | 404 | status 404; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-03 | id (path): zero | EP/BVA | `{"path": {"id": 0}}` | 404 | status 404; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-04 | id (path): negative | EP/BVA | `{"path": {"id": -1}}` | 400/404 | status 400/404; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-05 | id (path): non-numeric | EP/BVA | `{"path": {"id": "abc"}}` | 400/404 | status 400/404; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-06 | id (path): decimal | EP/BVA | `{"path": {"id": "1.5"}}` | 400/404 | status 400/404; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-07 | status (body): each allowed value | EP/BVA | `{"body": {"status": "{{each}}"}}` | per state table | status per state table; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-08 | status (body): unknown value | EP/BVA | `{"body": {"status": "foo"}}` | 400 | status 400; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-09 | status (body): wrong case | EP/BVA | `{"body": {"status": "CONFIRMED"}}` | 400 | status 400; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-10 | status (body): empty | EP/BVA | `{"body": {"status": ""}}` | 400 | status 400; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-11 | status (body): missing | EP/BVA | `{"body": {"status": null}}` | 400 | status 400; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-12 | status (body): wrong type | EP/BVA | `{"body": {"status": ["confirmed"]}}` | 400 | status 400; JSON body; no 5xx | 6. API Dành cho Admin | UNREVIEWED |
| FR18-GEN-13 | pending -> pending | ST | `{"precondition": "order in pending", "body": {"status": "pending"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-14 | pending -> confirmed | ST | `{"precondition": "order in pending", "body": {"status": "confirmed"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR18-GEN-15 | pending -> shipping | ST | `{"precondition": "order in pending", "body": {"status": "shipping"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-16 | pending -> delivered | ST | `{"precondition": "order in pending", "body": {"status": "delivered"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-17 | pending -> canceled | ST | `{"precondition": "order in pending", "body": {"status": "canceled"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR18-GEN-18 | confirmed -> pending | ST | `{"precondition": "order in confirmed", "body": {"status": "pending"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-19 | confirmed -> confirmed | ST | `{"precondition": "order in confirmed", "body": {"status": "confirmed"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-20 | confirmed -> shipping | ST | `{"precondition": "order in confirmed", "body": {"status": "shipping"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR18-GEN-21 | confirmed -> delivered | ST | `{"precondition": "order in confirmed", "body": {"status": "delivered"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-22 | confirmed -> canceled | ST | `{"precondition": "order in confirmed", "body": {"status": "canceled"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR18-GEN-23 | shipping -> pending | ST | `{"precondition": "order in shipping", "body": {"status": "pending"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-24 | shipping -> confirmed | ST | `{"precondition": "order in shipping", "body": {"status": "confirmed"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-25 | shipping -> shipping | ST | `{"precondition": "order in shipping", "body": {"status": "shipping"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-26 | shipping -> delivered | ST | `{"precondition": "order in shipping", "body": {"status": "delivered"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR18-GEN-27 | shipping -> canceled | ST | `{"precondition": "order in shipping", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-28 | delivered -> pending | ST | `{"precondition": "order in delivered", "body": {"status": "pending"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-29 | delivered -> confirmed | ST | `{"precondition": "order in delivered", "body": {"status": "confirmed"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-30 | delivered -> shipping | ST | `{"precondition": "order in delivered", "body": {"status": "shipping"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-31 | delivered -> delivered | ST | `{"precondition": "order in delivered", "body": {"status": "delivered"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-32 | delivered -> canceled | ST | `{"precondition": "order in delivered", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-33 | canceled -> pending | ST | `{"precondition": "order in canceled", "body": {"status": "pending"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-34 | canceled -> confirmed | ST | `{"precondition": "order in canceled", "body": {"status": "confirmed"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-35 | canceled -> shipping | ST | `{"precondition": "order in canceled", "body": {"status": "shipping"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-36 | canceled -> delivered | ST | `{"precondition": "order in canceled", "body": {"status": "delivered"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-37 | canceled -> canceled | ST | `{"precondition": "order in canceled", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR18-GEN-38 | no Authorization header | SEC | `{"Authorization": null}` | 401 | SEC-02: 401 | SEC-02 | UNREVIEWED |
| FR18-GEN-39 | malformed token | SEC | `{"Authorization": "Bearer abc"}` | 401/403 | SEC-02: 401/403 | SEC-02 | UNREVIEWED |
| FR18-GEN-40 | non-Bearer scheme | SEC | `{"Authorization": "Basic {{token}}"}` | 401 | SEC-02: 401 | SEC-02 | UNREVIEWED |
| FR18-GEN-41 | valid USER token on admin API | SEC | `{"Authorization": "Bearer {{userToken}}"}` | 403 | SEC-03: 403 | SEC-03 | UNREVIEWED |
| FR18-GEN-42 | token signed with guessed/leaked secret | SEC | `{"Authorization": "Bearer {{forged}}"}` | 401/403 | SEC-03: 401/403 | SEC-03 | UNREVIEWED |
| FR18-GEN-43 | role escalation via PUT /api/users/me then admin call | SEC | `{}` | 403 | SEC-06: 403 | SEC-06 | UNREVIEWED |
| FR18-GEN-44 | other user's resource id | SEC | `{"Authorization": "Bearer {{user2Token}}"}` | 403/404 and unchanged | IDOR: 403/404 and unchanged | IDOR | UNREVIEWED |
| FR18-GEN-45 | response matches schema | SCHEMA | `{}` | 200 | Content-Type application/json; body validates against JSON schema | 6. API Dành cho Admin | UNREVIEWED |
