## Mô tả lỗi
User can cancel an order that is already in 'shipping' (PUT /api/orders/:id/cancel).

- **Severity:** High
- **Requirement:** FR-10 | **Security:** -
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Related test cases:** FR10-AI-03, FR10-AI-35, FR10-EXT-02 (found by: AI)
- **Root cause (code):** check is `status === 'delivered' || status === 'canceled'` instead of allowing only pending/confirmed
- **Related issue:** #13

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Order -> confirmed -> shipping (admin); user PUT /api/orders/{id}/cancel
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 'Order canceled successfully', status canceled

## Expected result
400, status stays shipping (FR-10, FR-20)

## Evidence
![BUG-FR10-01](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-01.png)

Newman test cases: FR10-AI-03, FR10-AI-35, FR10-EXT-02 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-01)
