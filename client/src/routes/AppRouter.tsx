import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loading } from '../components/common/Loading';
import { ROUTES } from '../constants/routes';
import { ProtectedRoute } from './ProtectedRoute';

// Route-level code splitting giảm kích thước bundle tải lần đầu
const PublicLayout = lazy(() =>
  import('../layouts/PublicLayout').then((m) => ({ default: m.PublicLayout }))
);
const OwnerLayout = lazy(() =>
  import('../layouts/OwnerLayout').then((m) => ({ default: m.OwnerLayout }))
);
const TenantLayout = lazy(() =>
  import('../layouts/TenantLayout').then((m) => ({ default: m.TenantLayout }))
);

const HomePage = lazy(() =>
  import('../pages/public/HomePage').then((m) => ({ default: m.HomePage }))
);
const ForbiddenPage = lazy(() =>
  import('../pages/public/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage }))
);
const NotFoundPage = lazy(() =>
  import('../pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ModulePlaceholderPage = lazy(() =>
  import('../pages/common/ModulePlaceholderPage').then((m) => ({
    default: m.ModulePlaceholderPage,
  }))
);

// Contract Management — Tech Lead (Lâm)
const ContractListPage = lazy(() =>
  import('../pages/owner/contracts/ContractListPage').then((m) => ({
    default: m.ContractListPage,
  }))
);
const ContractCreatePage = lazy(() =>
  import('../pages/owner/contracts/ContractCreatePage').then((m) => ({
    default: m.ContractCreatePage,
  }))
);
const ContractDetailPage = lazy(() =>
  import('../pages/owner/contracts/ContractDetailPage').then((m) => ({
    default: m.ContractDetailPage,
  }))
);

/**
 * Hệ thống định tuyến toàn dự án theo Project Handbook V1.1.1 §18:
 * - Nested routes với PublicLayout, OwnerLayout, TenantLayout + <Outlet />
 * - Dynamic routes (:id)
 * - Protected routes theo trạng thái đăng nhập, mustChangePassword và Role
 * - Code splitting bằng React.lazy + Suspense
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading fullPage label="Đang tải trang..." />}>
        <Routes>
          {/* 18.1 Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route
              path={ROUTES.PUBLIC_ROOMS}
              element={
                <ModulePlaceholderPage
                  title="Danh sách phòng trống"
                  moduleOwner="Thành viên 3 — Property & Room Management"
                  handbookSection="§15.3 & §18.1"
                  description="Khách tìm kiếm và lọc phòng trống theo giá, diện tích."
                />
              }
            />
            <Route
              path={ROUTES.PUBLIC_ROOM_DETAIL}
              element={
                <ModulePlaceholderPage
                  title="Chi tiết phòng công khai"
                  moduleOwner="Thành viên 3 — Property & Room Management"
                  handbookSection="§15.3 & §15.10"
                  description="Xem chi tiết phòng trống và gửi yêu cầu liên hệ."
                />
              }
            />
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
            <Route path={ROUTES.NOT_FOUND} element={<NotFoundPage />} />

            {/* Route đổi mật khẩu bắt buộc cho Tenant lần đầu (Handbook §15.1) */}
            <Route element={<ProtectedRoute />}>
              <Route
                path={ROUTES.CHANGE_PASSWORD}
                element={
                  <ModulePlaceholderPage
                    title="Đổi mật khẩu tài khoản"
                    moduleOwner="Thành viên 2 — Authentication & User Management"
                    handbookSection="§15.1 & §15.4"
                    description="Tenant bắt buộc đổi mật khẩu tạm ở lần đăng nhập đầu tiên."
                  />
                }
              />
            </Route>
          </Route>

          {/* 18.2 Owner Routes */}
          <Route element={<ProtectedRoute allowedRoles={['OWNER']} />}>
            <Route element={<OwnerLayout />}>
              <Route
                path={ROUTES.OWNER_DASHBOARD}
                element={
                  <ModulePlaceholderPage
                    title="Tổng quan quản lý (Owner Dashboard)"
                    moduleOwner="Thành viên 6 — Maintenance & Dashboard"
                    handbookSection="§15.11 & §35"
                    description="Thống kê phòng trống/đang thuê, doanh thu thực thu theo tháng và hóa đơn quá hạn."
                  />
                }
              />

              {/* Property & Room (Thành viên 3) */}
              <Route
                path={ROUTES.OWNER_PROPERTIES}
                element={
                  <ModulePlaceholderPage
                    title="Quản lý nhà trọ"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.2"
                    description="Danh sách các cơ sở nhà trọ thuộc quyền quản lý của Chủ nhà."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_PROPERTIES_NEW}
                element={
                  <ModulePlaceholderPage
                    title="Tạo nhà trọ mới"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.2"
                    description="Thêm cơ sở nhà trọ mới."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_PROPERTY_DETAIL}
                element={
                  <ModulePlaceholderPage
                    title="Chi tiết nhà trọ"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.2"
                    description="Thông tin chi tiết và danh sách phòng của cơ sở."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_ROOMS}
                element={
                  <ModulePlaceholderPage
                    title="Quản lý phòng trọ"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.3"
                    description="Danh sách phòng, giá thuê, tiện ích và trạng thái."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_ROOMS_NEW}
                element={
                  <ModulePlaceholderPage
                    title="Tạo phòng trọ mới"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.3 & §22"
                    description="Thêm phòng mới với trạng thái mặc định AVAILABLE."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_ROOM_DETAIL}
                element={
                  <ModulePlaceholderPage
                    title="Chi tiết phòng trọ"
                    moduleOwner="Thành viên 3 — Property & Room Management"
                    handbookSection="§15.3"
                    description="Cập nhật thông tin và hình ảnh phòng trọ."
                  />
                }
              />

              {/* Contract Management — Tech Lead (Lâm) FULL IMPLEMENTATION */}
              <Route path={ROUTES.OWNER_CONTRACTS} element={<ContractListPage />} />
              <Route path={ROUTES.OWNER_CONTRACTS_NEW} element={<ContractCreatePage />} />
              <Route path={ROUTES.OWNER_CONTRACT_DETAIL} element={<ContractDetailPage />} />

              {/* Meter & Billing (Thành viên 4) */}
              <Route
                path={ROUTES.OWNER_METERS}
                element={
                  <ModulePlaceholderPage
                    title="Ghi chỉ số điện nước"
                    moduleOwner="Thành viên 4 — Meter Reading & Billing"
                    handbookSection="§15.6 & §25"
                    description="Nhập chỉ số điện nước hàng tháng theo từng hợp đồng ACTIVE."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_INVOICES}
                element={
                  <ModulePlaceholderPage
                    title="Quản lý hóa đơn"
                    moduleOwner="Thành viên 4 — Meter Reading & Billing"
                    handbookSection="§15.7 & §26"
                    description="Phát hành hóa đơn và theo dõi trạng thái thanh toán."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_INVOICE_DETAIL}
                element={
                  <ModulePlaceholderPage
                    title="Chi tiết hóa đơn"
                    moduleOwner="Thành viên 4 — Meter Reading & Billing"
                    handbookSection="§15.7"
                    description="Xem chi tiết các khoản tiền snapshot trên hóa đơn."
                  />
                }
              />

              {/* Payment (Thành viên 5) */}
              <Route
                path={ROUTES.OWNER_PAYMENTS}
                element={
                  <ModulePlaceholderPage
                    title="Lịch sử thanh toán"
                    moduleOwner="Thành viên 5 — Tenant Portal & Payment"
                    handbookSection="§15.8 & §27"
                    description="Ghi nhận thanh toán toàn bộ hóa đơn và tra cứu lịch sử thu tiền."
                  />
                }
              />

              {/* Maintenance & Contacts (Thành viên 6 / 3) */}
              <Route
                path={ROUTES.OWNER_MAINTENANCE}
                element={
                  <ModulePlaceholderPage
                    title="Quản lý yêu cầu bảo trì"
                    moduleOwner="Thành viên 6 — Maintenance & Dashboard"
                    handbookSection="§15.9 & §29"
                    description="Tiếp nhận và cập nhật trạng thái xử lý yêu cầu sửa chữa."
                  />
                }
              />
              <Route
                path={ROUTES.OWNER_CONTACTS}
                element={
                  <ModulePlaceholderPage
                    title="Yêu cầu liên hệ từ khách"
                    moduleOwner="Thành viên 3 / 6 — Contact Requests"
                    handbookSection="§15.10 & §8.8"
                    description="Danh sách khách tìm phòng để lại thông tin liên hệ."
                  />
                }
              />
            </Route>
          </Route>

          {/* 18.3 Tenant Routes */}
          <Route element={<ProtectedRoute allowedRoles={['TENANT']} />}>
            <Route element={<TenantLayout />}>
              <Route
                path={ROUTES.TENANT_DASHBOARD}
                element={
                  <ModulePlaceholderPage
                    title="Tổng quan người thuê"
                    moduleOwner="Thành viên 5 — Tenant Portal & Payment"
                    handbookSection="§18.3"
                    description="Xem nhanh thông tin phòng đang thuê và hóa đơn gần nhất."
                  />
                }
              />
              <Route
                path={ROUTES.TENANT_CONTRACT}
                element={
                  <ModulePlaceholderPage
                    title="Hợp đồng của tôi"
                    moduleOwner="Thành viên 5 — Tenant Portal & Payment"
                    handbookSection="§15.5 & §18.3"
                    description="Xem hợp đồng đang hiệu lực và lịch sử hợp đồng qua GET /api/v1/tenant/contracts."
                  />
                }
              />
              <Route
                path={ROUTES.TENANT_INVOICES}
                element={
                  <ModulePlaceholderPage
                    title="Hóa đơn của tôi"
                    moduleOwner="Thành viên 5 — Tenant Portal & Payment"
                    handbookSection="§15.7 & §28"
                    description="Danh sách hóa đơn hàng tháng của người thuê."
                  />
                }
              />
              <Route
                path={ROUTES.TENANT_INVOICE_DETAIL}
                element={
                  <ModulePlaceholderPage
                    title="Chi tiết hóa đơn"
                    moduleOwner="Thành viên 5 — Tenant Portal & Payment"
                    handbookSection="§15.7"
                    description="Chi tiết các khoản phí theo snapshot hợp đồng."
                  />
                }
              />
              <Route
                path={ROUTES.TENANT_MAINTENANCE}
                element={
                  <ModulePlaceholderPage
                    title="Yêu cầu bảo trì của tôi"
                    moduleOwner="Thành viên 6 — Maintenance & Dashboard"
                    handbookSection="§15.9 & §29"
                    description="Theo dõi các yêu cầu sửa chữa đã gửi."
                  />
                }
              />
              <Route
                path={ROUTES.TENANT_MAINTENANCE_NEW}
                element={
                  <ModulePlaceholderPage
                    title="Gửi yêu cầu bảo trì"
                    moduleOwner="Thành viên 6 — Maintenance & Dashboard"
                    handbookSection="§15.9 & §29"
                    description="Gửi yêu cầu sửa chữa kèm ảnh minh họa cho phòng đang thuê."
                  />
                }
              />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to={ROUTES.NOT_FOUND} replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
