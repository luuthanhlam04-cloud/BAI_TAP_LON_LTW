import { StatusLabel } from '../../../../components/common/StatusLabel';
import { Button } from '../../../../components/ui/Button';
import { Modal } from '../../../../components/ui/Modal';
import type { Payment, PaymentInvoiceRef } from '../../../../types/payment';
import type { PropertyRef, TenantSummary } from '../../../../types/room';
import { formatDateTimeVN, formatDateVN, formatVnd } from '../../../../utils/format';
import { PAYMENT_METHOD_LABELS } from '../../../../utils/invoice';

export interface PaymentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: Payment | null;
}

export function PaymentDetailModal({
  isOpen,
  onClose,
  payment,
}: PaymentDetailModalProps) {
  if (!payment) return null;

  const inv =
    typeof payment.invoiceId === 'object'
      ? (payment.invoiceId as PaymentInvoiceRef)
      : null;
  const room = inv && typeof inv.roomId === 'object' ? inv.roomId : null;
  const prop =
    room && typeof room.propertyId === 'object'
      ? (room.propertyId as PropertyRef)
      : null;
  const tenant =
    inv && typeof inv.tenantId === 'object'
      ? (inv.tenantId as TenantSummary)
      : null;
  const recorder =
    typeof payment.recordedBy === 'object' ? payment.recordedBy : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Chi tiết ghi nhận thanh toán"
      subtitle={inv ? `Hóa đơn kỳ ${inv.period}` : undefined}
      size="md"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Số tiền đã thu</span>
          <span className="text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatVnd(payment.amount)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Phương thức</span>
          <span className="font-medium">
            {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Thời gian ghi nhận</span>
          <span>{formatDateTimeVN(payment.paidAt)}</span>
        </div>
        {inv && (
          <>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Trạng thái hóa đơn</span>
              <StatusLabel status={inv.status} />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Hạn thanh toán</span>
              <span>{formatDateVN(inv.dueDate)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Phòng / Nhà trọ</span>
          <span>
            {room?.name ?? '—'}
            {prop ? ` — ${prop.name}` : ''}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Người thuê</span>
          <span>
            {tenant ? `${tenant.fullName} (${tenant.phone})` : '—'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 dark:text-slate-400">Người xác nhận</span>
          <span>{recorder ? recorder.fullName : '—'}</span>
        </div>
        {payment.note && (
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Ghi chú
            </p>
            <p className="mt-1">{payment.note}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
