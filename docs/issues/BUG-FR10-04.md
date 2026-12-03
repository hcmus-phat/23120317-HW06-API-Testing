## Mô tả lỗi
Privilege escalation: PUT /api/users/me accepts role=admin, giving full control of every order.

- **Severity:** Critical
- **Requirement:** FR-10 / FR-18 | **Security:** SEC-06, SEC-03
- **Endpoint:** `PUT /api/users/me -> /api/admin/orders*`
- **Related test cases:** FR10-EXT-01, FR18-EXT-04 (found by: EXT)
- **Root cause (code):** profile update appends `role = ?` when role is present in the body
- **Related issue:** #12, #18

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Register, login, PUT /api/users/me {name:'x',role:'admin'}, login again, PUT /api/admin/orders/{id}/status {status:'confirmed'} / GET /api/admin/orders
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200: new token has role admin; user confirms own order and reads all orders

## Expected result
role ignored (SEC-06) -> 403

## Evidence
![BUG-FR10-04](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-04.png)

Newman test cases: FR10-EXT-01, FR18-EXT-04 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-04)
