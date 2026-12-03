## Mô tả lỗi
JWT of a deleted user is still accepted: deleted user can still cancel orders.

- **Severity:** Medium
- **Requirement:** FR-10 / FR-19 | **Security:** SEC-02
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Related test cases:** FR10-AI-13 (found by: AI)
- **Root cause (code):** authenticateToken only verifies the signature, never checks the user still exists
- **Related issue:** #10

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Register+login user C, checkout, admin DELETE /api/admin/users/{C}; C calls PUT /api/orders/{id}/cancel
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200, order canceled

## Expected result
401/403

## Evidence
![BUG-FR10-03](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-03.png)

Newman test cases: FR10-AI-13 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-03)
