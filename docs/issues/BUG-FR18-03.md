## Mô tả lỗi
JWT signing secret is hard-coded in the public repository: anyone can forge an admin token.

- **Severity:** Critical
- **Requirement:** FR-18 / FR-12 | **Security:** SEC-02, SEC-03
- **Endpoint:** `all authenticated APIs (shown on GET /api/admin/orders)`
- **Related test cases:** FR18-EXT-03 (found by: EXT)
- **Root cause (code):** const SECRET_KEY = 'super_secret_key_that_should_not_be_here' in server.js (CWE-798)


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. Sign {id:424242, role:'admin'} with HS256 and 'super_secret_key_that_should_not_be_here'; GET /api/admin/orders with it
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 with all orders (user id 424242 does not even exist)

## Expected result
401/403

## Evidence
![BUG-FR18-03](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR18-03.png)

Newman test cases: FR18-EXT-03 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR18-03)
