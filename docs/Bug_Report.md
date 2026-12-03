# Bug Report - HW06 API Testing

Student: Nguyễn Đức Phát - 23120317. Environment: EShop backend `ttbhanh/eshop-sut` (commit 85af3ba), Node 22, Windows 11, http://localhost:3000 (host VICTUS16). Every request carries `X-Student-Id: 23120317`.

Group issue tracker: https://github.com/KTPM2026/HW06/issues (template `.github/ISSUE_TEMPLATE/bug_report.md`).

## Summary

| Bug | Severity | FR | SEC | Found by | Title | GitHub issue |
|---|---|---|---|---|---|---|
| BUG-FR05-01 | Critical | FR-05 | SEC-05, SEC-01 | AI + EXT | SQL injection in GET /api/products?search= exposes the users table (plaintext passwords) | https://github.com/KTPM2026/HW06/issues/25 |
| BUG-FR05-02 | High | FR-05 | SEC-04, SEC-05 | AI + EXT | GET /api/products?search= returns 500 text/html with raw SQLite error and reflects the payload (reflected XSS) | https://github.com/KTPM2026/HW06/issues/26 |
| BUG-FR05-03 | Low | FR-05 | - | AI | Search does not escape LIKE wildcards: search=% or _ returns every product | https://github.com/KTPM2026/HW06/issues/27 |
| BUG-FR05-04 | Critical | FR-05 / FR-12 | SEC-02, SEC-03 | AI | POST /api/products has no authentication/role check: any user (even anonymous) adds products to the public catalogue | https://github.com/KTPM2026/HW06/issues/28 |
| BUG-FR10-01 | High | FR-10 | - | AI | User can cancel an order that is already in 'shipping' (PUT /api/orders/:id/cancel) | https://github.com/KTPM2026/HW06/issues/29 |
| BUG-FR10-02 | High | FR-10 / FR-18 | - | AI | Final state violated: admin can move a 'canceled' order to 'delivered' | https://github.com/KTPM2026/HW06/issues/30 |
| BUG-FR10-03 | Medium | FR-10 / FR-19 | SEC-02 | AI | JWT of a deleted user is still accepted: deleted user can still cancel orders | https://github.com/KTPM2026/HW06/issues/31 |
| BUG-FR10-04 | Critical | FR-10 / FR-18 | SEC-06, SEC-03 | EXT | Privilege escalation: PUT /api/users/me accepts role=admin, giving full control of every order | https://github.com/KTPM2026/HW06/issues/32 |
| BUG-FR10-05 | Medium | FR-10 / FR-02 | SEC-02 | EXT | Login JWT has no expiry (no exp claim) - stolen tokens work forever | https://github.com/KTPM2026/HW06/issues/33 |
| BUG-FR10-06 | Low | FR-10 | - | EXT | Order id is not validated: '0<id>' (leading zero) addresses order <id> | https://github.com/KTPM2026/HW06/issues/34 |
| BUG-FR18-01 | Critical | FR-18 / FR-12 | SEC-03 | AI | Admin order APIs check only that a token exists, not role=admin: any user lists all orders and changes any order's status | https://github.com/KTPM2026/HW06/issues/35 |
| BUG-FR18-02 | Medium | FR-18 | SEC-05 (info disclosure) | AI + EXT | PUT /api/admin/orders/:id/status: missing/malformed JSON body gives HTML error with stack trace and absolute server paths (500 TypeError) | https://github.com/KTPM2026/HW06/issues/36 |
| BUG-FR18-03 | Critical | FR-18 / FR-12 | SEC-02, SEC-03 | EXT | JWT signing secret is hard-coded in the public repository: anyone can forge an admin token | https://github.com/KTPM2026/HW06/issues/37 |
| BUG-FR18-04 | Low | FR-18 | SEC-02 | EXT | Authorization scheme is not checked: 'Basic <JWT>' is accepted as if it were Bearer | https://github.com/KTPM2026/HW06/issues/38 |
| BUG-FR18-05 | High | FR-18 | SEC-04 | EXT (manual) | Stored XSS in Web Admin > Đơn hàng: shipping_address rendered with dangerouslySetInnerHTML | https://github.com/KTPM2026/HW06/issues/39 |
| BUG-FR05-05 | Low | FR-05 / FR-21 | - | EXT | Search is case-insensitive only for ASCII: 'BÀN PHÍM' does not find 'Bàn phím cơ Keychron Q1' | https://github.com/KTPM2026/HW06/issues/40 |

Severity count: Critical 5, High 4, Low 4, Medium 3 - total **16**.
Bugs found only by the student's extension cases (AI missed): BUG-FR10-04, BUG-FR10-05, BUG-FR10-06, BUG-FR18-03, BUG-FR18-04, BUG-FR18-05, BUG-FR05-05.

