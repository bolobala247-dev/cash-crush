# Cash Crush

Web app ghi thu chi cá nhân, cài được lên điện thoại, dùng được trên PC. HTML, CSS, JS thuần, không thư viện. Dữ liệu chỉ nằm trong trình duyệt của người dùng.

## Chạy thử trên máy

```bash
python3 -m http.server 8123 --directory app
```

Mở http://localhost:8123

## Kiểm tra

```bash
node --test
```

## Trong thư mục

- `app/`: app. `parse.js` đọc câu và đoán nhóm, `store.js` dữ liệu và khoản lặp lại, `bank.js` đọc thông báo ngân hàng, `i18n.js` chữ Việt và Anh, `art.js` hình vẽ, `app.js` màn hình, `sw.js` chạy khi mất mạng.
- `design/tinh-nang.md`: chức năng và quyết định đã chốt.
- `test/`: bộ thử phần lõi.

## Chưa làm

Tự nhận thông báo ngân hàng qua MacroDroid. Hiện phải dán tay (xem `design/tinh-nang.md`).
