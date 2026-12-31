# Cash Crush: chức năng và màn hình (bản chờ chốt)

Tên app: Cash Crush. Logo chính: [tờ tiền có trái tim](logo-cash-crush.png), bản vector ở [logo-cash-crush.svg](logo-cash-crush.svg). Icon điện thoại luôn dùng logo chính, nền vàng #FFD23F. Vạch, Hũ, Xu chỉ là chế độ hiển thị.

Thiết kế: [Vạch](tong-the-vach.png), [Hũ](tong-the-hu.png), [Xu](tong-the-xu.png). Ba giao diện dùng chung dữ liệu và chức năng, chỉ khác cách hiển thị.

Bản thiết kế chính để xem và sửa: https://claude.ai/artifact/XwYTXk7B6czvB8tv8xssqa (canvas Design, riêng tư). Nguồn các khung ở `canvas/project/`. Các ảnh PNG trong thư mục này là bản chụp cũ hơn.

Ngôn ngữ: tiếng Việt và tiếng Anh, tự chọn theo máy, đổi trong Cài đặt.

## Bản PC

Đã duyệt ngày 28/12/2026.

4 màn cho mỗi chế độ: Tổng quan, Giao dịch, Thống kê, Cài đặt (gộp cả khoản lặp lại và nhóm). Menu bên trái, ô ghi thu chi luôn mở bên phải ở Tổng quan, đổi thành ô sửa ở Giao dịch. Đổi chế độ ngay ở góc dưới bên trái.

## Cách tính tiền

- Đang có = tiền ban đầu + mọi khoản thu − mọi khoản chi.
- Không đặt ngân sách cố định. Tiền dư tháng trước tự cộng sang tháng sau.
- Ví dụ trong hình: 6.200.000 (tháng trước còn lại) + 21.500.000 (thu) − 7.820.000 (chi) = 19.880.000 đ.
- Chi quá số đang có thì hiện số âm.

## Màn hình

| # | Màn | Làm được gì |
|---|---|---|
| 1 | Chọn giao diện | Chọn Vạch, Hũ hoặc Xu lần đầu mở |
| 2 | Tiền đang có | Nhập số tiền hiện có, bỏ qua được |
| 3 | Trang chính khi trống | Hướng dẫn ghi khoản đầu tiên |
| 4 | Trang chính | Số tiền đang có, thu và chi trong tháng, khoản gần đây |
| 5 | Ghi chi | Số tiền, nhóm, ngày, ghi chú |
| 6 | Ghi thu | Như ghi chi, thêm nút lặp lại mỗi tháng (dùng cho lương) |
| 7 | Sổ giao dịch | Xem từng tháng, lọc thu/chi/nhóm, tìm kiếm |
| 8 | Sửa một khoản | Sửa, xoá, đổi thu thành chi |
| 9 | Thống kê | So sánh thu và chi theo tháng, tiền từ đâu và đi đâu |
| 10 | Khoản lặp lại | Lương, tiền điện, internet: đến ngày thì tự ghi |
| 11 | Nhóm chi | Danh sách nhóm lớn kèm nhóm nhỏ, thêm nhóm |
| 12 | Cài đặt | Đổi giao diện, tiền ban đầu, thông báo ngân hàng, sao lưu, cài về máy |
| 13 | Trang chính khi có khoản chờ | Thanh "6 khoản chờ xác nhận", bấm để mở màn 14 |
| 14 | Chờ xác nhận | Xem các khoản đọc từ thông báo ngân hàng, chọn nhóm, bỏ qua, lưu tất cả |
| 15 | Dán thông báo ngân hàng | Dán nội dung thông báo, app tự điền số tiền, thu/chi, nơi thanh toán, ngày, nhóm |
| 16 | Nhóm thu | Danh sách nhóm thu, một cấp |
| 17 | Sửa nhóm | Đổi tên, thêm nhóm nhỏ, xoá nhóm. Giao diện Xu có thêm chọn màu |
| 18 | Xoá nhóm nhỏ | Chọn nơi chuyển các khoản cũ trước khi xoá |
| 19 | Thống kê một nhóm | Tiền chi theo từng nhóm nhỏ và các khoản gần đây |
| 20 | Rà soát khoản trả nợ | Chọn khoản cũ trong Khác để đổi nhóm, có thể hoàn tác |

## Hình ảnh chính của mỗi giao diện

Cả ba giao diện hiển thị số dư, thu, chi và chênh lệch tháng. Giao dịch có dấu cộng hoặc trừ và tên nhóm.

- **Vạch** vẽ thu phía trên và chi phía dưới cùng một trục. Chạm ngày có giao dịch để xem chi tiết.
- **Hũ** hiển thị số dư đầu tháng, trả nợ và chi tiêu khác. Hũ nhỏ thể hiện tỷ lệ tiền còn lại so với số dư đầu tháng cộng thu tháng này.
- **Xu** so sánh tỷ trọng trả nợ và chi tiêu trong tổng tiền ra. Khi không có khoản trả nợ, các đồng xu thể hiện từng nhóm chi. Chạm đồng xu hoặc chú giải để mở sổ đã lọc.

## Trả nợ

- Gợi ý nhóm cho các câu như “trả nợ Bình 1tr”, “trả tín dụng 5tr5”, “trả góp điện thoại 1tr” và “trả lãi vay 500k”. Khi ghi trả thẻ, app nhắc kiểm tra xem đã tính chi lúc mua hàng chưa.
- Sổ cũ giữ nguyên giao dịch. Mở **Rà soát khoản trả nợ** từ trang chính hoặc Cài đặt để xem và chọn các khoản Khác chưa có nhóm nhỏ. Việc chuyển nhóm chỉ áp dụng với các giao dịch đã chọn, giữ nguyên số dư và lịch lặp lại.
- Thống kê có ba bộ lọc **Tất cả**, **Chi tiêu** (chi ngoài trả nợ) và **Trả nợ**. Chọn tổng tháng để mở các giao dịch tương ứng.

