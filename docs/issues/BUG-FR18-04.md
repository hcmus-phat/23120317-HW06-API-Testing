## Mô tả lỗi
Authorization scheme is not checked: 'Basic <JWT>' is accepted as if it were Bearer.

- **Severity:** Low
- **Requirement:** FR-18 | **Security:** SEC-02
- **Endpoint:** `GET /api/admin/orders`
- **Related test cases:** FR18-EXT-05 (found by: EXT)
- **Root cause (code):** authenticateToken takes split(' ')[1] without checking the scheme
- **Related issue:** #9

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. GET /api/admin/orders with header Authorization: Basic <admin JWT>
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 with all orders

## Expected result
401

## Evidence
![BUG-FR18-04](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR18-04.png)

Newman test cases: FR18-EXT-05 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR18-04)
