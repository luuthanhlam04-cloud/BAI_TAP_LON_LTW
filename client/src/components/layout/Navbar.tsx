import { LogOut, Menu, Moon, Sun, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

export interface NavbarProps {
  onOpenMobileMenu?: () => void;
  title?: string;
}

export function Navbar({ onOpenMobileMenu, title }: NavbarProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/95 px-4 backdrop-blur-xs lg:px-6 dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            className="rounded-lg p-2 text-zinc-600 hover:bg-stone-100 lg:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        {title && (
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
            {title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Chuyển đổi giao diện sáng/tối"
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-stone-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        {isAuthenticated && user ? (
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 border-l border-stone-200 pl-3 sm:flex dark:border-zinc-800">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <User className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {user.role === 'OWNER' ? 'Chủ nhà' : 'Người thuê'}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Đăng xuất
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={() => navigate(ROUTES.LOGIN)}>
            Đăng nhập
          </Button>
        )}
      </div>
    </header>
  );
}
