# AI_CONTEXT — BOARDING HOUSE MANAGEMENT SYSTEM

**Version:** V1.1.1  
**Purpose:** Context rút gọn cho AI coding assistant.  
**Source of truth:** `docs/PROJECT_HANDBOOK.md`. Khi có khác biệt, Handbook luôn có hiệu lực cao hơn.

## 1. Project and stack

- Ứng dụng Web quản lý nhà trọ, môn Lập trình Web.
- Architecture: Client–Server + Modular Monolith.
- Frontend: React + Vite + TypeScript, React Router, Tailwind CSS, Axios, Context API + Redux Toolkit.
- Backend: Node.js + Express + TypeScript, Mongoose, Zod, JWT, bcrypt, Multer, `file-type`, Helmet, CORS.
- Database: MongoDB Atlas. Image storage: Cloudinary.
- Deployment dự kiến: Vercel (frontend), Render (backend), MongoDB Atlas, Cloudinary.
- Không dùng Next.js, FastAPI, Docker, microservices hoặc Qdrant trong V1.

## 2. Roles and authorization

- `GUEST`: chưa đăng nhập; chỉ xem phòng trống công khai và gửi ContactRequest.
- `OWNER`: quản lý Property/Room/Contract/MeterReading/Invoice/Payment/Maintenance/Dashboard trong phạm vi sở hữu.
- `TENANT`: xem dữ liệu của mình, xem hợp đồng/hóa đơn lịch sử, tạo và theo dõi yêu cầu bảo trì khi có Contract ACTIVE.
- Tenant account do Owner tạo; không có public registration. Owner nhập `fullName/email/phone`; Backend sinh mật khẩu tạm ngẫu nhiên 12 ký tự, hash bcrypt, trả plaintext đúng một lần và đặt `mustChangePassword = true`. Tenant bắt buộc đổi mật khẩu ở lần đăng nhập đầu; Backend chặn API nghiệp vụ cho đến khi đổi xong. Không log mật khẩu tạm. Tenant không xóa cứng; Owner deactivate qua `PATCH /users/tenants/:id/deactivate`.
- Backend luôn kiểm tra authentication, role và resource ownership. Không tin `ownerId` hoặc `tenantId` do Client gửi.
- Tenant ID luôn lấy từ JWT (`sub`), Owner ID cũng lấy từ JWT.

## 3. Core data model

Collections: `users`, `properties`, `rooms`, `contracts`, `meterreadings`, `invoices`, `payments`, `maintenancerequests`, `contactrequests`.

- User: `role = OWNER | TENANT`, `isActive`, `mustChangePassword`; email unique; chỉ lưu `passwordHash`.
- Room: `status = AVAILABLE | OCCUPIED`; thuộc Property; chứa giá hiện tại dùng làm mặc định khi tạo Contract.
- Contract: `ACTIVE | ENDED`; gắn `roomId`, `tenantId`, `ownerId`; snapshot `rentPrice`, `electricityUnitPrice`, `waterUnitPrice`, `serviceFee`, `depositAmount`.
- MeterReading: `readingType = BASELINE | MONTHLY`; `period = BASELINE` hoặc `YYYY-MM`; gắn cả `roomId` và `contractId`.
- Invoice: gắn Room, Contract, Tenant, Owner; lưu snapshot chỉ số, đơn giá, từng khoản tiền, `totalAmount`; `status = UNPAID | PAID`.
- Payment: một Invoice tối đa một Payment; chỉ ghi nhận Owner đã nhận đủ tiền, không phải giao dịch ngân hàng đã xác thực.
- MaintenanceRequest: `NEW → PROCESSING → DONE`.
- ContactRequest: Guest có thể gửi nhiều yêu cầu; không dedupe cứng theo phone + room.

## 4. Critical business rules

