import { StatusLabel } from '../../../components/common/StatusLabel';
import { Badge } from '../../../components/ui/Badge';
import type { Invoice } from '../../../types/billing';

// Dùng cờ quá hạn của Backend và giữ nguyên trạng thái thanh toán trong dữ liệu.
export function InvoiceStatusBadge({ status: trangThai, isOverdue: quaHan }: Pick<Invoice, 'status' | 'isOverdue'>) {
  if (trangThai === 'UNPAID' && quaHan) return <Badge variant="danger" dot>Quá hạn</Badge>;

  return <StatusLabel status={trangThai} />;
}
