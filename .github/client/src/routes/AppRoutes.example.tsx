import { BrowserRouter, Navigate, Route, Routes, Outlet, Link } from "react-router-dom";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { ProtectedRoute } from "./ProtectedRoute";
import LoginPage from "../pages/auth/LoginPage";
import ChangePasswordPage from "../pages/auth/ChangePasswordPage";
import TenantListPage from "../pages/owner/users/TenantListPage";
import CreateTenantPage from "../pages/owner/users/CreateTenantPage";
import TenantDetailPage from "../pages/owner/users/TenantDetailPage";

function AppShell() {
  const { user, logout } = useAuth();
  return <div className="min-h-screen"><header className="flex items-center justify-between border-b bg-white px-6 py-3"><Link to={user?.role === "OWNER" ? "/owner" : "/tenant"} className="font-bold">Quản lý nhà trọ</Link><div className="flex items-center gap-4 text-sm">{user && <span>{user.fullName}</span>}{user && <button onClick={logout} className="underline">Đăng xuất</button>}</div></header><Outlet /></div>;
}

function ForbiddenPage() { return <main className="p-8"><h1 className="text-xl font-bold">Không có quyền truy cập</h1><Link to="/" className="underline">Về trang chủ</Link></main>; }
function Placeholder({ label }: { label: string }) { return <main className="p-8">Trang {label} — ghép nội dung module hiện có tại đây.</main>; }

export default function AppRoutesExample() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<ProtectedRoute />}>
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route element={<AppShell />}>
        <Route element={<ProtectedRoute allowedRoles={["OWNER"]} />}>
          <Route path="/owner" element={<Placeholder label="Owner Dashboard" />} />
          <Route path="/owner/tenants" element={<TenantListPage />} />
          <Route path="/owner/tenants/new" element={<CreateTenantPage />} />
          <Route path="/owner/tenants/:id" element={<TenantDetailPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={["TENANT"]} />}>
          <Route path="/tenant" element={<Placeholder label="Tenant Portal" />} />
        </Route>
      </Route>
    </Route>
    <Route path="/forbidden" element={<ForbiddenPage />} />
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="*" element={<Placeholder label="404" />} />
  </Routes></BrowserRouter></AuthProvider>;
}
