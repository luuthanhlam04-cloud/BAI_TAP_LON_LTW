import { Badge, type BadgeVariant } from '../ui/Badge';

export type DomainStatus =
  | 'ACTIVE'
  | 'ENDED'
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'PAID'
  | 'UNPAID'
  | 'NEW'
  | 'PROCESSING'
  | 'DONE'
  | 'CONTACTED'
  | 'CLOSED';

const STATUS_META: Record<DomainStatus, { label: string; variant: BadgeVariant }> = {
  ACTIVE: { label: 'Đang hiệu lực', variant: 'success' },
  ENDED: { label: 'Đã kết thúc', variant: 'neutral' },
  AVAILABLE: { label: 'Phòng trống', variant: 'info' },
  OCCUPIED: { label: 'Đang thuê', variant: 'warning' },
  PAID: { label: 'Đã thanh toán', variant: 'success' },
  UNPAID: { label: 'Chưa thanh toán', variant: 'danger' },
  NEW: { label: 'Mới tiếp nhận', variant: 'info' },
  PROCESSING: { label: 'Đang xử lý', variant: 'warning' },
  DONE: { label: 'Hoàn thành', variant: 'success' },
  CONTACTED: { label: 'Đã liên hệ', variant: 'warning' },
  CLOSED: { label: 'Đã đóng', variant: 'neutral' },
};

export interface StatusLabelProps {
  status: DomainStatus;
  className?: string;
}

export function StatusLabel({ status, className }: StatusLabelProps) {
  const meta = STATUS_META[status] ?? { label: status, variant: 'neutral' as const };
  return (
    <Badge variant={meta.variant} dot className={className}>
      {meta.label}
    </Badge>
  );
}