## BUG-FR05-01 - SQL injection in GET /api/products?search= exposes the users table (plaintext passwords)

- **Severity:** Critical | **Requirement:** FR-05 | **Security req.:** SEC-05, SEC-01 | **Found by:** AI + EXT
- **Endpoint:** `GET /api/products?search=`
- **Test cases:** FR05-AI-27..31, FR05-EXT-02, FR05-EXT-03
- **Steps:** `GET /api/products?search=x' UNION SELECT id,email,password,role,name,id FROM users--`
- **Expected:** Keyword treated as literal text (parameterized query): 200 []
- **Actual:** 200 with rows {name:'admin@eshop.com', price:'Admin123!', description:'admin'} - e-mails, plaintext passwords and roles of all users
- **Root cause (white-box confirmation):** server.js builds `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'` by string concatenation
- **Related team issue:** #5 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/25

![BUG-FR05-01](../evidence/screenshots/BUG-FR05-01.png)

## BUG-FR05-02 - GET /api/products?search= returns 500 text/html with raw SQLite error and reflects the payload (reflected XSS)

- **Severity:** High | **Requirement:** FR-05 | **Security req.:** SEC-04, SEC-05 | **Found by:** AI + EXT
- **Endpoint:** `GET /api/products?search=`
- **Test cases:** FR05-AI-32, FR05-EXT-01
- **Steps:** `GET /api/products?search=x' '<img src=x onerror=alert(1)>`
- **Expected:** Never 5xx for user input; JSON body; payload not reflected
- **Actual:** 500, Content-Type text/html, body <h1>Database Error</h1><p>SQLITE_ERROR: near "'<img src=x onerror=alert(1)>%'": syntax error</p>; frontend Home.jsx renders it with dangerouslySetInnerHTML
- **Root cause (white-box confirmation):** error handler returns `<h1>Database Error</h1><p>${err.message}</p>` with res.send
- **Related team issue:** #5 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/26

![BUG-FR05-02](../evidence/screenshots/BUG-FR05-02.png)

## BUG-FR05-03 - Search does not escape LIKE wildcards: search=% or _ returns every product

- **Severity:** Low | **Requirement:** FR-05 | **Security req.:** - | **Found by:** AI
- **Endpoint:** `GET /api/products?search=`
- **Test cases:** FR05-AI-15
- **Steps:** `GET /api/products?search=%25`
- **Expected:** 200 [] (no product name contains '%')
- **Actual:** 200 with all products
- **Root cause (white-box confirmation):** LIKE pattern not escaped
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/27

![BUG-FR05-03](../evidence/screenshots/BUG-FR05-03.png)

## BUG-FR05-04 - POST /api/products has no authentication/role check: any user (even anonymous) adds products to the public catalogue

- **Severity:** Critical | **Requirement:** FR-05 / FR-12 | **Security req.:** SEC-02, SEC-03 | **Found by:** AI
- **Endpoint:** `POST /api/products`
- **Test cases:** FR05-AI-25
- **Steps:** `POST /api/products with a normal user token, body {name:'QA05_HACK',price:1000,category_id:1}; then GET /api/products?search=QA05_HACK`
- **Expected:** 403; product not listed
- **Actual:** 200 {message:'Product created'}; QA05_HACK appears in search
- **Root cause (white-box confirmation):** route has no authenticateToken / admin middleware
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/28

![BUG-FR05-04](../evidence/screenshots/BUG-FR05-04.png)

## BUG-FR10-01 - User can cancel an order that is already in 'shipping' (PUT /api/orders/:id/cancel)

- **Severity:** High | **Requirement:** FR-10 | **Security req.:** - | **Found by:** AI
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Test cases:** FR10-AI-03, FR10-AI-35, FR10-EXT-02
- **Steps:** `Order -> confirmed -> shipping (admin); user PUT /api/orders/{id}/cancel`
- **Expected:** 400, status stays shipping (FR-10, FR-20)
- **Actual:** 200 'Order canceled successfully', status canceled
- **Root cause (white-box confirmation):** check is `status === 'delivered' || status === 'canceled'` instead of allowing only pending/confirmed
- **Related team issue:** #13 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/29

![BUG-FR10-01](../evidence/screenshots/BUG-FR10-01.png)

## BUG-FR10-02 - Final state violated: admin can move a 'canceled' order to 'delivered'

