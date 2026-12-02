# Am Ve Discord Bot

Bot Discord moderation dùng `discord.js` và Express.

## Chạy local

1. Cài Node.js 18.17 trở lên.
2. Điền token vào `.env`:

   ```env
   DISCORD_TOKEN=token_cua_bot
   PORT=3000
   ```

3. Cài dependency và chạy bot:

   ```bash
   npm ci
   npm start
   ```

Không commit file `.env`. File này đã được thêm vào `.gitignore`.

## Discord Developer Portal

Trong phần **Bot > Privileged Gateway Intents**, bật **Message Content Intent**. Bot cần quyền đọc tin nhắn, gửi tin nhắn và thêm reaction nếu mở rộng chức năng sau này.

## GitHub Actions

Workflow tại `.github/workflows/node.yml` tự chạy `npm ci` và kiểm tra cú pháp khi push hoặc mở pull request vào `main`. Token Discord không cần đưa vào workflow kiểm tra; khi cần deploy, lưu token trong **Settings > Secrets and variables > Actions** với tên `DISCORD_TOKEN`.

## Đồng bộ danh bộ Nghệ Nhân

Chỉ chủ máy chủ được gọi `avsetup nghenhan` trong một kênh text. Ám Vệ sẽ kiểm tra role thực tế, báo số role có sẵn/cần tạo/cần chỉnh và vị trí ngay dưới role mốc, rồi đợi nút Xác nhận trong 90 giây. Nếu muốn chọn vị trí cụ thể, dùng `avsetup nghenhan <ID role mốc>` (hoặc mention role mốc), chọn role khác Nghệ Nhân và không cao hơn role của Ám Vệ.

Danh bộ gồm 30 danh hiệu (Du Hí thay Vũ Đạo), 4 khung ngăn cách, La Mã đậm 𝐈/𝐈𝐈/𝐈𝐈𝐈. Hạ dùng màu đơn; Trung/Thượng dùng gradient nếu guild có ENHANCED_ROLE_COLORS. Nếu chưa mở khóa, bản xem trước báo rõ chỉ dùng màu gốc; chạy lại sau khi mở khóa. Đã dùng đúng bảng màu TLQ.

Bot cần Manage Roles, role cao nhất của Ám Vệ phải nằm trên các role cần sửa. Giữ ID, thành viên, quyền, hoist và mentionable của role cũ; chỉ chỉnh tên chuẩn, màu, vị trí của danh bộ. Role mới không có quyền. Không xóa role nào; không thay đổi nhóm role khác (vị trí số tuyệt đối của chúng có thể dịch do chèn role, thứ tự tương đối không đổi). Nếu phát hiện role trùng tên, role managed, role có quyền điều hành hoặc role cao hơn bot, dừng và báo lỗi trước khi sửa. Nếu Discord từ chối giữa chừng, kết quả báo số role đã tạo/sửa/di chuyển; chạy lại để hoàn tất, không tạo lại các role đã khớp.

Lệnh này riêng biệt với prefix tn của Đậu Đậu và không cần ở danh mục Tiêu Dao Các. Cần xác nhận trước mọi thay đổi.