1. Một Room chỉ có tối đa một Contract ACTIVE.
2. Tạo Contract phải thực hiện một MongoDB transaction gồm: tạo Contract ACTIVE + tạo MeterReading BASELINE + cập nhật Room thành OCCUPIED.
3. BASELINE được tạo cho từng Contract, không phải duy nhất cho toàn bộ Room. Unique index MeterReading: `{ contractId: 1, period: 1 }`. Khi nhập chỉ số tháng, Backend tự tìm Contract ACTIVE của Room và chỉ truy vấn chỉ số trước đó trong cùng `contractId` (kể cả BASELINE); không nhận `contractId` từ Client và không lấy số liệu từ Contract cũ.
4. Kết thúc Contract: cập nhật Contract ENDED + `actualEndDate` + Room AVAILABLE trong một transaction.
5. Contract ACTIVE là nguồn sự thật nghiệp vụ; `Room.status` là dữ liệu denormalized phải đồng bộ trong transaction. Có kiểm tra reconciliation.
6. Giá trong Contract là snapshot; Invoice lấy giá từ Contract, không lấy giá hiện tại của Room. V1 không hỗ trợ đổi giá giữa một Contract ACTIVE.
7. V1 không tính tiền thuê prorated. Chỉ phát hành Invoice nếu Contract bao phủ trọn tháng.
8. Một Room chỉ có một Invoice mỗi kỳ: unique index `{ roomId: 1, period: 1 }`.
9. Chỉ số tháng mới không được thấp hơn chỉ số trước; không bỏ qua kỳ tháng. Kỳ tháng theo `Asia/Ho_Chi_Minh`.
10. Invoice total do Backend tính; không nhận `totalAmount` từ Client.
11. Payment là thanh toán toàn bộ; tạo Payment + chuyển Invoice sang PAID trong một transaction.
12. Doanh thu thực thu lấy từ Payment, không lấy tổng Invoice đã phát hành.
13. MaintenanceRequest không thay đổi Room.status; V1 không có trạng thái Room.MAINTENANCE.
14. Tenant chỉ tạo MaintenanceRequest khi có Contract ACTIVE; vẫn xem được hóa đơn lịch sử sau khi Contract ENDED.
15. `expectedEndDate` không tự động kết thúc Contract; Owner phải chủ động kết thúc.

## 5. API and validation conventions

- Base URL: `/api/v1`; REST, JSON; upload dùng multipart/form-data.
- Success: `{ success: true, message?, data, meta? }`.
- Error: `{ success: false, error: { code, message, details? } }`.
- Pagination: `meta = { page, limit, total, totalPages }`; default page 1, limit 10, max 100.
- HTTP: 200, 201, 204, 400, 401, 403, 404, 409, 500; error code ổn định theo Handbook.
- Mọi `params`, `query`, `body` phải validate bằng Zod.
- Không truyền trực tiếp `req.query` hoặc `req.body` vào Mongoose; không spread raw client object vào filter/update; chỉ dùng allowlist field; validate ObjectId.
- Owner scoping theo `ownerId` từ JWT; Tenant scoping theo `tenantId` từ JWT.
- Public room API chỉ trả field được phép công khai.
- Bulk meter/invoice: mỗi dòng độc lập; response nêu rõ thành công/thất bại từng dòng. Bulk MeterReading nhận một `period` và `readings[]` gồm `roomId`, `electricityCurrent`, `waterCurrent`; không có `dueDate`. Bulk Invoice nhận `period`, `dueDate`, `roomIds[]`.

## 6. Authentication

- JWT lưu trong `localStorage` trong V1.
- Login response có `user.mustChangePassword`; nếu true, Frontend chuyển Tenant tới màn hình đổi mật khẩu. Backend chỉ cho phép `GET /auth/me` và `PATCH /auth/change-password` trước khi đổi xong; sau đổi đặt cờ false. Owner không bị áp dụng.
- Axios request interceptor gắn `Authorization: Bearer <token>`.
- Response 401: xóa token và reset Auth state; 403 không logout.
- Logout phía Client: xóa token và reset Auth state.
- V1 không có refresh token, token blacklist hoặc revoke phía Server.
- JWT payload tối thiểu: `sub`, `role`, `iat`, `exp`; không có password hoặc thông tin nhạy cảm.

