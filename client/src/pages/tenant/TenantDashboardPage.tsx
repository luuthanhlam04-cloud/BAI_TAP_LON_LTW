import { AlertTriangle, DoorOpen, FileSignature, Receipt, Wallet } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Loading } from '../../components/common/Loading';
import { StatCard } from '../../components/common/StatCard';
import { StatusLabel } from '../../components/common/StatusLabel';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  fetchTenantContracts,
  fetchTenantInvoices,
  fetchTenantUnpaidSummary,
} from '../../store/slices/tenantPortalSlice';
import type { ContractRoomRef } from '../../types/contract';
import type { PropertyRef, TenantSummary } from '../../types/room';
import { formatDateVN, formatVnd } from '../../utils/format';
import { computeIsOverdue } from '../../utils/invoice';

export function TenantDashboardPage() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const {
    contracts,
    contractsStatus,
    contractsError,
    invoices,
    invoicesStatus,
    invoicesError,
    unpaidSummary,
    unpaidSummaryStatus,
    unpaidSummaryError,
  } = useAppSelector((state) => state.tenantPortal);

  useEffect(() => {
    void dispatch(fetchTenantContracts({ page: 1, limit: 10, status: 'ACTIVE' }));
    void dispatch(fetchTenantInvoices({ page: 1, limit: 10 }));
    void dispatch(fetchTenantUnpaidSummary());
  }, [dispatch]);

  const isLoading =
    contractsStatus === 'loading' ||
    invoicesStatus === 'loading' ||
    unpaidSummaryStatus === 'loading';

  const activeContract = contracts.find((c) => c.status === 'ACTIVE');
  const activeRoom =
    activeContract && typeof activeContract.roomId === 'object'
      ? (activeContract.roomId as ContractRoomRef)
      : null;
  const activeProperty =
    activeRoom && typeof activeRoom.propertyId === 'object'
      ? (activeRoom.propertyId as PropertyRef)
      : null;
  const activeOwner =
    activeContract && typeof activeContract.ownerId === 'object'
      ? (activeContract.ownerId as TenantSummary)
      : null;

  const dashboardErrors = [contractsError, invoicesError, unpaidSummaryError].filter(
    (msg): msg is string => Boolean(msg)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Xin chào, ${user?.fullName ?? 'Người thuê'}`}
        subtitle="Theo dõi thông tin phòng đang thuê, hợp đồng và hóa đơn hàng tháng của bạn."
      />

      {dashboardErrors.map((errMsg, index) => (
        <Alert key={`${errMsg}-${index}`} variant="danger">
          {errMsg}
        </Alert>
      ))}

      {isLoading && contracts.length === 0 && invoices.length === 0 ? (
        <Loading label="Đang tải dữ liệu cổng người thuê..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Phòng đang thuê"
              value={activeRoom ? activeRoom.name : 'Chưa có'}
              helper={activeProperty ? activeProperty.name : 'Không có hợp đồng đang hiệu lực'}
              icon={<DoorOpen className="h-5 w-5" />}
            />
            <StatCard
              label="Hóa đơn chưa thanh toán"
              value={unpaidSummary.unpaidCount}
              helper="Tổng số hóa đơn chưa đóng"
              icon={<Receipt className="h-5 w-5" />}
            />
            <StatCard
              label="Hóa đơn quá hạn"
              value={unpaidSummary.overdueCount}
              helper="Cần ưu tiên thanh toán"
              icon={<AlertTriangle className="h-5 w-5" />}
            />
            <StatCard
              label="Tổng tiền cần đóng"
              value={formatVnd(unpaidSummary.totalUnpaidAmount)}
              helper="Tổng các hóa đơn chưa thanh toán"
              icon={<Wallet className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Hợp đồng hiện tại"
                subtitle="Thông tin hợp đồng đang có hiệu lực"
                action={
                  <Link to={ROUTES.TENANT_CONTRACT}>
                    <Button variant="secondary" size="sm">
                      Xem tất cả
                    </Button>
                  </Link>
                }
              />
              <CardBody>
                {activeContract ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Trạng thái</span>
                      <StatusLabel status={activeContract.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Phòng</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {activeRoom?.name ?? '—'}
                        {activeProperty ? ` — ${activeProperty.name}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Giá thuê tháng</span>
                      <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatVnd(activeContract.rentPrice)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Ngày bắt đầu</span>
                      <span className="tabular-nums">{formatDateVN(activeContract.startDate)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Chủ nhà</span>
                      <span>
                        {activeOwner
                          ? `${activeOwner.fullName} (${activeOwner.phone})`
                          : '—'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={<FileSignature className="h-6 w-6" />}
                    title="Chưa có hợp đồng đang hiệu lực"
                    description="Bạn vẫn có thể xem lại hợp đồng và hóa đơn lịch sử."
                    action={
                      <Link to={ROUTES.TENANT_CONTRACT}>
                        <Button variant="secondary" size="sm">
                          Xem lịch sử hợp đồng
                        </Button>
                      </Link>
                    }
                  />
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Hóa đơn gần nhất"
                subtitle="Theo dõi trạng thái thanh toán hàng tháng"
                action={
                  <Link to={ROUTES.TENANT_INVOICES}>
                    <Button variant="secondary" size="sm">
                      Xem tất cả
                    </Button>
                  </Link>
                }
              />
              <CardBody>
                {invoices.length === 0 ? (
                  <EmptyState
                    icon={<Receipt className="h-6 w-6" />}
                    title="Chưa có hóa đơn nào"
                    description="Hóa đơn tiền phòng hàng tháng sẽ hiển thị tại đây."
                  />
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {invoices.slice(0, 5).map((inv) => {
                      const overdue = computeIsOverdue(
                        inv.status,
                        inv.dueDate,
                        inv.isOverdue
                      );
                      return (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div>
                            <Link
                              to={`/tenant/invoices/${inv.id}`}
                              className="font-medium text-slate-900 hover:text-teal-600 dark:text-slate-100 dark:hover:text-teal-400 tabular-nums"
                            >
                              Kỳ {inv.period}
                            </Link>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              Hạn đóng: {formatDateVN(inv.dueDate)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                              {formatVnd(inv.totalAmount)}
                            </span>
                            {overdue ? (
                              <Badge variant="danger">Quá hạn</Badge>
                            ) : (
                              <StatusLabel status={inv.status} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
