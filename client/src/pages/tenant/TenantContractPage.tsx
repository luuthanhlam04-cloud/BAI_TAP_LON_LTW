import { FileSignature } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { Loading } from '../../components/common/Loading';
import { Pagination } from '../../components/common/Pagination';
import { StatusLabel } from '../../components/common/StatusLabel';
import { Table, type TableColumn } from '../../components/common/Table';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { usePagination } from '../../hooks/usePagination';
import { useAppDispatch, useAppSelector } from '../../store';
import { fetchTenantContracts } from '../../store/slices/tenantPortalSlice';
import type { Contract, ContractRoomRef, ContractStatus } from '../../types/contract';
import type { PropertyRef, TenantSummary } from '../../types/room';
import { formatDateVN, formatVnd } from '../../utils/format';

export function TenantContractPage() {
  const dispatch = useAppDispatch();
  const { contracts, contractsMeta, contractsStatus, contractsError } = useAppSelector(
    (state) => state.tenantPortal
  );
  const [statusFilter, setStatusFilter] = useState<'' | ContractStatus>('');
  const { page, limit, goToPage, resetPage } = usePagination({
    initialPage: 1,
    initialLimit: 10,
  });

  useEffect(() => {
    void dispatch(
      fetchTenantContracts({
        page,
        limit,
        ...(statusFilter ? { status: statusFilter } : {}),
      })
    );
  }, [dispatch, page, limit, statusFilter]);

  const handleStatusChange = (value: '' | ContractStatus) => {
    setStatusFilter(value);
    resetPage();
  };

  const columns: TableColumn<Contract>[] = [
    {
      key: 'room',
      header: 'Phòng / Nhà trọ',
      render: (c) => {
        const room = typeof c.roomId === 'object' ? (c.roomId as ContractRoomRef) : null;
        const prop =
          room && typeof room.propertyId === 'object'
            ? (room.propertyId as PropertyRef)
            : null;
        return (
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {room?.name ?? '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {prop?.name ?? '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'dates',
      header: 'Thời hạn',
      render: (c) => (
        <div className="text-xs sm:text-sm tabular-nums">
          <p>Bắt đầu: {formatDateVN(c.startDate)}</p>
          <p className="text-slate-500 dark:text-slate-400">
            {c.actualEndDate
              ? `Kết thúc: ${formatDateVN(c.actualEndDate)}`
              : c.expectedEndDate
                ? `Dự kiến: ${formatDateVN(c.expectedEndDate)}`
                : 'Không xác định thời hạn'}
          </p>
        </div>
      ),
    },
    {
      key: 'prices',
      header: 'Giá thuê & Đơn giá',
      render: (c) => (
        <div className="text-xs sm:text-sm tabular-nums">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            Thuê: {formatVnd(c.rentPrice)}/tháng
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            Điện: {formatVnd(c.electricityUnitPrice)} · Nước: {formatVnd(c.waterUnitPrice)} · DV: {formatVnd(c.serviceFee)}
          </p>
        </div>
      ),
    },
    {
      key: 'deposit',
      header: 'Tiền cọc',
      className: 'text-right',
      render: (c) => (
        <span className="font-medium tabular-nums">{formatVnd(c.depositAmount)}</span>
      ),
    },
    {
      key: 'owner',
      header: 'Chủ nhà',
      render: (c) => {
        const owner =
          typeof c.ownerId === 'object' ? (c.ownerId as TenantSummary) : null;
        return owner ? (
          <div className="text-xs sm:text-sm">
            <p className="font-medium">{owner.fullName}</p>
            <p className="text-slate-500 dark:text-slate-400">{owner.phone}</p>
          </div>
        ) : (
          '—'
        );
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (c) => <StatusLabel status={c.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hợp đồng của tôi"
        subtitle="Xem hợp đồng đang hiệu lực và lịch sử các hợp đồng đã kết thúc."
        action={
          <div className="w-48">
            <Select
              value={statusFilter}
              onChange={(e) =>
                handleStatusChange(e.target.value as '' | ContractStatus)
              }
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                { value: 'ACTIVE', label: 'Đang hiệu lực' },
                { value: 'ENDED', label: 'Đã kết thúc' },
              ]}
            />
          </div>
        }
      />

      {contractsError && <Alert variant="danger">{contractsError}</Alert>}

      <Card>
        <CardHeader
          title="Danh sách hợp đồng"
          subtitle={`Tổng cộng ${contractsMeta.total} hợp đồng`}
        />
        <CardBody>
          {contractsStatus === 'loading' ? (
            <Loading label="Đang tải danh sách hợp đồng..." />
          ) : contracts.length === 0 ? (
            <EmptyState
              icon={<FileSignature className="h-6 w-6" />}
              title="Không có hợp đồng nào"
              description="Chưa có hợp đồng thuê phòng nào gắn với tài khoản của bạn."
            />
          ) : (
            <div className="space-y-4">
              <Table
                columns={columns}
                data={contracts}
                rowKey={(c) => c.id}
              />
              <Pagination
                meta={contractsMeta}
                onPageChange={goToPage}
              />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
