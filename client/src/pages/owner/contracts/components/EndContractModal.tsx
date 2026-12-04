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
      title="Xác nhận kết thúc hợp đồng"
      confirmLabel="Kết thúc hợp đồng"
      cancelLabel="Hủy"
      variant="danger"
      isLoading={isSubmitting}
      description={
        <div className="space-y-2">
          <p>
            Bạn có chắc muốn kết thúc hợp đồng của phòng{' '}
            <strong className="text-slate-900 dark:text-slate-100">{roomName}</strong>?
          </p>
          <ul className="list-disc space-y-1 pl-4 text-xs text-slate-500 dark:text-slate-400">
            <li>Hợp đồng chuyển sang trạng thái ENDED và lưu ngày kết thúc thực tế.</li>
            <li>Phòng sẽ được giải phóng về trạng thái AVAILABLE trong cùng transaction.</li>
            <li>Hợp đồng đã kết thúc không thể kích hoạt lại (chỉ giữ làm lịch sử).</li>
          </ul>
        </div>
      }
    >
      <FormField
        label="Ghi chú thanh lý (không bắt buộc)"
        htmlFor="end-contract-note"
      >
        <Textarea
          id="end-contract-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: Đã bàn giao chìa khóa và hoàn cọc..."
          maxLength={1000}
        />
      </FormField>
    </ConfirmDialog>
  );
}
