import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import type { UserRole } from "../types/auth";

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="p-8 text-center">Đang kiểm tra đăng nhập...</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/forbidden" replace />;

  const isChangePasswordPage = location.pathname === "/change-password";
  if (user.role === "TENANT" && user.mustChangePassword && !isChangePasswordPage) {
    return <Navigate to="/change-password" replace />;
  }
  if (user.role === "TENANT" && !user.mustChangePassword && isChangePasswordPage) {
    return <Navigate to="/tenant" replace />;
  }
  return <Outlet />;
}
