# Authentication & User Management — Boarding House Management V1.1.1

Gói mã nguồn khởi tạo cho module **Authentication & User Management** theo `PROJECT_HANDBOOK V1.1.1`.

> **Lưu ý tích hợp:** Đây là module độc lập để ghép vào repository hiện tại, không phải bản build hoàn chỉnh của toàn bộ hệ thống. Bạn chưa cung cấp source `client/` và `server/`, vì vậy chưa thể xác nhận import path, cấu hình Express, tên export Model hoặc chạy test tích hợp trên dự án thật.

## Chức năng có trong gói

- Đăng nhập bằng email/mật khẩu, bcrypt và JWT.
- `GET /auth/me`, cập nhật hồ sơ, đổi mật khẩu.
- Authentication middleware kiểm tra chữ ký/thời hạn JWT và trạng thái tài khoản trong MongoDB.
- Role authorization cho `OWNER` và `TENANT`.
- Tenant mới do Owner tạo; backend sinh mật khẩu tạm 12 ký tự bằng `crypto.randomInt`, chỉ trả plaintext một lần.
- Bắt buộc Tenant đổi mật khẩu lần đầu; middleware chặn API nghiệp vụ cho tới khi đổi xong.
- Danh sách, chi tiết và vô hiệu hóa Tenant.
- React AuthContext, Axios interceptor, ProtectedRoute, trang login, đổi mật khẩu, danh sách/tạo/chi tiết Tenant.

## Quy tắc nghiệp vụ giữ nguyên

- Không có public registration cho Tenant.
- Không có API tạo Owner qua `/users/tenants`.
- User chỉ lưu `passwordHash`, không lưu plaintext.
- `passwordHash` không được trả về frontend.
- Vô hiệu hóa thay vì xóa cứng Tenant.
- JWT lưu trong `localStorage` theo quyết định V1; hiểu rõ trade-off XSS.
- Logout chỉ xóa token ở client; V1 không có refresh token, blacklist hoặc revoke phía server.

## Điểm cần lưu ý về phạm vi Owner

Schema `User` trong Handbook không có `ownerId` hoặc `createdBy`. Vì vậy module này xác định Tenant thuộc phạm vi Owner thông qua collection `contracts` (cặp `{ ownerId, tenantId }`). Tenant mới tạo nhưng **chưa có Contract** sẽ chưa xuất hiện trong danh sách và chưa thể mở chi tiết/vô hiệu hóa bằng API này. Đây là giới hạn suy ra từ schema hiện tại, không tự ý thêm field trái Handbook. Tech Lead nên xác nhận cách xử lý Tenant chưa gắn Contract nếu nghiệp vụ cần quản lý được ngay.

## Cấu trúc

```text
auth-user-management-v1.1.1/
├── server/
│   ├── src/common/                 # AppError, async handler
│   ├── src/middlewares/            # validate, authenticate, authorize...
│   ├── src/modules/auth/           # auth routes/controller/service
│   ├── src/modules/users/          # User model + tenant management
│   ├── src/scripts/seed-owner.ts
│   ├── package.json
│   └── tsconfig.json
└── client/
    ├── src/contexts/               # AuthContext
    ├── src/lib/                    # Axios instance
    ├── src/pages/                  # Login/change password/tenant pages
    ├── src/routes/                 # ProtectedRoute + route example
    ├── src/services/
    └── package.json
```

## 1. Backend setup

1. Sao chép `server/src/modules/auth`, `server/src/modules/users`, `server/src/middlewares`, `server/src/common`, `server/src/types` vào `server/src` của dự án.
2. Cài dependency từ `server/package.json` vào backend hiện tại (không ghi đè package.json hiện tại một cách mù quáng).
3. Tạo `.env` theo `server/.env.example`.
4. **Điều chỉnh import Contract model** tại `server/src/modules/users/user.service.ts` cho đúng export/path trong repository của bạn. Mặc định gói giả định `../contracts/contract.model` export default `ContractModel`.
5. Trong Express app, mount routes:

```ts
import authRoutes from "./modules/auth/auth.route";
import userRoutes from "./modules/users/user.route";

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
```

6. Gắn `authenticate` và `requirePasswordChange` vào tất cả API nghiệp vụ cần đăng nhập (Property, Room, Contract, Meter, Invoice, Payment, Maintenance...). Không gắn `requirePasswordChange` lên `/auth/me` hoặc `/auth/change-password`.
7. Đặt `errorHandler` cuối cùng sau toàn bộ routes:

```ts
import { errorHandler } from "./middlewares/error-handler";
app.use(errorHandler);
```

8. Đảm bảo MongoDB có index unique cho `users.email`. Schema trong gói tạo index qua `unique: true`.
9. Tạo Owner ban đầu bằng biến môi trường `SEED_OWNER_*` và script `npm run seed:owner`.

