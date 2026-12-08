import { Building2, Moon, Sun } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { ROUTES } from '../constants/routes';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../hooks/useAuth';

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const dashboardRoute =
    user?.role === 'OWNER' ? ROUTES.OWNER_DASHBOARD : ROUTES.TENANT_DASHBOARD;

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f7f5] dark:bg-[#0c0f14]">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-900/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Nhà Trọ An Cư
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium sm:flex">
            <NavLink
              to={ROUTES.HOME}
              end
              className={({ isActive }) =>
                isActive
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }
            >
              Trang chủ
            </NavLink>
            <NavLink
              to={ROUTES.PUBLIC_ROOMS}
              className={({ isActive }) =>
                isActive
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }
            >
              Tìm phòng trống
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Chuyển đổi giao diện"
              className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            {isAuthenticated ? (
              <Link to={dashboardRoute}>
                <Button size="sm">Khu vực quản lý</Button>
              </Link>
            ) : (
              <Link to={ROUTES.LOGIN}>
                <Button size="sm">Đăng nhập</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-stone-200/80 bg-white py-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:px-6 dark:text-zinc-400">
          <span>Nhà Trọ An Cư — Quản lý phòng trọ, hợp đồng & hóa đơn hàng tháng</span>
          <span>© 2026</span>
        </div>
      </footer>
    </div>
  );
}
