import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/auth.service";
import { useAuth } from "../../contexts/AuthContext";

export default function ChangePasswordPage() {
  const { user, refreshMe, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(""); setSuccess("");
    if (newPassword.length < 8) { setError("Mật khẩu mới phải có ít nhất 8 ký tự."); return; }
    if (newPassword !== confirmPassword) { setError("Mật khẩu xác nhận không khớp."); return; }
    setSubmitting(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      const updatedUser = await refreshMe();
      setSuccess("Đổi mật khẩu thành công.");
      navigate(updatedUser?.role === "OWNER" ? "/owner" : "/tenant", { replace: true });
    } catch (submitError) {
      const value = submitError as { response?: { data?: { error?: { message?: string } } } };
      setError(value.response?.data?.error?.message ?? "Không thể đổi mật khẩu.");
    } finally { setSubmitting(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold">{user?.mustChangePassword ? "Đổi mật khẩu lần đầu" : "Đổi mật khẩu"}</h1>
        {user?.mustChangePassword && <p className="text-sm text-amber-700">Bạn cần đổi mật khẩu được cấp trước khi sử dụng hệ thống.</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {success && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
        <label className="block text-sm font-medium">Mật khẩu hiện tại<input required type="password" autoComplete="current-password" className="mt-1 w-full rounded-lg border p-3" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
        <label className="block text-sm font-medium">Mật khẩu mới<input required minLength={8} type="password" autoComplete="new-password" className="mt-1 w-full rounded-lg border p-3" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
        <label className="block text-sm font-medium">Nhập lại mật khẩu mới<input required minLength={8} type="password" autoComplete="new-password" className="mt-1 w-full rounded-lg border p-3" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></label>
        <button disabled={submitting} className="w-full rounded-lg bg-slate-900 p-3 font-semibold text-white disabled:opacity-60">{submitting ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}</button>
        {!user?.mustChangePassword && <button type="button" onClick={logout} className="w-full text-sm text-slate-500 underline">Đăng xuất</button>}
      </form>
    </main>
  );
}
