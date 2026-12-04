import { zodResolver } from '@hookform/resolvers/zod';
import { FileCheck2, Gauge } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '../../../../components/forms/FormField';
import { Alert } from '../../../../components/ui/Alert';
import { Button } from '../../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../../components/ui/Card';
import { Input } from '../../../../components/ui/Input';
import { Select } from '../../../../components/ui/Select';
import { Textarea } from '../../../../components/ui/Textarea';
import type { CreateContractPayload } from '../../../../types/contract';
import type { RoomSummary, TenantSummary } from '../../../../types/room';
import { formatVnd } from '../../../../utils/format';
import { ContractPriceSnapshotCard } from './ContractPriceSnapshotCard';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const createContractFormSchema = z
  .object({
    roomId: z
      .string()
      .trim()
      .regex(OBJECT_ID_REGEX, 'Vui lòng chọn phòng hợp lệ (ObjectId 24 ký tự)'),
    tenantId: z
      .string()
      .trim()
      .regex(OBJECT_ID_REGEX, 'Vui lòng chọn người thuê hợp lệ (ObjectId 24 ký tự)'),
    startDate: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
    expectedEndDate: z.string().optional(),
    depositAmount: z
      .number({ message: 'Tiền đặt cọc phải là số nguyên hợp lệ' })
      .int('Tiền đặt cọc phải là số nguyên VND')
      .min(0, 'Tiền đặt cọc không được âm'),
    electricityCurrent: z
      .number({ message: 'Vui lòng nhập chỉ số điện bàn giao' })
      .min(0, 'Chỉ số điện không được âm'),
    waterCurrent: z
      .number({ message: 'Vui lòng nhập chỉ số nước bàn giao' })
      .min(0, 'Chỉ số nước không được âm'),
    note: z.string().max(1000, 'Ghi chú tối đa 1000 ký tự').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.expectedEndDate && data.startDate) {
      if (new Date(data.expectedEndDate).getTime() < new Date(data.startDate).getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['expectedEndDate'],
          message: 'Ngày kết thúc dự kiến không được nhỏ hơn ngày bắt đầu',
        });
      }
    }
  });

type ContractFormValues = z.infer<typeof createContractFormSchema>;

export interface ContractFormProps {
  availableRooms: RoomSummary[];
  tenants: TenantSummary[];
  roomsAvailableFromApi: boolean;
  tenantsAvailableFromApi: boolean;
  isSubmitting: boolean;
  submitError?: string | null;
  onSubmit: (payload: CreateContractPayload) => void;
  onCancel: () => void;
}

function getTodayVN(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date());
}

