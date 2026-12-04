import {
  FileSignature,
  LayoutDashboard,
  Receipt,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar, type SidebarNavItem } from '../components/layout/Sidebar';
import { ROUTES } from '../constants/routes';

const TENANT_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: 'Tổng quan',
    to: ROUTES.TENANT_DASHBOARD,
    icon: <LayoutDashboard className="h-4 w-4" />,
    end: true,
  },
  {
    label: 'Hợp đồng của tôi',
    to: ROUTES.TENANT_CONTRACT,
    icon: <FileSignature className="h-4 w-4" />,
  },
  {
    label: 'Hóa đơn',
    to: ROUTES.TENANT_INVOICES,
    icon: <Receipt className="h-4 w-4" />,
  },
  {
    label: 'Yêu cầu bảo trì',
    to: ROUTES.TENANT_MAINTENANCE,
    icon: <Wrench className="h-4 w-4" />,
  },
];

export function TenantLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar
        brandTitle="Quản lý Nhà trọ"
        brandSubtitle="Khu vực Người thuê (Tenant)"
        items={TENANT_NAV_ITEMS}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          title="Tenant Portal"
        />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
