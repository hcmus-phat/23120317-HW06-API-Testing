## Mô tả lỗi
Order id is not validated: '0<id>' (leading zero) addresses order <id>.

- **Severity:** Low
- **Requirement:** FR-10 | **Security:** -
- **Endpoint:** `PUT /api/orders/:id/cancel`
- **Related test cases:** FR10-EXT-03 (found by: EXT)
- **Root cause (code):** :id passed as text to SQLite, integer affinity converts '012' to 12


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. PUT /api/orders/0{id}/cancel for an own pending order
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200, order {id} canceled

## Expected result
400/404, order unchanged

## Evidence
![BUG-FR10-06](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-06.png)

Newman test cases: FR10-EXT-03 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-06)
