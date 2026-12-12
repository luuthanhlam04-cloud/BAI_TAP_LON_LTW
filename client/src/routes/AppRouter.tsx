import { lazy, Suspense, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loading } from '../components/common/Loading';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../hooks/useAuth';
import { useAppDispatch } from '../store';
import { datLaiHoaDon } from '../store/slices/invoiceSlice';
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

const MeterReadingPage = lazy(() =>
  import('../pages/owner/meter-readings/MeterReadingPage').then((m) => ({ default: m.MeterReadingPage }))
);
const InvoiceListPage = lazy(() =>
  import('../pages/owner/invoices/InvoiceListPage').then((m) => ({ default: m.InvoiceListPage }))
);
const InvoiceDetailPage = lazy(() =>
  import('../pages/owner/invoices/InvoiceDetailPage').then((m) => ({ default: m.InvoiceDetailPage }))
);
const PropertyListPage = lazy(() =>
  import('../pages/owner/PropertyListPage').then((m) => ({ default: m.default }))
);
const PropertyFormPage = lazy(() =>
  import('../pages/owner/PropertyFormPage').then((m) => ({ default: m.default }))
);
const PropertyDetailPage = lazy(() =>
  import('../pages/owner/PropertyDetailPage').then((m) => ({ default: m.default }))
);
const RoomListPage = lazy(() =>
  import('../pages/owner/RoomListPage').then((m) => ({ default: m.default }))
);
const RoomFormPage = lazy(() =>
  import('../pages/owner/RoomFormPage').then((m) => ({ default: m.default }))
);
const RoomDetailPage = lazy(() =>
  import('../pages/owner/RoomDetailPage').then((m) => ({ default: m.default }))
);
const ContactRequestListPage = lazy(() =>
  import('../pages/owner/ContactRequestListPage').then((m) => ({ default: m.default }))
);
const PublicRoomListPage = lazy(() =>
  import('../pages/public/PublicRoomListPage').then((m) => ({ default: m.default }))
);
const PublicRoomDetailPage = lazy(() =>
  import('../pages/public/PublicRoomDetailPage').then((m) => ({ default: m.default }))
);

/**
 * Hệ thống định tuyến toàn dự án theo Project Handbook V1.1.1 §18:
 * - Nested routes với PublicLayout, OwnerLayout, TenantLayout + <Outlet />
 * - Dynamic routes (:id)
 * - Protected routes theo trạng thái đăng nhập, mustChangePassword và Role
 * - Code splitting bằng React.lazy + Suspense
 */
export function AppRouter() {
  const { user: nguoiDung } = useAuth();
  const guiHanhDong = useAppDispatch();
  const maChuNha = nguoiDung?.role === 'OWNER' ? nguoiDung.id : undefined;

  // Xóa dữ liệu hóa đơn của phiên trước khi trang của chủ nhà mới bắt đầu tải.
  useLayoutEffect(() => {
    guiHanhDong(datLaiHoaDon());
  }, [guiHanhDong, maChuNha]);

  return (
    <BrowserRouter>
      <Suspense fallback={<Loading fullPage label="Đang tải trang..." />}>
        <Routes>
          {/* 18.1 Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route
              path={ROUTES.PUBLIC_ROOMS}
              element={<PublicRoomListPage />}
            />
            <Route
              path={ROUTES.PUBLIC_ROOM_DETAIL}
              element={<PublicRoomDetailPage />}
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
                element={<PropertyListPage />}
              />
              <Route
                path={ROUTES.OWNER_PROPERTIES_NEW}
                element={<PropertyFormPage />}
              />
              <Route
                path={ROUTES.OWNER_PROPERTY_DETAIL}
                element={<PropertyDetailPage />}
              />
              <Route
                path={ROUTES.OWNER_PROPERTY_EDIT}
                element={<PropertyFormPage />}
              />
              <Route
                path={ROUTES.OWNER_ROOMS}
                element={<RoomListPage />}
              />
              <Route
                path={ROUTES.OWNER_ROOMS_NEW}
                element={<RoomFormPage />}
              />
              <Route
                path={ROUTES.OWNER_ROOM_DETAIL}
                element={<RoomDetailPage />}
              />
              <Route
                path={ROUTES.OWNER_ROOM_EDIT}
                element={<RoomFormPage />}
              />

              {/* Contract Management — Tech Lead (Lâm) FULL IMPLEMENTATION */}
              <Route path={ROUTES.OWNER_CONTRACTS} element={<ContractListPage />} />
              <Route path={ROUTES.OWNER_CONTRACTS_NEW} element={<ContractCreatePage />} />
              <Route path={ROUTES.OWNER_CONTRACT_DETAIL} element={<ContractDetailPage />} />

              {/* Meter & Billing (Thành viên 4) */}
              <Route
                path={ROUTES.OWNER_METERS}
                element={<MeterReadingPage />}
              />
              <Route
                path={ROUTES.OWNER_INVOICES}
                element={<InvoiceListPage />}
              />
              <Route
                path={ROUTES.OWNER_INVOICE_DETAIL}
                element={<InvoiceDetailPage />}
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
                element={<ContactRequestListPage />}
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