export function ContractForm({
  availableRooms,
  tenants,
  roomsAvailableFromApi,
  tenantsAvailableFromApi,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: ContractFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<ContractFormValues>({
    resolver: zodResolver(createContractFormSchema),
    defaultValues: {
      roomId: '',
      tenantId: '',
      startDate: getTodayVN(),
      expectedEndDate: '',
      // Handbook §58: Không mặc định chỉ số điện/nước gốc bằng 0; buộc nhập số thực từ công tơ
      note: '',
    },
  });

  const selectedRoomId = watch('roomId');
  const selectedRoom = availableRooms.find(
    (room) => (room.id || room._id) === selectedRoomId
  );

  useEffect(() => {
    if (selectedRoom && !dirtyFields.depositAmount) {
      setValue('depositAmount', selectedRoom.rentPrice, { shouldValidate: false });
    }
  }, [selectedRoom, dirtyFields.depositAmount, setValue]);

  const handleFormSubmit = (values: ContractFormValues) => {
    const payload: CreateContractPayload = {
      roomId: values.roomId,
      tenantId: values.tenantId,
      startDate: values.startDate,
      ...(values.expectedEndDate ? { expectedEndDate: values.expectedEndDate } : {}),
      depositAmount: values.depositAmount,
      baseline: {
        electricityCurrent: values.electricityCurrent,
        waterCurrent: values.waterCurrent,
      },
      ...(values.note && values.note.trim() ? { note: values.note.trim() } : {}),
    };
    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6" noValidate>
      {submitError && <Alert variant="danger" title="Không thể tạo hợp đồng">{submitError}</Alert>}

      {(!roomsAvailableFromApi || !tenantsAvailableFromApi) && (
        <Alert variant="info" title="Chế độ tương thích tích hợp module">
          Một số endpoint danh sách phụ trợ (Phòng trống hoặc Tài khoản Người thuê) chưa được
          khởi chạy hoặc chưa ghép module. Bạn vẫn có thể nhập trực tiếp ObjectId hợp lệ để kiểm
          thử luồng tạo hợp đồng theo API contract V1.1.1.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="Thông tin hợp đồng thuê phòng"
          subtitle="Chỉ các phòng đang ở trạng thái AVAILABLE mới có thể lập hợp đồng mới."
        />
        <CardBody className="grid gap-5 md:grid-cols-2">
          <FormField
            label="Phòng cho thuê (AVAILABLE)"
            htmlFor="contract-roomId"
            required
            error={errors.roomId?.message}
          >
            {roomsAvailableFromApi ? (
              <Select
                id="contract-roomId"
                placeholder="-- Chọn phòng trống --"
                hasError={Boolean(errors.roomId)}
                options={availableRooms.map((room) => {
                  const id = room.id || room._id;
                  const propName =
                    typeof room.propertyId !== 'string' ? ` (${room.propertyId.name})` : '';
                  return {
                    value: id,
                    label: `${room.name}${propName} — ${formatVnd(room.rentPrice)}/tháng`,
                  };
                })}
                {...register('roomId')}
              />
            ) : (
              <Input
                id="contract-roomId"
                placeholder="Nhập Room ObjectId (24 ký tự hex)"
                hasError={Boolean(errors.roomId)}
                {...register('roomId')}
              />
            )}
          </FormField>

          <FormField
            label="Người thuê (Tenant)"
            htmlFor="contract-tenantId"
            required
            error={errors.tenantId?.message}
          >
            {tenantsAvailableFromApi ? (
              <Select
                id="contract-tenantId"
                placeholder="-- Chọn tài khoản người thuê --"
                hasError={Boolean(errors.tenantId)}
                options={tenants
                  .filter((t) => t.isActive !== false)
                  .map((tenant) => ({
                    value: tenant.id || tenant._id,
                    label: `${tenant.fullName} — ${tenant.phone} (${tenant.email})`,
                  }))}
                {...register('tenantId')}
              />
            ) : (
              <Input
                id="contract-tenantId"
                placeholder="Nhập Tenant ObjectId (24 ký tự hex)"
                hasError={Boolean(errors.tenantId)}
                {...register('tenantId')}
              />
            )}
          </FormField>

          <FormField
            label="Ngày bắt đầu"
            htmlFor="contract-startDate"
            required
            helperText="Ngày nghiệp vụ theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)."
            error={errors.startDate?.message}
          >
            <Input
              id="contract-startDate"
              type="date"
              hasError={Boolean(errors.startDate)}
              {...register('startDate')}
            />
          </FormField>

          <FormField
            label="Ngày kết thúc dự kiến"
            htmlFor="contract-expectedEndDate"
            helperText="Tùy chọn. Hệ thống không tự động kết thúc hợp đồng khi tới ngày này."
            error={errors.expectedEndDate?.message}
          >
            <Input
              id="contract-expectedEndDate"
              type="date"
              hasError={Boolean(errors.expectedEndDate)}
              {...register('expectedEndDate')}
            />
          </FormField>

          <FormField
            label="Tiền đặt cọc (VND)"
            htmlFor="contract-depositAmount"
            required
            error={errors.depositAmount?.message}
          >
            <Input
              id="contract-depositAmount"
              type="number"
              min={0}
              step={1000}
              placeholder="Ví dụ: 3000000"
              hasError={Boolean(errors.depositAmount)}
              {...register('depositAmount', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Ghi chú hợp đồng"
            htmlFor="contract-note"
            error={errors.note?.message}
            className="md:col-span-2"
          >
            <Textarea
              id="contract-note"
              placeholder="Ghi chú bàn giao tài sản, điều khoản đặc biệt..."
              hasError={Boolean(errors.note)}
              {...register('note')}
            />
          </FormField>
        </CardBody>
      </Card>

      {selectedRoom && (
        <ContractPriceSnapshotCard
          rentPrice={selectedRoom.rentPrice}
          electricityUnitPrice={selectedRoom.electricityUnitPrice}
          waterUnitPrice={selectedRoom.waterUnitPrice}
          serviceFee={selectedRoom.serviceFee}
          isPreview
        />
      )}

      <Card>
        <CardHeader
          title="Chỉ số điện nước bàn giao (BASELINE)"
          subtitle="Bắt buộc theo Handbook §58. Mỗi hợp đồng có một bản ghi BASELINE riêng, được tạo nguyên tử cùng hợp đồng."
          action={<Gauge className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
        />
        <CardBody className="grid gap-5 md:grid-cols-2">
          <FormField
            label="Chỉ số điện hiện tại (kWh)"
            htmlFor="contract-electricityCurrent"
            required
            helperText="Số thực tế đọc từ công tơ điện tại thời điểm bàn giao phòng (không mặc định 0)."
            error={errors.electricityCurrent?.message}
          >
            <Input
              id="contract-electricityCurrent"
              type="number"
              min={0}
              step="any"
              placeholder="Ví dụ: 1250"
              hasError={Boolean(errors.electricityCurrent)}
              {...register('electricityCurrent', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Chỉ số nước hiện tại (m³)"
            htmlFor="contract-waterCurrent"
            required
            helperText="Số thực tế đọc từ đồng hồ nước tại thời điểm bàn giao phòng (không mặc định 0)."
            error={errors.waterCurrent?.message}
          >
            <Input
              id="contract-waterCurrent"
              type="number"
              min={0}
              step="any"
              placeholder="Ví dụ: 86"
              hasError={Boolean(errors.waterCurrent)}
              {...register('waterCurrent', { valueAsNumber: true })}
            />
          </FormField>
        </CardBody>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Hủy
        </Button>
        <Button
          type="submit"
          isLoading={isSubmitting}
          leftIcon={<FileCheck2 className="h-4 w-4" />}
        >
          Tạo hợp đồng & Bàn giao phòng
        </Button>
      </div>
    </form>
  );
}
