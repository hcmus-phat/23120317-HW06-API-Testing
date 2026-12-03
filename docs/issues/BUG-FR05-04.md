## Mô tả lỗi
POST /api/products has no authentication/role check: any user (even anonymous) adds products to the public catalogue.

- **Severity:** Critical
- **Requirement:** FR-05 / FR-12 | **Security:** SEC-02, SEC-03
- **Endpoint:** `POST /api/products`
- **Related test cases:** FR05-AI-25 (found by: AI)
- **Root cause (code):** route has no authenticateToken / admin middleware


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. POST /api/products with a normal user token, body {name:'QA05_HACK',price:1000,category_id:1}; then GET /api/products?search=QA05_HACK
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 {message:'Product created'}; QA05_HACK appears in search

## Expected result
403; product not listed

## Evidence
![BUG-FR05-04](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR05-04.png)

Newman test cases: FR05-AI-25 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR05-04)
