## Mô tả lỗi
Final state violated: admin can move a 'canceled' order to 'delivered'.

- **Severity:** High
- **Requirement:** FR-10 / FR-18 | **Security:** -
- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Related test cases:** FR10-AI-31, FR18-AI-26, FR10-EXT-02 (found by: AI)
- **Root cause (code):** extra rule `if (currentStatus === 'canceled' && status === 'delivered') isValidTransition = true`
- **Related issue:** #14

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Cancel an order; admin PUT /api/admin/orders/{id}/status {status:'delivered'}
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 'Order status updated', status delivered (counts in revenue FR-13)

## Expected result
400 (canceled is final)

## Evidence
![BUG-FR10-02](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-02.png)

Newman test cases: FR10-AI-31, FR18-AI-26, FR10-EXT-02 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-02)