- **Severity:** High | **Requirement:** FR-10 / FR-18 | **Security req.:** - | **Found by:** AI
- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Test cases:** FR10-AI-31, FR18-AI-26, FR10-EXT-02
- **Steps:** `Cancel an order; admin PUT /api/admin/orders/{id}/status {status:'delivered'}`
- **Expected:** 400 (canceled is final)
- **Actual:** 200 'Order status updated', status delivered (counts in revenue FR-13)
- **Root cause (white-box confirmation):** extra rule `if (currentStatus === 'canceled' && status === 'delivered') isValidTransition = true`
- **Related team issue:** #14 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/30

![BUG-FR10-02](../evidence/screenshots/BUG-FR10-02.png)

## BUG-FR10-03 - JWT of a deleted user is still accepted: deleted user can still cancel orders

- **Severity:** Medium | **Requirement:** FR-10 / FR-19 | **Security req.:** SEC-02 | **Found by:** AI
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Test cases:** FR10-AI-13
- **Steps:** `Register+login user C, checkout, admin DELETE /api/admin/users/{C}; C calls PUT /api/orders/{id}/cancel`
- **Expected:** 401/403
- **Actual:** 200, order canceled
- **Root cause (white-box confirmation):** authenticateToken only verifies the signature, never checks the user still exists
- **Related team issue:** #10 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/31

![BUG-FR10-03](../evidence/screenshots/BUG-FR10-03.png)

## BUG-FR10-04 - Privilege escalation: PUT /api/users/me accepts role=admin, giving full control of every order

- **Severity:** Critical | **Requirement:** FR-10 / FR-18 | **Security req.:** SEC-06, SEC-03 | **Found by:** EXT
- **Endpoint:** `PUT /api/users/me -> /api/admin/orders*`
- **Test cases:** FR10-EXT-01, FR18-EXT-04
- **Steps:** `Register, login, PUT /api/users/me {name:'x',role:'admin'}, login again, PUT /api/admin/orders/{id}/status {status:'confirmed'} / GET /api/admin/orders`
- **Expected:** role ignored (SEC-06) -> 403
- **Actual:** 200: new token has role admin; user confirms own order and reads all orders
- **Root cause (white-box confirmation):** profile update appends `role = ?` when role is present in the body
- **Related team issue:** #12, #18 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/32

![BUG-FR10-04](../evidence/screenshots/BUG-FR10-04.png)

## BUG-FR10-05 - Login JWT has no expiry (no exp claim) - stolen tokens work forever

- **Severity:** Medium | **Requirement:** FR-10 / FR-02 | **Security req.:** SEC-02 | **Found by:** EXT
- **Endpoint:** `POST /api/login`
- **Test cases:** FR10-EXT-05
- **Steps:** `POST /api/login, base64-decode the token payload`
- **Expected:** payload contains exp
- **Actual:** payload {id, role, iat} only
- **Root cause (white-box confirmation):** jwt.sign(...) without expiresIn
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/33

![BUG-FR10-05](../evidence/screenshots/BUG-FR10-05.png)

## BUG-FR10-06 - Order id is not validated: '0<id>' (leading zero) addresses order <id>

- **Severity:** Low | **Requirement:** FR-10 | **Security req.:** - | **Found by:** EXT
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Test cases:** FR10-EXT-03
- **Steps:** `PUT /api/orders/0{id}/cancel for an own pending order`
- **Expected:** 400/404, order unchanged
- **Actual:** 200, order {id} canceled
- **Root cause (white-box confirmation):** :id passed as text to SQLite, integer affinity converts '012' to 12
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/34

![BUG-FR10-06](../evidence/screenshots/BUG-FR10-06.png)

## BUG-FR18-01 - Admin order APIs check only that a token exists, not role=admin: any user lists all orders and changes any order's status

- **Severity:** Critical | **Requirement:** FR-18 / FR-12 | **Security req.:** SEC-03 | **Found by:** AI
- **Endpoint:** `GET /api/admin/orders, PUT /api/admin/orders/:id/status`
- **Test cases:** FR18-AI-05, FR18-AI-34, FR18-AI-35, FR10-AI-20
- **Steps:** `Login as test@eshop.com; GET /api/admin/orders; PUT /api/admin/orders/{other user's order}/status {status:'canceled'}`
- **Expected:** 403
- **Actual:** 200 with every order (addresses, amounts, names); other user's order canceled
- **Root cause (white-box confirmation):** routes use authenticateToken only, no role check
- **Related team issue:** #11 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/35

![BUG-FR18-01](../evidence/screenshots/BUG-FR18-01.png)

## BUG-FR18-02 - PUT /api/admin/orders/:id/status: missing/malformed JSON body gives HTML error with stack trace and absolute server paths (500 TypeError)

