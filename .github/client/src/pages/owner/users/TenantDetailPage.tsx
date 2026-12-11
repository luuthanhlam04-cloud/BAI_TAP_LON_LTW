import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { userService } from "../../../services/user.service";
import type { AuthUser } from "../../../types/auth";

export default function TenantDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { userService.getTenant(id).then(setTenant).catch((err) => { const e = err as { response?: { data?: { error?: { message?: string } } } }; setError(e.response?.data?.error?.message ?? "Không tải được tài khoản."); }).finally(() => setLoading(false)); }, [id]);

  async function deactivate() {
    if (!tenant || !window.confirm(`Vô hiệu hóa ${tenant.fullName}?`)) return;
    try { await userService.deactivateTenant(tenant.id); navigate("/owner/tenants", { replace: true }); }
    catch (err) { const e = err as { response?: { data?: { error?: { message?: string } } } }; setError(e.response?.data?.error?.message ?? "Không thể vô hiệu hóa tài khoản."); }
  }

  if (loading) return <p className="p-6">Đang tải...</p>;
  if (!tenant) return <section className="space-y-3 p-6"><p role="alert" className="text-red-700">{error || "Không tìm thấy người thuê."}</p><Link to="/owner/tenants" className="underline">Quay lại</Link></section>;
  return <section className="max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-bold">Thông tin người thuê</h1>{error && <p role="alert" className="text-red-700">{error}</p>}<dl className="grid grid-cols-2 gap-4 rounded-xl border bg-white p-5 text-sm"><dt className="text-slate-500">Họ tên</dt><dd>{tenant.fullName}</dd><dt className="text-slate-500">Email</dt><dd>{tenant.email}</dd><dt className="text-slate-500">Điện thoại</dt><dd>{tenant.phone}</dd><dt className="text-slate-500">Trạng thái</dt><dd>{tenant.isActive ? "Hoạt động" : "Đã vô hiệu hóa"}</dd><dt className="text-slate-500">Đổi mật khẩu lần đầu</dt><dd>{tenant.mustChangePassword ? "Chưa hoàn thành" : "Đã hoàn thành"}</dd></dl><div className="flex gap-3"><Link to="/owner/tenants" className="rounded-lg border px-4 py-2">Quay lại</Link>{tenant.isActive && <button onClick={() => void deactivate()} className="rounded-lg bg-red-700 px-4 py-2 text-white">Vô hiệu hóa tài khoản</button>}</div></section>;
}
