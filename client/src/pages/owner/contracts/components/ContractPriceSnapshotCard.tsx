import { Lock } from 'lucide-react';
import { Card, CardBody, CardHeader } from '../../../../components/ui/Card';
import { formatVnd } from '../../../../utils/format';

export interface ContractPriceSnapshotCardProps {
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  depositAmount?: number;
  isPreview?: boolean;
}

export function ContractPriceSnapshotCard({
  rentPrice,
  electricityUnitPrice,
  waterUnitPrice,
  serviceFee,
  depositAmount,
  isPreview = false,
}: ContractPriceSnapshotCardProps) {
  const rows = [
    { label: 'Giá thuê phòng / tháng', value: formatVnd(rentPrice) },
    { label: 'Đơn giá điện / kWh', value: formatVnd(electricityUnitPrice) },
    { label: 'Đơn giá nước / đơn vị', value: formatVnd(waterUnitPrice) },
    { label: 'Phí dịch vụ cố định / tháng', value: formatVnd(serviceFee) },
    ...(depositAmount !== undefined
      ? [{ label: 'Tiền đặt cọc', value: formatVnd(depositAmount) }]
      : []),
  ];

  return (
    <Card>
      <CardHeader
        title={isPreview ? 'Xem trước đơn giá sẽ khóa (Snapshot)' : 'Đơn giá đã chốt (Snapshot)'}
        subtitle={
          isPreview
            ? 'Backend tự động lấy các mức giá hiện tại từ Phòng để lưu vào hợp đồng.'
            : 'Mọi hóa đơn thuộc hợp đồng này dùng đơn giá snapshot bên dưới; thay đổi giá phòng sau này không ảnh hưởng.'
        }
        action={
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Lock className="h-3.5 w-3.5" />
            Cố định theo hợp đồng
          </span>
        }
      />
      <CardBody>
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div
              key={row.label}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <dt className="text-xs text-slate-500 dark:text-slate-400">{row.label}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
