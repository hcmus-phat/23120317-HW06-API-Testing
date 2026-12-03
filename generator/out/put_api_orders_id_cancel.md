# Generated cases: PUT /api/orders/:id/cancel

| ID | Title | Technique | Request | Expected | Assertions | Ref | Verdict |
|---|---|---|---|---|---|---|---|
| FR10-GEN-01 | id (path): valid existing id | EP/BVA | `{"path": {"id": "{{id}}"}}` | 200 | status 200; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-02 | id (path): non-existent id | EP/BVA | `{"path": {"id": 999999}}` | 404 | status 404; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-03 | id (path): zero | EP/BVA | `{"path": {"id": 0}}` | 404 | status 404; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-04 | id (path): negative | EP/BVA | `{"path": {"id": -1}}` | 400/404 | status 400/404; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-05 | id (path): non-numeric | EP/BVA | `{"path": {"id": "abc"}}` | 400/404 | status 400/404; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-06 | id (path): decimal | EP/BVA | `{"path": {"id": "1.5"}}` | 400/404 | status 400/404; JSON body; no 5xx | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
| FR10-GEN-07 | pending -> canceled | ST | `{"precondition": "order in pending", "body": {"status": "canceled"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR10-GEN-08 | confirmed -> canceled | ST | `{"precondition": "order in confirmed", "body": {"status": "canceled"}}` | 200 | status changed | FR-10 | UNREVIEWED |
| FR10-GEN-09 | shipping -> canceled | ST | `{"precondition": "order in shipping", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR10-GEN-10 | delivered -> canceled | ST | `{"precondition": "order in delivered", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR10-GEN-11 | canceled -> canceled | ST | `{"precondition": "order in canceled", "body": {"status": "canceled"}}` | 400 | error + status unchanged | FR-10 | UNREVIEWED |
| FR10-GEN-12 | no Authorization header | SEC | `{"Authorization": null}` | 401 | SEC-02: 401 | SEC-02 | UNREVIEWED |
| FR10-GEN-13 | malformed token | SEC | `{"Authorization": "Bearer abc"}` | 401/403 | SEC-02: 401/403 | SEC-02 | UNREVIEWED |
| FR10-GEN-14 | non-Bearer scheme | SEC | `{"Authorization": "Basic {{token}}"}` | 401 | SEC-02: 401 | SEC-02 | UNREVIEWED |
| FR10-GEN-15 | role escalation via PUT /api/users/me then admin call | SEC | `{}` | 403 | SEC-06: 403 | SEC-06 | UNREVIEWED |
| FR10-GEN-16 | other user's resource id | SEC | `{"Authorization": "Bearer {{user2Token}}"}` | 403/404 and unchanged | IDOR: 403/404 and unchanged | IDOR | UNREVIEWED |
| FR10-GEN-17 | response matches schema | SCHEMA | `{}` | 200 | Content-Type application/json; body validates against JSON schema | 4. Giỏ hàng & Đơn hàng (Cart & Orders) | UNREVIEWED |
