## Mô tả lỗi
Stored XSS in Web Admin > Đơn hàng: shipping_address rendered with dangerouslySetInnerHTML.

- **Severity:** High
- **Requirement:** FR-18 | **Security:** SEC-04
- **Endpoint:** `POST /api/checkout -> Web Admin orders page`
- **Related test cases:** FR18-EXT-01 (manual), FR18-AI-36 (found by: EXT (manual))
- **Root cause (code):** frontend-admin/src/App.jsx: <td dangerouslySetInnerHTML={{__html: o.shipping_address}}>


## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. User checkout with shipping_address <img src=x onerror="document.title='XSS-23120317'">; admin opens Đơn hàng tab
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
Script executes in the admin's browser (title changed)

## Expected result
Address shown as plain text (FR-18 'hiển thị an toàn')

## Evidence
![BUG-FR18-05](https://github.com/hcmus-phat/23120317-HW06-API-Testing/raw/main/evidence/screenshots/BUG-FR18-05_admin_stored_xss.png)

Newman test cases: FR18-EXT-01 (manual), FR18-AI-36 - collection `postman/HW06_23120317.postman_collection.json` in https://github.com/hcmus-phat/23120317-HW06-API-Testing

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, BUG-FR18-05)
