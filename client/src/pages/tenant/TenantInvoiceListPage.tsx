import { Eye, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Loading } from '../../components/common/Loading';
import { Pagination } from '../../components/common/Pagination';
import { StatusLabel } from '../../components/common/StatusLabel';
import { Table, type TableColumn } from '../../components/common/Table';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { useDebounce } from '../../hooks/useDebounce';
import { usePagination } from '../../hooks/usePagination';
import { useAppDispatch, useAppSelector } from '../../store';
import { fetchTenantInvoices } from '../../store/slices/tenantPortalSlice';
import type {
  Invoice,
  InvoiceContractRef,
  InvoiceRoomRef,
  InvoiceStatus,
} from '../../types/invoice';
import type { PropertyRef } from '../../types/room';
import { formatDateVN, formatVnd } from '../../utils/format';
import { computeIsOverdue, isValidPeriod } from '../../utils/invoice';

export function TenantInvoiceListPage() {
  const dispatch = useAppDispatch();
  const { invoices, invoicesMeta, invoicesStatus, invoicesError } = useAppSelector(
    (state) => state.tenantPortal
  );

  const [statusFilter, setStatusFilter] = useState<'' | InvoiceStatus>('');
  const [periodInput, setPeriodInput] = useState('');
  const [appliedPeriod, setAppliedPeriod] = useState('');
  const debouncedPeriod = useDebounce(periodInput, 400);

  const { page, limit, goToPage, resetPage } = usePagination({
    initialPage: 1,
    initialLimit: 10,
  });

  const trimmedDebouncedPeriod = debouncedPeriod.trim();
  const periodError =
    trimmedDebouncedPeriod !== '' && !isValidPeriod(trimmedDebouncedPeriod)
      ? 'Kỳ hóa đơn phải theo định dạng YYYY-MM (tháng 01–12).'
      : null;

  useEffect(() => {
    if (trimmedDebouncedPeriod === '' || isValidPeriod(trimmedDebouncedPeriod)) {
      if (trimmedDebouncedPeriod !== appliedPeriod) {
        setAppliedPeriod(trimmedDebouncedPeriod);
        resetPage();
      }
    }
  }, [trimmedDebouncedPeriod, appliedPeriod, resetPage]);

  useEffect(() => {
    void dispatch(
      fetchTenantInvoices({
        page,
        limit,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(appliedPeriod ? { period: appliedPeriod } : {}),
      })
    );
  }, [dispatch, page, limit, statusFilter, appliedPeriod]);

  const handleStatusChange = (value: '' | InvoiceStatus) => {
    setStatusFilter(value);
    resetPage();
  };

  const columns: TableColumn<Invoice>[] = [
    {
      key: 'period',
      header: 'Kỳ hóa đơn',
      render: (inv) => (
        <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
          {inv.period}
        </span>
      ),
    },
    {
      key: 'room',
      header: 'Phòng / Hợp đồng',
      render: (inv) => {
        const room =
          typeof inv.roomId === 'object' ? (inv.roomId as InvoiceRoomRef) : null;
        const prop =
          room && typeof room.propertyId === 'object'
            ? (room.propertyId as PropertyRef)
            : null;
        const contract =
          typeof inv.contractId === 'object'
            ? (inv.contractId as InvoiceContractRef)
            : null;
        return (
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {room?.name ?? '—'} {prop ? `(${prop.name})` : ''}
            </p>
            {contract && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hợp đồng: {contract.status === 'ACTIVE' ? 'Đang hiệu lực' : 'Đã kết thúc'}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'dueDate',
      header: 'Hạn thanh toán',
      render: (inv) => <span className="tabular-nums">{formatDateVN(inv.dueDate)}</span>,
    },
    {
      key: 'totalAmount',
      header: 'Tổng tiền',
      className: 'text-right',
      render: (inv) => (
        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatVnd(inv.totalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (inv) => {
        const overdue = computeIsOverdue(inv.status, inv.dueDate, inv.isOverdue);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {overdue ? (
              <Badge variant="danger" dot>
                Quá hạn
              </Badge>
            ) : (
              <StatusLabel status={inv.status} />
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      render: (inv) => (
        <Link to={`/tenant/invoices/${inv.id}`}>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Eye className="h-4 w-4" />}
          >
            Chi tiết
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hóa đơn của tôi"
        subtitle="Xem toàn bộ hóa đơn hiện tại và lịch sử hóa đơn theo từng kỳ."
      />

      {invoicesError && <Alert variant="danger">{invoicesError}</Alert>}

      <Card>
        <CardHeader
          title="Danh sách hóa đơn"
          subtitle={`Tổng cộng ${invoicesMeta.total} hóa đơn`}
          action={
            <div className="flex flex-wrap items-start gap-3">
              <div className="w-48">
                <Input
                  placeholder="Kỳ (YYYY-MM)"
                  value={periodInput}
                  hasError={Boolean(periodError)}
                  onChange={(e) => setPeriodInput(e.target.value)}
                />
                {periodError && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {periodError}
                  </p>
                )}
              </div>
              <div className="w-44">
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as '' | InvoiceStatus)
                  }
                  options={[
                    { value: '', label: 'Tất cả trạng thái' },
                    { value: 'UNPAID', label: 'Chưa thanh toán' },
                    { value: 'PAID', label: 'Đã thanh toán' },
                  ]}
                />
              </div>
            </div>
          }
        />
        <CardBody>
          {invoicesStatus === 'loading' ? (
            <Loading label="Đang tải danh sách hóa đơn..." />
          ) : invoices.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="Không có hóa đơn nào"
              description="Chưa có hóa đơn nào phù hợp với bộ lọc hiện tại."
            />
          ) : (
            <div className="space-y-4">
              <Table
                columns={columns}
                data={invoices}
                rowKey={(inv) => inv.id}
              />
              <Pagination
                meta={invoicesMeta}
                onPageChange={goToPage}
              />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
