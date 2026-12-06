# QUY TẮC NHÁNH `Phong` — METER READING & BILLING

## Phạm vi & Phối hợp nhóm

- Chỉ tạo/sửa file thuộc module `meter-readings` và `invoices` ở Backend, cùng `MeterReadingPage`, `InvoiceListPage`, `InvoiceDetailPage`, `invoiceService`, `invoiceSlice` (và component/type trực tiếp của chúng) ở Frontend.
- Khi cần đọc cấu trúc `Room`, `Contract`, `Auth`, `Payment` của thành viên khác: CHỈ ĐỌC để tham chiếu type/field/endpoint, TUYỆT ĐỐI KHÔNG sửa file ngoài phạm vi module.
- Không tự ý đổi schema, endpoint, tên field, trạng thái, role, công thức tính tiền đã chốt trong Handbook; không tự thêm dependency mới; không tính `totalAmount` hoặc quyết định nghiệp vụ cuối ở Frontend.
- Bảo mật & dữ liệu: lấy `ownerId`/`sub` từ JWT, kiểm tra ownership, validate `params`/`query`/`body` bằng Zod, không spread raw `req.body`/`req.query` vào Mongoose, không log dữ liệu nhạy cảm.
- Code gọn, rõ, dễ đọc, không over-engineering, không để lại comment/code thừa.

## Kỷ luật Git & Atomic Commit

- KHÔNG BAO GIỜ tự chạy `git commit` hoặc `git push`.
- KHÔNG BAO GIỜ dùng `git add .` hoặc `git add -A`. Khi đề xuất lệnh Git, luôn dùng `git add -- <đường_dẫn_file_cụ_thể>` và Conventional Commits (`<type>(<scope>): <mô tả ngắn tiếng Anh, viết thường, không dấu chấm>`).
- Mỗi commit chỉ gom các file cùng một mục đích (`feat`, `fix`, `refactor`, `style`, `docs`, `chore`) và kiểm tra kỹ `git status --short --branch` trước khi thao tác.
