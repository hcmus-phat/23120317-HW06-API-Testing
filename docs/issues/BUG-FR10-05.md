## Mô tả lỗi
Login JWT has no expiry (no exp claim) - stolen tokens work forever.

- **Severity:** Medium
- **Requirement:** FR-10 / FR-02 | **Security:** SEC-02
- **Endpoint:** `POST /api/login`
- **Related test cases:** FR10-EXT-05 (found by: EXT)
- **Root cause (code):** jwt.sign(...) without expiresIn


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. POST /api/login, base64-decode the token payload
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
payload {id, role, iat} only

## Expected result
payload contains exp

## Evidence
![BUG-FR10-05](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR10-05.png)

Newman test cases: FR10-EXT-05 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR10-05)
