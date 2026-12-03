## Mô tả lỗi
Admin order APIs check only that a token exists, not role=admin: any user lists all orders and changes any order's status.

- **Severity:** Critical
- **Requirement:** FR-18 / FR-12 | **Security:** SEC-03
- **Endpoint:** `GET /api/admin/orders, PUT /api/admin/orders/:id/status`
- **Related test cases:** FR18-AI-05, FR18-AI-34, FR18-AI-35, FR10-AI-20 (found by: AI)
- **Root cause (code):** routes use authenticateToken only, no role check
- **Related issue:** #11

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Login as test@eshop.com; GET /api/admin/orders; PUT /api/admin/orders/{other user's order}/status {status:'canceled'}
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 with every order (addresses, amounts, names); other user's order canceled

## Expected result
403

## Evidence
![BUG-FR18-01](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR18-01.png)

Newman test cases: FR18-AI-05, FR18-AI-34, FR18-AI-35, FR10-AI-20 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR18-01)
