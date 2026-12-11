import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loading } from '../../components/common/Loading';
import { StatusLabel } from '../../components/common/StatusLabel';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  clearSelectedTenantInvoice,
  fetchTenantInvoiceById,
} from '../../store/slices/tenantPortalSlice';
import type { InvoiceRoomRef } from '../../types/invoice';
import type { PropertyRef, TenantSummary } from '../../types/room';
import {
  formatDateTimeVN,
  formatDateVN,
  formatNumberVN,
  formatVnd,
} from '../../utils/format';
import { computeIsOverdue, PAYMENT_METHOD_LABELS } from '../../utils/invoice';

export function TenantInvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { selectedInvoice, invoiceDetailStatus, invoiceDetailError } = useAppSelector(
    (state) => state.tenantPortal
  );

  useEffect(() => {
    if (id) {
      void dispatch(fetchTenantInvoiceById(id));
    }
    return () => {
      dispatch(clearSelectedTenantInvoice());
    };
  }, [dispatch, id]);

  if (invoiceDetailStatus === 'loading' || (!selectedInvoice && !invoiceDetailError)) {
    return <Loading label="Đang tải chi tiết hóa đơn..." />;
  }

  if (invoiceDetailError || !selectedInvoice) {
    return (
      <div className="space-y-4">
        <Link to={ROUTES.TENANT_INVOICES}>
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Quay lại danh sách hóa đơn
          </Button>
        </Link>
        <Alert variant="danger">{invoiceDetailError ?? 'Không tìm thấy hóa đơn.'}</Alert>
      </div>
    );
  }

  const room =
    typeof selectedInvoice.roomId === 'object'
      ? (selectedInvoice.roomId as InvoiceRoomRef)
      : null;
  const prop =
    room && typeof room.propertyId === 'object'
      ? (room.propertyId as PropertyRef)
      : null;
  const owner =
    typeof selectedInvoice.ownerId === 'object'
      ? (selectedInvoice.ownerId as TenantSummary)
      : null;
  const overdue = computeIsOverdue(
    selectedInvoice.status,
    selectedInvoice.dueDate,
    selectedInvoice.isOverdue
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Chi tiết hóa đơn kỳ ${selectedInvoice.period}`}
        subtitle={`${room?.name ?? 'Phòng'}${prop ? ` — ${prop.name}` : ''}`}
        action={
          <Link to={ROUTES.TENANT_INVOICES}>
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Danh sách hóa đơn
            </Button>
          </Link>
        }
      />

      {overdue && (
        <Alert variant="danger" title="Hóa đơn đã quá hạn thanh toán">
          Hạn đóng là {formatDateVN(selectedInvoice.dueDate)}. Vui lòng liên hệ chủ nhà{' '}
          {owner ? `${owner.fullName} (${owner.phone})` : ''} để hoàn tất thanh toán.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Chi tiết các khoản phí"
            subtitle="Số liệu chi tiết tại thời điểm phát hành hóa đơn"
            action={
              <div className="flex items-center gap-2">
                {overdue ? (
                  <Badge variant="danger">Quá hạn</Badge>
                ) : (
                  <StatusLabel status={selectedInvoice.status} />
                )}
              </div>
            }
          />
          <CardBody className="space-y-5">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                <thead>
                  <tr className="text-left text-xs uppercase text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-4">Khoản mục</th>
                    <th className="py-2 px-4">Chi tiết</th>
                    <th className="py-2 pl-4 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  <tr>
                    <td className="py-3 pr-4 font-medium">Tiền thuê phòng</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      Giá cố định theo hợp đồng
                    </td>
                    <td className="py-3 pl-4 text-right font-medium tabular-nums">
                      {formatVnd(selectedInvoice.rentAmount)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium">Tiền điện</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatNumberVN(selectedInvoice.electricity.previous)} →{' '}
                      {formatNumberVN(selectedInvoice.electricity.current)} (
                      {formatNumberVN(selectedInvoice.electricity.usage)} kWh ×{' '}
                      {formatVnd(selectedInvoice.electricity.unitPrice)})
                    </td>
                    <td className="py-3 pl-4 text-right font-medium tabular-nums">
                      {formatVnd(selectedInvoice.electricity.amount)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium">Tiền nước</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatNumberVN(selectedInvoice.water.previous)} →{' '}
                      {formatNumberVN(selectedInvoice.water.current)} (
                      {formatNumberVN(selectedInvoice.water.usage)} đơn vị ×{' '}
                      {formatVnd(selectedInvoice.water.unitPrice)})
                    </td>
                    <td className="py-3 pl-4 text-right font-medium tabular-nums">
                      {formatVnd(selectedInvoice.water.amount)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium">Phí dịch vụ</td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      Phí cố định hàng tháng
                    </td>
                    <td className="py-3 pl-4 text-right font-medium tabular-nums">
                      {formatVnd(selectedInvoice.serviceFee)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-slate-700">
                    <td colSpan={2} className="py-3 pr-4 text-base font-semibold">
                      Tổng cộng
                    </td>
                    <td className="py-3 pl-4 text-right text-lg font-bold tabular-nums text-teal-600 dark:text-teal-400">
                      {formatVnd(selectedInvoice.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Thông tin chung" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Ngày phát hành</span>
                <span className="tabular-nums">{formatDateVN(selectedInvoice.issuedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Hạn thanh toán</span>
                <span className="font-medium tabular-nums">{formatDateVN(selectedInvoice.dueDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Chủ nhà</span>
                <span>{owner ? `${owner.fullName} (${owner.phone})` : '—'}</span>
              </div>
            </CardBody>
          </Card>

          {selectedInvoice.status === 'PAID' && selectedInvoice.payment && (
            <Card>
              <CardHeader
                title="Xác nhận thanh toán"
                action={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              />
              <CardBody className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Số tiền đã trả</span>
                  <span className="font-semibold tabular-nums text-emerald-600">
                    {formatVnd(selectedInvoice.payment.amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Phương thức</span>
                  <span>
                    {PAYMENT_METHOD_LABELS[selectedInvoice.payment.method] ??
                      selectedInvoice.payment.method}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Thời gian</span>
                  <span className="tabular-nums">{formatDateTimeVN(selectedInvoice.payment.paidAt)}</span>
                </div>
                {selectedInvoice.payment.note && (
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Ghi chú: </span>
                    <span>{selectedInvoice.payment.note}</span>
                  </div>
                )}
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
