# Generated cases: GET /api/products

| ID | Title | Technique | Request | Expected | Assertions | Ref | Verdict |
|---|---|---|---|---|---|---|---|
| FR05-GEN-01 | search (query): absent | EP/BVA | `{"query": {"search": null}}` | 200 all | status 200 all; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-02 | search (query): empty | EP/BVA | `{"query": {"search": ""}}` | 200 all | status 200 all; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-03 | search (query): exact match | EP/BVA | `{"query": {"search": "{{known}}"}}` | 200 >=1 | status 200 >=1; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-04 | search (query): partial, other case | EP/BVA | `{"query": {"search": "{{known_lower_part}}"}}` | 200 >=1 | status 200 >=1; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-05 | search (query): no match | EP/BVA | `{"query": {"search": "zzz_no_match"}}` | 200 [] | status 200 []; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-06 | search (query): 1 char | EP/BVA | `{"query": {"search": "a"}}` | 200 | status 200; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-07 | search (query): very long 5000 | EP/BVA | `{"query": {"search": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa..."}}` | 200 [] | status 200 []; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-08 | search (query): LIKE wildcard % | EP/BVA | `{"query": {"search": "%"}}` | 200 literal | status 200 literal; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-09 | search (query): unicode | EP/BVA | `{"query": {"search": "Điện"}}` | 200 | status 200; JSON body; no 5xx | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
| FR05-GEN-10 | SQL injection tautology in text input | SEC | `{"payload": "' OR '1'='1"}` | 200 [] / 400, never 500 | SEC-05: 200 [] / 400, never 500 | SEC-05 | UNREVIEWED |
| FR05-GEN-11 | UNION SELECT from users | SEC | `{"payload": "x' UNION SELECT ... FROM users--"}` | no user columns leak | SEC-05: no user columns leak | SEC-05 | UNREVIEWED |
| FR05-GEN-12 | HTML/script payload reflected | SEC | `{"payload": "<script>alert(1)</script>"}` | JSON, never text/html | SEC-04: JSON, never text/html | SEC-04 | UNREVIEWED |
| FR05-GEN-13 | response matches schema | SCHEMA | `{}` | 200 | Content-Type application/json; body validates against JSON schema | 3. Sản phẩm (Products) & Danh mục (Categories) | UNREVIEWED |