## 7. Dates, uploads, security

- Timestamp lưu UTC; ngày/kỳ nghiệp vụ và hiển thị theo `Asia/Ho_Chi_Minh`.
- Aggregation doanh thu phải dùng timezone `Asia/Ho_Chi_Minh`.
- Upload: JPEG/PNG/WebP, tối đa 5 MB/ảnh, tối đa 5 ảnh/request; dùng `file-type` kiểm tra magic bytes, không chỉ tin MIME header hoặc phần mở rộng.
- Cloudinary lưu ảnh; MongoDB chỉ lưu URL/metadata. Xử lý ảnh mồ côi nếu DB write thất bại.
- Rate limit cơ bản: login 5 request/phút/IP; contact request 10 request/giờ/IP.
- CORS chỉ cho phép `CLIENT_URL`, không dùng `*` trong môi trường có authentication.
- Không commit `.env`, credentials hoặc `node_modules`.

## 8. Frontend requirements

- React Router phải có nested routes, `Outlet`, dynamic routes, protected routes.
- Dùng Context API cho Auth/Theme; Redux Toolkit cho state nghiệp vụ dùng chung.
- Tối thiểu 2 custom hooks thực sự có chức năng.
- Tối thiểu 15 reusable components thực chất.
- Form phức tạp: React Hook Form + Zod + `@hookform/resolvers`; Backend vẫn validate độc lập.
- Có loading, error, empty state; không nhồi logic nghiệp vụ vào Page.

## 9. Team and Git

- Tech Lead: Lâm; phụ trách Contract Management, architecture, integration, PR review/merge.
- Các module: Auth/User; Property/Room; Meter/Billing; Tenant Portal/Payment; Maintenance/Dashboard.
- Không push trực tiếp vào `main`; mọi thay đổi qua PR; Tech Lead review.
- Không tự sửa schema/API/business rule dùng chung.
- Code dễ đọc, dễ debug, không over-engineering; người nhận code AI phải hiểu và kiểm thử được.

## 10. AI coding protocol

### Tra cứu Handbook theo nội dung
- Schema chi tiết: §11 (đặc biệt User §11.1, Contract §11.4, MeterReading §11.5, Invoice §11.6).
- API và request/response: §15 (Auth §15.1, Tenant Users §15.4, Meter Readings §15.6, Invoices §15.7).
- Quy trình nghiệp vụ: §22–30 (đặc biệt tạo/kết thúc Contract và ghi chỉ số).
- Aggregation: §35; upload, bảo mật và môi trường: §36.
- Cấu trúc repo: §37; Backend module: §38; Frontend feature: §39.


Trước khi code:
1. Đọc Handbook và AI_CONTEXT.
2. Tóm tắt nghiệp vụ và phạm vi module.
3. Liệt kê file sẽ tạo/sửa.
4. Nêu API, schema và quyền liên quan.
5. Nếu thiếu dữ kiện hoặc mâu thuẫn tài liệu, dừng và hỏi Tech Lead.

Khi code:
- Chỉ làm trong module được giao.
- Không tự thêm field, endpoint, status, role hoặc dependency.
- Không tự đổi stack, schema, API, business rules.
- Backend phải có validation và authorization.
- Không hardcode dữ liệu nghiệp vụ.

Trước PR:
- Chạy app và test luồng chính.
- Test input sai, lỗi API, quyền truy cập, trường hợp biên.
- Đọc và giải thích được code AI sinh ra.
- Ghi rõ file thay đổi và cách kiểm thử.

**Nếu yêu cầu mới hoặc gợi ý của AI mâu thuẫn với Handbook, chỉ ra điều khoản mâu thuẫn và chờ Tech Lead duyệt. Không tự suy đoán.**

**Quy tắc ưu tiên:** Handbook là đặc tả đầy đủ và có thẩm quyền; AI_CONTEXT chỉ tóm tắt. Khi cần chi tiết, mở đúng điều khoản Handbook nêu trên, không tự suy diễn từ bản tóm tắt.
