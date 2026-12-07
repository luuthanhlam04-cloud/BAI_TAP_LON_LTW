import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '../forms/FormField';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Textarea } from '../ui/Textarea';
import { useAppDispatch } from '../../store';
import { recordPaymentThunk } from '../../store/slices/paymentSlice';
import type { Payment, PaymentMethod } from '../../types/payment';
import { formatVnd } from '../../utils/format';

const recordPaymentSchema = z.object({
  method: z.enum(['CASH', 'BANK_TRANSFER', 'OTHER']),
  note: z
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự')
    .optional(),
});

type RecordPaymentFormValues = z.infer<typeof recordPaymentSchema>;

export interface RecordPaymentTargetInvoice {
  id: string;
  period: string;
  roomName?: string;
  tenantName?: string;
  totalAmount: number;
}

export interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: RecordPaymentTargetInvoice | null;
  onSuccess?: (payment: Payment) => void;
}

const METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'BANK_TRANSFER', label: 'Chuyển khoản ngân hàng' },
  { value: 'CASH', label: 'Tiền mặt' },
  { value: 'OTHER', label: 'Hình thức khác' },
];

export function RecordPaymentModal({
  isOpen,
  onClose,
  invoice,
  onSuccess,
}: RecordPaymentModalProps) {
  const dispatch = useAppDispatch();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      method: 'BANK_TRANSFER',
      note: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      setSubmitError(null);
      reset({ method: 'BANK_TRANSFER', note: '' });
    }
  }, [isOpen, reset]);

  if (!invoice) return null;

  const onSubmit = async (values: RecordPaymentFormValues) => {
    setSubmitError(null);
    const result = await dispatch(
      recordPaymentThunk({
        invoiceId: invoice.id,
        payload: {
          method: values.method,
          ...(values.note ? { note: values.note } : {}),
        },
      })
    );

    if (recordPaymentThunk.fulfilled.match(result)) {
      onSuccess?.(result.payload);
      onClose();
    } else {
      setSubmitError(
        (result.payload as string) ?? 'Không thể ghi nhận thanh toán.'
      );
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Xác nhận ghi nhận thanh toán"
      subtitle={`Hóa đơn kỳ ${invoice.period}${invoice.roomName ? ` — ${invoice.roomName}` : ''}`}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {submitError && <Alert variant="danger">{submitError}</Alert>}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex justify-between py-1">
            <span className="text-slate-500 dark:text-slate-400">Kỳ hóa đơn</span>
            <span className="font-medium">{invoice.period}</span>
          </div>
          {invoice.tenantName && (
            <div className="flex justify-between py-1">
              <span className="text-slate-500 dark:text-slate-400">Người thuê</span>
              <span className="font-medium">{invoice.tenantName}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
            <span className="font-medium">Số tiền thanh toán toàn bộ</span>
            <span className="text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatVnd(invoice.totalAmount)}
            </span>
          </div>
        </div>

        <FormField
          label="Phương thức thanh toán"
          htmlFor="payment-method"
          required
          error={errors.method?.message}
        >
          <Select
            id="payment-method"
            options={METHOD_OPTIONS}
            hasError={Boolean(errors.method)}
            {...register('method')}
          />
        </FormField>

        <FormField
          label="Ghi chú"
          htmlFor="payment-note"
          error={errors.note?.message}
        >
          <Textarea
            id="payment-note"
            rows={3}
            placeholder="Ví dụ: Đã nhận đủ tiền chuyển khoản tháng 11"
            hasError={Boolean(errors.note)}
            {...register('note')}
          />
        </FormField>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
          >
            Xác nhận đã thu đủ
          </Button>
        </div>
      </form>
    </Modal>
  );
}
