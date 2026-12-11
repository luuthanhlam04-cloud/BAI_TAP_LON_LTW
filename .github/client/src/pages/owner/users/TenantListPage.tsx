import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { userService } from "../../../services/user.service";
import type { AuthUser } from "../../../types/auth";

export default function TenantListPage() {
  const [items, setItems] = useState<AuthUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const result = await userService.listTenants(page);
      setItems(result.items); setTotalPages(Math.max(1, result.meta.totalPages));
    } catch (err) {
      const value = err as { response?: { data?: { error?: { message?: string } } } };
      setError(value.response?.data?.error?.message ?? "Không tải được danh sách người thuê.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [page]);

  async function handleDeactivate(tenant: AuthUser) {
    if (!window.confirm(`Vô hiệu hóa tài khoản ${tenant.fullName}?`)) return;
    try {
      await userService.deactivateTenant(tenant.id);
      await load();
    } catch (err) {
      const value = err as { response?: { data?: { error?: { message?: string } } } };
      setError(value.response?.data?.error?.message ?? "Không thể vô hiệu hóa tài khoản.");
    }
  }

  return (
    <section className="space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Quản lý người thuê</h1><p className="text-sm text-slate-500">Danh sách Tenant thuộc phạm vi quản lý của bạn.</p></div><Link to="/owner/tenants/new" className="rounded-lg bg-slate-900 px-4 py-2 text-white">+ Tạo người thuê</Link></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-xl border bg-white">
        {loading ? <p className="p-6">Đang tải...</p> : items.length === 0 ? <p className="p-6 text-slate-500">Chưa có người thuê thuộc phạm vi quản lý. Tenant chỉ được đưa vào danh sách sau khi liên kết với Contract của bạn.</p> : <table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">Họ tên</th><th className="p-3">Email</th><th className="p-3">Số điện thoại</th><th className="p-3">Trạng thái</th><th className="p-3">Thao tác</th></tr></thead><tbody>{items.map((item) => <tr key={item.id} className="border-t"><td className="p-3 font-medium">{item.fullName}</td><td className="p-3">{item.email}</td><td className="p-3">{item.phone}</td><td className="p-3">{item.isActive ? "Hoạt động" : "Đã vô hiệu hóa"}{item.mustChangePassword ? " · Chờ đổi mật khẩu" : ""}</td><td className="space-x-3 p-3"><Link className="underline" to={`/owner/tenants/${item.id}`}>Chi tiết</Link>{item.isActive && <button className="text-red-700 underline" onClick={() => void handleDeactivate(item)}>Vô hiệu hóa</button>}</td></tr>)}</tbody></table>}
      </div>
      <div className="flex items-center justify-end gap-3"><button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Trước</button><span className="text-sm">Trang {page}/{totalPages}</span><button disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Sau</button></div>
    </section>
  );
}
