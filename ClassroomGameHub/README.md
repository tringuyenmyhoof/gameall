# Classroom Game Hub

## Dùng thử trên máy
Giải nén, mở file `index.html` bằng Chrome.

## Đưa lên GitHub Pages
1. Tải toàn bộ nội dung thư mục này lên một repo (giữ nguyên cấu trúc thư mục).
2. Repo → Settings → Pages → Deploy from a branch → chọn `main`, thư mục `/ (root)`.
3. Mở đường link Pages vừa tạo.

Nếu các game đã được đăng ở repo/đường dẫn khác, hãy giữ nguyên chỗ cũ để Play Link còn hạn vẫn mở được.
Trang gốc `index.html` tự chuyển link `#p=` sang `english-millionaire/`.

## Thêm game mới
Chép file game vào thư mục riêng, thêm một mục trong `assets/registry.js`, thêm ảnh 480×270 vào `thumbs/`.
Để game nhận đề từ Kho đề, game phải dùng đúng định dạng "đề gần đây" và có đoạn cầu nối
`<script data-hub>` cuối trang (chép từ một game đang có, đổi mã game và đường dẫn về Hub).
