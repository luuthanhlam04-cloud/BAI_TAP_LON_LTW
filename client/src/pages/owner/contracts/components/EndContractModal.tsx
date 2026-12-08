import { useState } from 'react';
import { ConfirmDialog } from '../../../../components/common/ConfirmDialog';
import { FormField } from '../../../../components/forms/FormField';
import { Textarea } from '../../../../components/ui/Textarea';
import type { Contract } from '../../../../types/contract';

export interface EndContractModalProps {
  contract: Contract | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (note?: string) => void;
}

export function EndContractModal({
  contract,
  isOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: EndContractModalProps) {
  const [note, setNote] = useState('');

  const roomName =
    contract && typeof contract.roomId !== 'string' ? contract.roomId.name : 'phòng này';

  const handleClose = () => {
    setNote('');
    onClose();
  };

  const handleConfirm = () => {
    const trimmed = note.trim();
    onConfirm(trimmed.length > 0 ? trimmed : undefined);
    setNote('');
  };

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={handleClose}
      onConfirm={handleConfirm}
      title="Kết thúc hợp đồng thuê phòng"
      confirmLabel="Xác nhận kết thúc"
      cancelLabel="Hủy"
      variant="danger"
      isLoading={isSubmitting}
      description={
        <div className="space-y-2.5 leading-relaxed">
          <p>
            Bạn xác nhận thanh lý hợp đồng của phòng{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">{roomName}</strong>?
          </p>
          <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-500 dark:text-zinc-400">
            <li>Hợp đồng sẽ chuyển sang trạng thái đã kết thúc và lưu vào lịch sử.</li>
            <li>Phòng được chuyển ngay về trạng thái trống để đón khách mới.</li>
            <li>Hợp đồng sau khi kết thúc sẽ không thể mở lại.</li>
          </ul>
        </div>
      }
    >
      <FormField label="Ghi chú thanh lý (tùy chọn)" htmlFor="end-contract-note">
        <Textarea
          id="end-contract-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: Đã nhận lại chìa khóa và hoàn đủ tiền cọc..."
          maxLength={1000}
        />
      </FormField>
    </ConfirmDialog>
  );
}
