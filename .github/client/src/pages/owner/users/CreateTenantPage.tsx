import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { userService } from "../../../services/user.service";
import type { AuthUser } from "../../../types/auth";

export default function CreateTenantPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [created, setCreated] = useState<{ user: AuthUser; temporaryPassword: string } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); setError(""); setSubmitting(true);
    try {
      const result = await userService.createTenant({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim() });
      setCreated(result);
    } catch (err) {
      const value = err as { response?: { data?: { error?: { message?: string } } } };
      setError(value.response?.data?.error?.message ?? "Không thể tạo tài khoản.");
    } finally { setSubmitting(false); }
  }

  if (created) return <section className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-2xl font-bold">Đã tạo tài khoản Tenant</h1><p>Tài khoản <strong>{created.user.fullName}</strong> đã được tạo. Mật khẩu dưới đây chỉ được cung cấp lần này; hãy chuyển an toàn cho người thuê.</p><div className="rounded-xl border bg-amber-50 p-4"><p className="mb-2 text-sm font-semibold">Mật khẩu tạm</p><code className="break-all text-lg">{created.temporaryPassword}</code><button onClick={() => void navigator.clipboard.writeText(created.temporaryPassword)} className="ml-3 rounded border px-3 py-1 text-sm">Sao chép</button></div><p className="text-sm text-slate-600">Tenant sẽ bắt buộc đổi mật khẩu khi đăng nhập lần đầu. Không thể xem lại mật khẩu này sau khi rời trang.</p><Link to="/owner/tenants" className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-white">Quay lại danh sách</Link></section>;

  return <section className="mx-auto max-w-xl space-y-5 p-6"><div><h1 className="text-2xl font-bold">Tạo tài khoản người thuê</h1><p className="text-sm text-slate-500">Backend tự sinh mật khẩu tạm; không nhập mật khẩu tại đây.</p></div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-white p-5"><label className="block text-sm font-medium">Họ và tên<input required maxLength={100} className="mt-1 w-full rounded-lg border p-3" value={fullName} onChange={(e) => setFullName(e.target.value)} /></label><label className="block text-sm font-medium">Email<input required type="email" maxLength={254} className="mt-1 w-full rounded-lg border p-3" value={email} onChange={(e) => setEmail(e.target.value)} /></label><label className="block text-sm font-medium">Số điện thoại<input required maxLength={30} className="mt-1 w-full rounded-lg border p-3" value={phone} onChange={(e) => setPhone(e.target.value)} /></label><div className="flex gap-3"><button disabled={submitting} className="rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">{submitting ? "Đang tạo..." : "Tạo tài khoản"}</button><Link to="/owner/tenants" className="rounded-lg border px-4 py-2">Hủy</Link></div></form></section>;
}
