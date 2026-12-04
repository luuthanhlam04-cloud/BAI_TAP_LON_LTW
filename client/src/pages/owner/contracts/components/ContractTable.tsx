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
      header: 'Phòng / Cơ sở',
      render: (contract) => {
        const room = typeof contract.roomId === 'string' ? null : contract.roomId;
        const property =
          room && typeof room.propertyId !== 'string' ? room.propertyId : null;
        return (
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              {room ? room.name : String(contract.roomId)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              {tenant ? tenant.fullName : String(contract.tenantId)}
            </p>
            <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
              {tenant ? tenant.phone : '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'period',
      header: 'Thời hạn',
      render: (contract) => (
        <div className="text-xs tabular-nums">
          <p className="font-medium text-zinc-800 dark:text-zinc-200">
            Từ {formatDateVN(contract.startDate)}
          </p>
          <p className="text-zinc-500 dark:text-zinc-400">
            {contract.status === 'ENDED'
              ? `Kết thúc ${formatDateVN(contract.actualEndDate)}`
              : `Dự kiến ${formatDateVN(contract.expectedEndDate)}`}
          </p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Tiền phòng / Cọc',
      className: 'text-right',
      render: (contract) => (
        <div className="text-xs tabular-nums">
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
            {formatVnd(contract.rentPrice)}
          </p>
          <p className="text-zinc-500 dark:text-zinc-400">
            Cọc {formatVnd(contract.depositAmount)}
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
      header: '',
      className: 'text-right',
      render: (contract) => (
        <div
          className="flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => onViewDetail(contract)}
          >
            Xem
          </Button>
          {contract.status === 'ACTIVE' && (
            <Button
              variant="outline"
              size="sm"
              className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/50"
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
      emptyDescription="Tạo hợp đồng cho một phòng đang trống để bắt đầu theo dõi tiền phòng và điện nước hàng tháng."
      emptyAction={
        onCreateNew ? (
          <Button onClick={onCreateNew}>Tạo hợp đồng mới</Button>
        ) : undefined
      }
    />
  );
}
