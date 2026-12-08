import { Eye } from 'lucide-react';
import { Table, type TableColumn } from '../../../../components/common/Table';
import { Button } from '../../../../components/ui/Button';
import type { Payment, PaymentInvoiceRef } from '../../../../types/payment';
import type { PropertyRef, TenantSummary } from '../../../../types/room';
import { formatDateTimeVN, formatVnd } from '../../../../utils/format';
import { PAYMENT_METHOD_LABELS } from '../../../../utils/invoice';

export interface PaymentTableProps {
  items: Payment[];
  onViewDetail: (payment: Payment) => void;
}

export function PaymentTable({ items, onViewDetail }: PaymentTableProps) {
  const columns: TableColumn<Payment>[] = [
    {
      key: 'period',
      header: 'Kỳ hóa đơn',
      render: (p) => {
        const inv =
          typeof p.invoiceId === 'object' ? (p.invoiceId as PaymentInvoiceRef) : null;
        return (
          <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {inv?.period ?? '—'}
          </span>
        );
      },
    },
    {
      key: 'room',
      header: 'Phòng / Người thuê',
      render: (p) => {
        const inv =
          typeof p.invoiceId === 'object' ? (p.invoiceId as PaymentInvoiceRef) : null;
        const room =
          inv && typeof inv.roomId === 'object' ? inv.roomId : null;
        const prop =
          room && typeof room.propertyId === 'object'
            ? (room.propertyId as PropertyRef)
            : null;
        const tenant =
          inv && typeof inv.tenantId === 'object'
            ? (inv.tenantId as TenantSummary)
            : null;

        return (
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {room?.name ?? '—'} {prop ? `(${prop.name})` : ''}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tenant ? `${tenant.fullName} · ${tenant.phone}` : '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'method',
      header: 'Phương thức',
      render: (p) => (
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền đã thu',
      className: 'text-right',
      render: (p) => (
        <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          {formatVnd(p.amount)}
        </span>
      ),
    },
    {
      key: 'paidAt',
      header: 'Thời gian thu',
      render: (p) => <span className="text-sm tabular-nums">{formatDateTimeVN(p.paidAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      render: (p) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="h-4 w-4" />}
          onClick={() => onViewDetail(p)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return <Table columns={columns} data={items} rowKey={(p) => p.id} />;
}
