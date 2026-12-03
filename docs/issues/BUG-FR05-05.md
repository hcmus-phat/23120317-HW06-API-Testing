## Mô tả lỗi
Search is case-insensitive only for ASCII: 'BÀN PHÍM' does not find 'Bàn phím cơ Keychron Q1'.

- **Severity:** Low
- **Requirement:** FR-05 / FR-21 | **Security:** -
- **Endpoint:** `GET /api/products?search=`
- **Related test cases:** FR05-EXT-04 (found by: EXT)
- **Root cause (code):** SQLite LIKE folds case for ASCII only


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. GET /api/products?search=BÀN PHÍM
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
200 []

## Expected result
Same behaviour as IPHONE -> iPhone

## Evidence
![BUG-FR05-05](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR05-05.png)

Newman test cases: FR05-EXT-04 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR05-05)
