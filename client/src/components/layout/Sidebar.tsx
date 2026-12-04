import { Building2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon: ReactNode;
  end?: boolean;
}

export interface SidebarProps {
  brandTitle: string;
  brandSubtitle: string;
  items: SidebarNavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  brandTitle,
  brandSubtitle,
  items,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-900">
      <div className="flex h-16 items-center justify-between border-b border-stone-200/80 px-5 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {brandTitle}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {brandSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng menu"
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-stone-100 lg:hidden dark:hover:bg-zinc-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Điều hướng chính">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'text-zinc-600 hover:bg-stone-100/80 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
              }`
            }
          >
            <span className="shrink-0 opacity-85">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 border-r border-stone-200/90 lg:block dark:border-zinc-800">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/45"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
