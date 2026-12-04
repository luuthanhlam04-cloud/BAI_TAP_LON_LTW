import { Eye, FileX2 } from 'lucide-react';
import { StatusLabel } from '../../../../components/common/StatusLabel';
import { Table, type TableColumn } from '../../../../components/common/Table';
import { Button } from '../../../../components/ui/Button';
import type { Contract } from '../../../../types/contract';
import { formatDateVN, formatVnd } from '../../../../utils/format';

export interface ContractTableProps {
  contracts: Contract[];
  isLoading: boolean;
  onViewDetail: (contract: Contract) => void;
  onRequestEnd: (contract: Contract) => void;
  onCreateNew?: () => void;
}

export function ContractTable({
  contracts,
  isLoading,
  onViewDetail,
  onRequestEnd,
  onCreateNew,
}: ContractTableProps) {
  const columns: TableColumn<Contract>[] = [
    {
      key: 'room',
      header: 'Phòng / Nhà trọ',
      render: (contract) => {
        const room = typeof contract.roomId === 'string' ? null : contract.roomId;
        const property =
          room && typeof room.propertyId !== 'string' ? room.propertyId : null;
        return (
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              {room ? room.name : String(contract.roomId)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {property ? property.name : '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'tenant',
      header: 'Người thuê',
      render: (contract) => {
        const tenant = typeof contract.tenantId === 'string' ? null : contract.tenantId;
        return (
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {tenant ? tenant.fullName : String(contract.tenantId)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tenant ? `${tenant.phone} · ${tenant.email}` : '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'period',
      header: 'Thời hạn',
      render: (contract) => (
        <div className="text-xs">
          <p>
            Bắt đầu: <strong>{formatDateVN(contract.startDate)}</strong>
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            {contract.status === 'ENDED'
              ? `Kết thúc: ${formatDateVN(contract.actualEndDate)}`
              : `Dự kiến: ${formatDateVN(contract.expectedEndDate)}`}
          </p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Giá thuê / Cọc',
      render: (contract) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {formatVnd(contract.rentPrice)}/tháng
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            Cọc: {formatVnd(contract.depositAmount)}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (contract) => <StatusLabel status={contract.status} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      render: (contract) => (
        <div
          className="flex items-center justify-end gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => onViewDetail(contract)}
          >
            Chi tiết
          </Button>
          {contract.status === 'ACTIVE' && (
            <Button
              variant="danger"
              size="sm"
              leftIcon={<FileX2 className="h-3.5 w-3.5" />}
              onClick={() => onRequestEnd(contract)}
            >
              Kết thúc
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      data={contracts}
      rowKey={(c) => c.id || c._id}
      isLoading={isLoading}
      onRowClick={onViewDetail}
      emptyTitle="Chưa có hợp đồng nào"
      emptyDescription="Tạo hợp đồng mới cho phòng trống để tự động ghi nhận chỉ số gốc (BASELINE) và chuyển trạng thái phòng sang đang thuê."
      emptyAction={
        onCreateNew ? (
          <Button onClick={onCreateNew}>Tạo hợp đồng đầu tiên</Button>
        ) : undefined
      }
    />
  );
}
