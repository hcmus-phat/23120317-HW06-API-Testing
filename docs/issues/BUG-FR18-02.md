## Mô tả lỗi
PUT /api/admin/orders/:id/status: missing/malformed JSON body gives HTML error with stack trace and absolute server paths (500 TypeError).

- **Severity:** Medium
- **Requirement:** FR-18 | **Security:** SEC-05 (info disclosure)
- **Endpoint:** `PUT /api/admin/orders/:id/status`
- **Related test cases:** FR18-AI-16, FR18-AI-38, FR18-EXT-02 (found by: AI + EXT)
- **Root cause (code):** no body validation, Express default error handler in development mode
- **Related issue:** #22

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. PUT /api/admin/orders/1/status with admin token and no body / no Content-Type
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
500 text/html: TypeError: Cannot destructure property 'status' of 'req.body' as it is undefined. at D:\...\backend\server.js:526:11 ...

## Expected result
400 JSON {error}

## Evidence
![BUG-FR18-02](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR18-02.png)

Newman test cases: FR18-AI-16, FR18-AI-38, FR18-EXT-02 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR18-02)
