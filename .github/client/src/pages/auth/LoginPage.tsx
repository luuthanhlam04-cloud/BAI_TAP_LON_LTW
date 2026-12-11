import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

function getErrorMessage(error: unknown) {
  const value = error as { response?: { data?: { error?: { message?: string } } } };
  return value.response?.data?.error?.message ?? "Không thể đăng nhập. Vui lòng thử lại.";
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={user.mustChangePassword ? "/change-password" : user.role === "OWNER" ? "/owner" : "/tenant"} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(loggedIn.mustChangePassword ? "/change-password" : from || (loggedIn.role === "OWNER" ? "/owner" : "/tenant"), { replace: true });
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow">
        <div><h1 className="text-2xl font-bold text-slate-900">Đăng nhập</h1><p className="mt-1 text-sm text-slate-500">Hệ thống quản lý nhà trọ</p></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <label className="block text-sm font-medium">Email<input className="mt-1 w-full rounded-lg border p-3" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block text-sm font-medium">Mật khẩu<input className="mt-1 w-full rounded-lg border p-3" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button disabled={submitting} className="w-full rounded-lg bg-slate-900 p-3 font-semibold text-white disabled:opacity-60">{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</button>
        <p className="text-xs text-slate-500">Khách chưa có tài khoản có thể <Link className="underline" to="/rooms">xem phòng trống</Link>.</p>
      </form>
    </main>
  );
}