### Backend environment

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/boarding-house
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12
CLIENT_URL=http://localhost:5173
SEED_OWNER_NAME=Demo Owner
SEED_OWNER_EMAIL=owner@example.com
SEED_OWNER_PHONE=0900000000
SEED_OWNER_PASSWORD=change-this-demo-password
```

`JWT_EXPIRES_IN=1d` và `BCRYPT_SALT_ROUNDS=12` là cấu hình mặc định kỹ thuật trong gói; Handbook chưa ấn định giá trị cụ thể. Không commit `.env` hoặc thông tin đăng nhập thật.

## 2. Frontend setup

1. Sao chép các thư mục `client/src/...` vào `client/src` hiện tại.
2. Cài các dependency từ `client/package.json` vào frontend hiện tại.
3. Tạo `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

4. Bọc ứng dụng bằng `AuthProvider` và cấu hình route theo `client/src/routes/AppRoutes.example.tsx`. Hãy hợp nhất với router hiện có, không tạo BrowserRouter thứ hai nếu dự án đã có.
5. Các page sử dụng Tailwind CSS như stack của Handbook.

## 3. API tóm tắt

| Method | Endpoint | Quyền | Mục đích |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Public | Đăng nhập |
| GET | `/api/v1/auth/me` | Authenticated | Người dùng hiện tại |
| PATCH | `/api/v1/auth/profile` | Authenticated | Cập nhật họ tên/số điện thoại |
| PATCH | `/api/v1/auth/change-password` | Authenticated | Đổi mật khẩu |
| POST | `/api/v1/users/tenants` | OWNER | Tạo Tenant và cấp mật khẩu tạm |
| GET | `/api/v1/users/tenants` | OWNER | Danh sách Tenant thuộc phạm vi Owner |
| GET | `/api/v1/users/tenants/:id` | OWNER | Chi tiết Tenant thuộc phạm vi Owner |
| PATCH | `/api/v1/users/tenants/:id/deactivate` | OWNER | Vô hiệu hóa Tenant |

### Tạo Tenant

Request:

```json
{ "fullName": "Nguyen Van A", "email": "tenant@example.com", "phone": "0900000001" }
```

Response data trả `user` và `temporaryPassword`. Frontend chỉ hiển thị mật khẩu tạm ngay sau khi tạo; không lưu vào database hoặc localStorage.

### Lỗi xác thực

- `AUTH_INVALID_CREDENTIALS`: email/mật khẩu không đúng (401).
- `AUTH_UNAUTHORIZED`: thiếu/sai JWT (401).
- `AUTH_TOKEN_EXPIRED`: JWT hết hạn (401).
- `AUTH_FORBIDDEN`: sai vai trò/quyền (403).
- `AUTH_PASSWORD_CHANGE_REQUIRED`: Tenant cần đổi mật khẩu trước (403).
- `USER_INACTIVE`: tài khoản bị vô hiệu hóa (403).
- `USER_NOT_FOUND`: không tìm thấy người dùng trong phạm vi (404).
- `USER_ALREADY_EXISTS`: email đã tồn tại (409).

## 4. Những việc cần kiểm tra khi ghép vào repo thật

- Import/export và schema Contract thực tế.
- Express `Request` typing, error middleware và cách mount routes hiện tại.
- JWT secret và thời hạn token theo cấu hình dự án.
- Tên biến môi trường và URL frontend/backend.
- Cách hiển thị thông báo lỗi chuẩn hiện có.
- Test quyền Owner A không xem/sửa/vô hiệu hóa Tenant chỉ thuộc Owner B.
- Test Tenant bị chặn API nghiệp vụ khi `mustChangePassword=true`.
- Test request đồng thời tạo email trùng (unique index là lớp bảo vệ cuối).
- Test Tenant bị deactivate không thể đăng nhập và lịch sử hợp đồng/hóa đơn không bị xóa.

## 5. Kiểm thử thủ công tối thiểu

1. Seed Owner và đăng nhập.
2. Owner tạo Tenant; xác nhận mật khẩu tạm chỉ xuất hiện một lần.
3. Tenant đăng nhập bằng mật khẩu tạm.
4. Tenant gọi thử API nghiệp vụ: phải nhận `AUTH_PASSWORD_CHANGE_REQUIRED`.
5. Tenant đổi mật khẩu; `mustChangePassword` phải thành `false`.
6. Tenant đăng nhập lại bằng mật khẩu mới.
7. Owner tạo Contract gắn Tenant; Tenant xuất hiện trong danh sách Tenant của Owner đó.
8. Owner deactivate Tenant; Tenant không đăng nhập được.
9. Đăng nhập Owner A và thử truy cập Tenant chỉ thuộc Owner B: phải bị từ chối.
10. Token sai/hết hạn nhận 401 và frontend xóa token; lỗi 403 không tự logout.

Gói này chưa thể được gọi là đã kiểm thử tích hợp cho tới khi được ghép và chạy trên repository thật.
