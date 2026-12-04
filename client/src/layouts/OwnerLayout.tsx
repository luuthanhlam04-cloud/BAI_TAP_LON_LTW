import {
  Building2,
  CreditCard,
  DoorOpen,
  FileSignature,
  Gauge,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar, type SidebarNavItem } from '../components/layout/Sidebar';
import { ROUTES } from '../constants/routes';

const OWNER_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: 'Tổng quan',
    to: ROUTES.OWNER_DASHBOARD,
    icon: <LayoutDashboard className="h-4 w-4" />,
    end: true,
  },
  {
    label: 'Nhà trọ',
    to: ROUTES.OWNER_PROPERTIES,
    icon: <Building2 className="h-4 w-4" />,
  },
  {
    label: 'Phòng trọ',
    to: ROUTES.OWNER_ROOMS,
    icon: <DoorOpen className="h-4 w-4" />,
  },
  {
    label: 'Hợp đồng',
    to: ROUTES.OWNER_CONTRACTS,
    icon: <FileSignature className="h-4 w-4" />,
  },
  {
    label: 'Chỉ số điện nước',
    to: ROUTES.OWNER_METERS,
    icon: <Gauge className="h-4 w-4" />,
  },
  {
    label: 'Hóa đơn',
    to: ROUTES.OWNER_INVOICES,
    icon: <Receipt className="h-4 w-4" />,
  },
  {
    label: 'Thanh toán',
    to: ROUTES.OWNER_PAYMENTS,
    icon: <CreditCard className="h-4 w-4" />,
  },
  {
    label: 'Bảo trì',
    to: ROUTES.OWNER_MAINTENANCE,
    icon: <Wrench className="h-4 w-4" />,
  },
  {
    label: 'Liên hệ khách',
    to: ROUTES.OWNER_CONTACTS,
    icon: <MessageSquare className="h-4 w-4" />,
  },
];

export function OwnerLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar
        brandTitle="Quản lý Nhà trọ"
        brandSubtitle="Khu vực Chủ nhà (Owner)"
        items={OWNER_NAV_ITEMS}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          title="Owner Portal"
        />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
