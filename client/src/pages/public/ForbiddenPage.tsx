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
      <div className="rounded-full bg-red-50 p-4 text-red-600 dark:bg-red-950/60 dark:text-red-300">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-slate-100">
        403 — Không có quyền truy cập
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Tài khoản của bạn không có quyền truy cập khu vực này.
      </p>
      <Link to={homeTarget} className="mt-6">
        <Button>Quay về khu vực của bạn</Button>
      </Link>
    </div>
  );
}
