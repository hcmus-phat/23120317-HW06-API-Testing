## Mô tả lỗi
SQL injection in GET /api/products?search= exposes the users table (plaintext passwords).

- **Severity:** Critical
- **Requirement:** FR-05 | **Security:** SEC-05, SEC-01
- **Endpoint:** `GET /api/products?search=`
- **Related test cases:** FR05-AI-27..31, FR05-EXT-02, FR05-EXT-03 (found by: AI + EXT)
- **Root cause (code):** server.js builds `SELECT * FROM products WHERE name LIKE '%${searchQuery}%'` by string concatenation
- **Related issue:** #5

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. GET /api/products?search=x' UNION SELECT id,email,password,role,name,id FROM users--
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 with rows {name:'admin@eshop.com', price:'Admin123!', description:'admin'} - e-mails, plaintext passwords and roles of all users

## Expected result
Keyword treated as literal text (parameterized query): 200 []

## Evidence
![BUG-FR05-01](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR05-01.png)

Newman test cases: FR05-AI-27..31, FR05-EXT-02, FR05-EXT-03 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR05-01)