- **Severity:** Medium | **Requirement:** FR-18 | **Security req.:** SEC-05 (info disclosure) | **Found by:** AI + EXT
- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Test cases:** FR18-AI-16, FR18-AI-38, FR18-EXT-02
- **Steps:** `PUT /api/admin/orders/1/status with admin token and no body / no Content-Type`
- **Expected:** 400 JSON {error}
- **Actual:** 500 text/html: TypeError: Cannot destructure property 'status' of 'req.body' as it is undefined. at D:\...\backend\server.js:526:11 ...
- **Root cause (white-box confirmation):** no body validation, Express default error handler in development mode
- **Related team issue:** #22 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/36

![BUG-FR18-02](../evidence/screenshots/BUG-FR18-02.png)

## BUG-FR18-03 - JWT signing secret is hard-coded in the public repository: anyone can forge an admin token

- **Severity:** Critical | **Requirement:** FR-18 / FR-12 | **Security req.:** SEC-02, SEC-03 | **Found by:** EXT
- **Endpoint:** `all authenticated APIs (shown on GET /api/admin/orders)`
- **Test cases:** FR18-EXT-03
- **Steps:** `Sign {id:424242, role:'admin'} with HS256 and 'super_secret_key_that_should_not_be_here'; GET /api/admin/orders with it`
- **Expected:** 401/403
- **Actual:** 200 with all orders (user id 424242 does not even exist)
- **Root cause (white-box confirmation):** const SECRET_KEY = 'super_secret_key_that_should_not_be_here' in server.js (CWE-798)
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/37

![BUG-FR18-03](../evidence/screenshots/BUG-FR18-03.png)

## BUG-FR18-04 - Authorization scheme is not checked: 'Basic <JWT>' is accepted as if it were Bearer

- **Severity:** Low | **Requirement:** FR-18 | **Security req.:** SEC-02 | **Found by:** EXT
- **Endpoint:** `GET /api/admin/orders`
- **Test cases:** FR18-EXT-05
- **Steps:** `GET /api/admin/orders with header Authorization: Basic <admin JWT>`
- **Expected:** 401
- **Actual:** 200 with all orders
- **Root cause (white-box confirmation):** authenticateToken takes split(' ')[1] without checking the scheme
- **Related team issue:** #9 | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/38

![BUG-FR18-04](../evidence/screenshots/BUG-FR18-04.png)

## BUG-FR18-05 - Stored XSS in Web Admin > Đơn hàng: shipping_address rendered with dangerouslySetInnerHTML

- **Severity:** High | **Requirement:** FR-18 | **Security req.:** SEC-04 | **Found by:** EXT (manual)
- **Endpoint:** `POST /api/checkout -> Web Admin orders page`
- **Test cases:** FR18-EXT-01 (manual), FR18-AI-36
- **Steps:** `User checkout with shipping_address <img src=x onerror="document.title='XSS-23120317'">; admin opens Đơn hàng tab`
- **Expected:** Address shown as plain text (FR-18 'hiển thị an toàn')
- **Actual:** Script executes in the admin's browser (title changed)
- **Root cause (white-box confirmation):** frontend-admin/src/App.jsx: <td dangerouslySetInnerHTML={{__html: o.shipping_address}}>
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/39

![BUG-FR18-05](../evidence/screenshots/BUG-FR18-05_admin_stored_xss.png)

## BUG-FR05-05 - Search is case-insensitive only for ASCII: 'BÀN PHÍM' does not find 'Bàn phím cơ Keychron Q1'

- **Severity:** Low | **Requirement:** FR-05 / FR-21 | **Security req.:** - | **Found by:** EXT
- **Endpoint:** `GET /api/products?search=`
- **Test cases:** FR05-EXT-04
- **Steps:** `GET /api/products?search=BÀN PHÍM`
- **Expected:** Same behaviour as IPHONE -> iPhone
- **Actual:** 200 []
- **Root cause (white-box confirmation):** SQLite LIKE folds case for ASCII only
- **Related team issue:** - | **GitHub issue:** https://github.com/KTPM2026/HW06/issues/40

![BUG-FR05-05](../evidence/screenshots/BUG-FR05-05.png)

## GitHub Issues page

All 16 issues: https://github.com/KTPM2026/HW06/issues?q=is%3Aissue+author%3Ahcmus-phat — page screenshots in `evidence/issues/<BUG>_issue.png`.

![issue list](../evidence/issues/_issue_list.png)

## Observations (not filed)

- **FR05-EXT-05**: GET /api/products/2 returns price as string while the list returns a number - already reported by a team-mate as #1 (FR-06).
- **FR05-EXT-06**: X-Powered-By: Express header discloses the framework (hardening, not in SEC-01..07).
- **FR10-AI-33**: Spec ambiguity: FR-10 text 'chỉ Admin mới có thể thao tác' vs diagram without shipping->canceled. SUT follows the diagram (400); test uses the diagram.
