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
    { label: 'Tiền thuê phòng / tháng', value: formatVnd(rentPrice) },
    { label: 'Đơn giá điện / kWh', value: formatVnd(electricityUnitPrice) },
    { label: 'Đơn giá nước / m³', value: formatVnd(waterUnitPrice) },
    { label: 'Phí dịch vụ cố định / tháng', value: formatVnd(serviceFee) },
    ...(depositAmount !== undefined
      ? [{ label: 'Tiền đặt cọc', value: formatVnd(depositAmount) }]
      : []),
  ];

  return (
    <Card>
      <CardHeader
        title={isPreview ? 'Đơn giá áp dụng theo phòng hiện tại' : 'Đơn giá đã chốt theo hợp đồng'}
        subtitle={
          isPreview
            ? 'Mức giá này sẽ được lưu cố định vào hợp đồng khi tạo.'
            : 'Mọi hóa đơn thuộc hợp đồng này tính theo đơn giá dưới đây và không đổi nếu sau này sửa giá phòng.'
        }
        action={
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Lock className="h-3.5 w-3.5" />
            Giá cố định
          </span>
        }
      />
      <CardBody>
        <dl className="divide-y divide-stone-200/70 dark:divide-zinc-800">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="text-sm text-zinc-600 dark:text-zinc-400">{row.label}</dt>
              <dd className="text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
