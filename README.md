# Boarding House Management System

Hệ thống quản lý nhà trọ — Đồ án môn Lập trình Web (Baseline **V1.1.1**).

## 1. Công nghệ sử dụng

- **Frontend:** React + Vite + TypeScript, React Router, Tailwind CSS, Axios, Context API + Redux Toolkit, React Hook Form + Zod, Lucide React
- **Backend:** Node.js + Express + TypeScript, Mongoose, Zod, JWT, bcrypt, Multer + `file-type`, Helmet, CORS, `express-rate-limit`
- **Database:** MongoDB Atlas (MongoDB replica set hỗ trợ Transaction)
- **Image Storage:** Cloudinary
- **Testing:** Vitest + Supertest + Postman

## 2. Cấu trúc Repository

```text
BAI_TAP_LON_LTW/
├── .github/
│   ├── CODEOWNERS
│   └── PULL_REQUEST_TEMPLATE.md
├── client/                  # React + Vite + TypeScript
│   └── src/
│       ├── components/      # 20 reusable UI components (ui, forms, common, layout)
│       ├── constants/       # API URL, Routes, Error Codes
│       ├── contexts/        # AuthContext, ThemeContext
│       ├── hooks/           # useAuth, useDebounce, usePagination, useModal
│       ├── layouts/         # PublicLayout, OwnerLayout, TenantLayout (<Outlet />)
│       ├── pages/           # auth, public, owner (contracts hoàn chỉnh), tenant
│       ├── routes/          # AppRouter, ProtectedRoute
│       ├── services/        # apiClient, propertyService, roomService, publicRoomService, contactRequestService, contractService
│       ├── store/           # Redux Toolkit store & slices/contractSlice
│       ├── types/
│       └── utils/           # VND & Asia/Ho_Chi_Minh formatters
├── server/                  # Express + TypeScript (Modular Monolith)
│   ├── scripts/
│   │   └── seed.ts          # Idempotent demo seed script
│   └── src/
│       ├── config/          # env.ts (Zod), database.ts
│       ├── middlewares/     # auth.ts, validate.ts, errorHandler.ts, notFound.ts
│       ├── modules/
│       │   ├── users/       # User model (§11.1)
│       │   ├── properties/  # Property CRUD, upload and ownership checks (§11.2)
│       │   ├── rooms/       # Room CRUD, public listing and upload (§11.3)
│       │   ├── contact-requests/ # Guest contact requests and owner-scoped listing (§8.8)
│       │   ├── meter-readings/ # MeterReading model (§11.5)
│       │   └── contracts/   # Contract Management FULL (model, validation, service, controller, route, tests)
│       ├── types/
│       └── utils/           # AppError, errorCodes, apiResponse, asyncHandler, date, objectId
└── docs/
    ├── PROJECT_HANDBOOK_V1.1.1.md
    └── AI_CONTEXT_V1.1.1.md
```

## 3. Hướng dẫn cài đặt & chạy local

### Yêu cầu môi trường
- Node.js >= 20
- MongoDB Atlas (hoặc MongoDB local chạy ở chế độ Replica Set để hỗ trợ Transaction)

### Backend (`server/`)
```bash
cd server
cp .env.example .env
# Điền MONGODB_URI, JWT_SECRET, CLIENT_URL vào .env
npm install
npm run seed      # Nạp dữ liệu mẫu (idempotent)
npm run dev       # Chạy tại http://localhost:5000/api/v1
```

Các lệnh kiểm tra Backend:
```bash
npm run build     # Kiểm tra TypeScript & biên dịch ra dist/
npm test          # Chạy Vitest + Supertest
```

### Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
npm run dev       # Chạy tại http://localhost:5173
```

Các lệnh kiểm tra Frontend:
```bash
npm run build     # Kiểm tra TypeScript (tsc -b) & build production
```

## 4. Tài khoản Demo (sau khi chạy `npm run seed`)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Owner | `owner@example.com` | `Owner@123456` |
| Owner 2 (test 403) | `owner2@example.com` | `Owner@123456` |
| Tenant | `tenant@example.com` | `Tenant@123456` |
| Tenant 2 | `tenant2@example.com` | `Tenant@123456` |

## 5. Quy tắc Git & Bảo vệ nhánh `main`

- Không push trực tiếp vào `main`. Mọi thay đổi bắt buộc tạo nhánh riêng và gửi Pull Request.
- `.github/CODEOWNERS` chỉ định Tech Lead (`@luuthanhlam04-cloud`) duyệt mọi PR.
- Xem chi tiết đặc tả nghiệp vụ và quy tắc phát triển tại `docs/PROJECT_HANDBOOK_V1.1.1.md` và `docs/AI_CONTEXT_V1.1.1.md`.
