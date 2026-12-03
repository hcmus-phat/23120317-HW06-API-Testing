## Mô tả lỗi
GET /api/products?search= returns 500 text/html with raw SQLite error and reflects the payload (reflected XSS).

- **Severity:** High
- **Requirement:** FR-05 | **Security:** SEC-04, SEC-05
- **Endpoint:** `GET /api/products?search=`
- **Related test cases:** FR05-AI-32, FR05-EXT-01 (found by: AI + EXT)
- **Root cause (code):** error handler returns `<h1>Database Error</h1><p>${err.message}</p>` with res.send
- **Related issue:** #5

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. GET /api/products?search=x' '<img src=x onerror=alert(1)>
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
500, Content-Type text/html, body <h1>Database Error</h1><p>SQLITE_ERROR: near "'<img src=x onerror=alert(1)>%'": syntax error</p>; frontend Home.jsx renders it with dangerouslySetInnerHTML

## Expected result
Never 5xx for user input; JSON body; payload not reflected

## Evidence
![BUG-FR05-02](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR05-02.png)

Newman test cases: FR05-AI-32, FR05-EXT-01 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR05-02)
