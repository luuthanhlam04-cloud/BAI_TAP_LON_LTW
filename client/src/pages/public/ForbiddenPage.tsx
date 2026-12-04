import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';

export function ForbiddenPage() {
  const { user } = useAuth();
  const homeTarget =
    user?.role === 'OWNER'
      ? ROUTES.OWNER_DASHBOARD
      : user?.role === 'TENANT'
        ? ROUTES.TENANT_DASHBOARD
        : ROUTES.HOME;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="rounded-xl border border-rose-200/80 bg-rose-50 p-3 text-rose-600 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        Bạn không có quyền truy cập khu vực này
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
        Vui lòng quay về trang phù hợp với tài khoản đang đăng nhập của bạn.
      </p>
      <Link to={homeTarget} className="mt-6">
        <Button>Quay lại trang chính</Button>
      </Link>
    </div>
  );
}
