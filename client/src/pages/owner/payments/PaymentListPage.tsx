import { CreditCard, RefreshCw, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { Pagination } from '../../../components/common/Pagination';
import { StatCard } from '../../../components/common/StatCard';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { useDebounce } from '../../../hooks/useDebounce';
import { useModal } from '../../../hooks/useModal';
import { usePagination } from '../../../hooks/usePagination';
import { useAppDispatch, useAppSelector } from '../../../store';
import { fetchPayments } from '../../../store/slices/paymentSlice';
import type { Payment, PaymentMethod } from '../../../types/payment';
import { formatVnd } from '../../../utils/format';
import { isValidPeriod } from '../../../utils/invoice';
import { PaymentDetailModal } from './components/PaymentDetailModal';
import { PaymentTable } from './components/PaymentTable';

export function PaymentListPage() {
  const dispatch = useAppDispatch();
  const { items, meta, listStatus, error } = useAppSelector(
    (state) => state.payments
  );

  const [methodFilter, setMethodFilter] = useState<'' | PaymentMethod>('');
  const [periodInput, setPeriodInput] = useState('');
  const [appliedPeriod, setAppliedPeriod] = useState('');
  const debouncedPeriod = useDebounce(periodInput, 400);

  const { page, limit, goToPage, resetPage } = usePagination({
    initialPage: 1,
    initialLimit: 10,
  });
  const detailModal = useModal<Payment>();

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
      fetchPayments({
        page,
        limit,
        ...(methodFilter ? { method: methodFilter } : {}),
        ...(appliedPeriod ? { period: appliedPeriod } : {}),
      })
    );
  }, [dispatch, page, limit, methodFilter, appliedPeriod]);

  const handleMethodChange = (value: '' | PaymentMethod) => {
    setMethodFilter(value);
    resetPage();
  };

  const handleRefresh = () => {
    void dispatch(
      fetchPayments({
        page,
        limit,
        ...(methodFilter ? { method: methodFilter } : {}),
        ...(appliedPeriod ? { period: appliedPeriod } : {}),
      })
    );
  };

  const pageTotalAmount = items.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lịch sử thanh toán"
        subtitle="Theo dõi các hóa đơn đã được xác nhận thu đủ tiền."
        action={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={handleRefresh}
          >
            Làm mới
          </Button>
        }
      />

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Tổng giao dịch"
          value={meta.total}
          helper="Theo bộ lọc hiện tại"
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          label="Tổng thu trên trang"
          value={formatVnd(pageTotalAmount)}
          helper={`${items.length} bản ghi trên trang ${meta.page}`}
          icon={<Wallet className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardHeader
          title="Danh sách thanh toán"
          subtitle={`Tổng cộng ${meta.total} giao dịch`}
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
              <div className="w-48">
                <Select
                  value={methodFilter}
                  onChange={(e) =>
                    handleMethodChange(e.target.value as '' | PaymentMethod)
                  }
                  options={[
                    { value: '', label: 'Tất cả phương thức' },
                    { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
                    { value: 'CASH', label: 'Tiền mặt' },
                    { value: 'OTHER', label: 'Khác' },
                  ]}
                />
              </div>
            </div>
          }
        />
        <CardBody>
          {listStatus === 'loading' ? (
            <Loading label="Đang tải lịch sử thanh toán..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title="Chưa có giao dịch thanh toán nào"
              description="Khi bạn xác nhận thanh toán hóa đơn, lịch sử thu tiền sẽ hiển thị tại đây."
            />
          ) : (
            <div className="space-y-4">
              <PaymentTable
                items={items}
                onViewDetail={(payment) => detailModal.open(payment)}
              />
              <Pagination meta={meta} onPageChange={goToPage} />
            </div>
          )}
        </CardBody>
      </Card>

      <PaymentDetailModal
        isOpen={detailModal.isOpen}
        onClose={detailModal.close}
        payment={detailModal.data ?? null}
      />
    </div>
  );
}