## Khoản lặp lại

Web app không tự chạy khi đang đóng. Các khoản đến hạn được ghi vào đúng ngày của nó ở lần mở app kế tiếp.

## Nhóm 2 cấp

Đã duyệt ngày 28/12/2026.

| Nhóm chi | Nhóm nhỏ có sẵn |
|---|---|
| Ăn uống | Đi chợ, siêu thị; Ăn ngoài; Cà phê |
| Đi lại | Xăng; Grab, taxi; Gửi xe |
| Nhà cửa | Tiền nhà; Điện nước; Internet |
| Mua sắm | Quần áo; Làm đẹp; Đồ dùng cá nhân |
| Giải trí | Dịch vụ trực tuyến; Vui chơi |
| Sức khoẻ | Không có, tự thêm khi cần |
| Giáo dục | Không có, tự thêm khi cần |
| Trả nợ | Cá nhân, Thẻ tín dụng, Trả góp, Lãi vay |
| Khác | Không có, tự thêm khi cần |

- Nhóm thu giữ một cấp: Lương, Làm thêm, Thưởng, Được cho, Khác.
- Nhóm nhỏ không bắt buộc. Chọn nhóm lớn là lưu được.
- Thống kê tổng hợp theo nhóm lớn, có thể mở chi tiết từng nhóm nhỏ. Khoản không chọn nhóm nhỏ gom vào "Chưa chia nhóm nhỏ". Nhóm không có chi trong tháng thì ẩn khỏi thống kê.
- Đổi tên hoặc chuyển nhóm nhỏ sang nhóm lớn khác: các khoản cũ đi theo.
- Xoá nhóm đang có giao dịch: phải chọn nơi chuyển các khoản đó. Nhóm nhỏ mặc định chuyển về nhóm lớn, nhóm lớn mặc định chuyển về "Khác".
- Không xoá được nhóm "Khác".
- PC: sửa và xoá nhóm mở hộp thoại cùng nội dung với màn 17 và 18, chưa vẽ riêng.

## Ghi từ thông báo ngân hàng

User dùng Android. Không nối thẳng vào ngân hàng, không cần máy chủ, không hỏi mật khẩu hay OTP.

- Bản đầu (duyệt và viết ngày 28/12/2026): dán nội dung thông báo (màn 15) và mục Chờ xác nhận (màn 14).
  - Dán một thông báo: xem lại rồi ghi luôn. Dán nhiều thông báo: tất cả vào Chờ xác nhận.
  - Bấm vào một khoản chờ để sửa, ghi riêng khoản đó hoặc bỏ qua.
  - "Lưu tất cả" ghi các khoản đã có nhóm và bỏ luôn các khoản ở mục Nên bỏ qua. Khoản chưa rõ nhóm vẫn chờ. Có nút Hoàn tác.
  - PC (chưa có bản vẽ): danh sách chờ ở giữa, ô dán ở cột phải.
  - Không lưu nội dung thông báo, chỉ lưu nơi thanh toán hoặc nội dung chuyển khoản, và một mã để nhận ra khi dán hai lần.
  - Đọc theo dạng phổ biến của các ngân hàng, chưa thử với mẫu thật.
- Bản sau: MacroDroid (app tự động hóa trên Android) đọc thông báo của app ngân hàng, bấm một nút thì chuyển các khoản mới vào Chờ xác nhận. Chưa thử trên máy thật.

### Đoán nhóm

1. Nơi thanh toán hoặc nội dung đã từng được chọn nhóm: dùng lại nhóm đó.
2. Có từ khóa quen: WinMart, Tops Market vào Ăn uống › Đi chợ, siêu thị; Highlands vào Ăn uống › Cà phê; Grab vào Đi lại › Grab, taxi; chuyển khoản ghi "tien nha" vào Nhà cửa › Tiền nhà, "an trua" vào Ăn uống › Ăn ngoài.
3. Không khớp gì: để "Chưa rõ nhóm", nằm trên cùng. Chọn một lần thì app nhớ.

### Khoản nên bỏ qua

- Trả nợ thẻ tín dụng: đã ghi chi lúc quẹt thẻ, ghi nữa là tính hai lần.
- Chuyển tiền giữa hai tài khoản của mình.
- Rút tiền mặt: tiền vẫn là của mình.
- Khoản trùng với khoản lặp lại vừa tự ghi (cùng số tiền, gần ngày), ví dụ tiền điện hoặc lương.
- Một thông báo bị dán hai lần.

App chỉ gợi ý bỏ qua, luôn có nút "Vẫn ghi". "Lưu tất cả" chỉ lưu khoản đã có nhóm. Khoản đang chờ chưa tính vào số tiền đang có.

### Cần kiểm tra trên máy user

- Thông báo của ngân hàng có đủ số tiền và tên nơi thanh toán không. Cần 2 đến 3 mẫu thật, đã che số tài khoản, số dư và tên người.
- MacroDroid có chạy ổn và app ngân hàng có chấp nhận máy cài MacroDroid không. Chỉ cấp quyền đọc thông báo, không bật Trợ năng.

## Chưa có trong bản này

Nhiều ví hoặc tài khoản, đi vay và cho vay (cần cách tính riêng vì không hẳn là thu hay chi), đồng bộ nhiều máy, chụp hoá đơn, thông báo khi app đang đóng.
