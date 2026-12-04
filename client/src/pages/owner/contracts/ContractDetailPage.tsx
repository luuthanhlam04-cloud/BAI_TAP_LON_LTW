import {
  Building2,
  Calendar,
  FileX2,
  Gauge,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { StatusLabel } from '../../../components/common/StatusLabel';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { ROUTES } from '../../../constants/routes';
import { useModal } from '../../../hooks/useModal';
import { useAppDispatch, useAppSelector } from '../../../store';
import {
  clearSelectedContract,
  endContractThunk,
  fetchContractById,
} from '../../../store/slices/contractSlice';
import {
  formatDateTimeVN,
  formatDateVN,
  formatNumberVN,
} from '../../../utils/format';
import { ContractPriceSnapshotCard } from './components/ContractPriceSnapshotCard';
import { EndContractModal } from './components/EndContractModal';

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedContract: contract, detailStatus, mutationStatus, error } =
    useAppSelector((state) => state.contracts);

  const endModal = useModal();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      void dispatch(fetchContractById(id));
    }
    return () => {
      dispatch(clearSelectedContract());
    };
  }, [dispatch, id]);

  const handleConfirmEnd = async (note?: string) => {
    if (!id) return;
    const resultAction = await dispatch(
      endContractThunk({ id, payload: note ? { note } : {} })
    );
    if (endContractThunk.fulfilled.match(resultAction)) {
      endModal.close();
      setSuccessMessage(
        'Hợp đồng đã chuyển sang ENDED và phòng đã được giải phóng về AVAILABLE.'
      );
    }
  };

  if (detailStatus === 'loading') {
    return <Loading label="Đang tải chi tiết hợp đồng..." />;
  }

  if (detailStatus === 'failed' || !contract) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Chi tiết hợp đồng"
          backTo={ROUTES.OWNER_CONTRACTS}
          backLabel="Quay lại danh sách hợp đồng"
        />
        {error ? (
          <Alert variant="danger" title="Không thể tải hợp đồng">
            {error}
          </Alert>
        ) : (
          <EmptyState
            title="Không tìm thấy hợp đồng"
            description="Hợp đồng không tồn tại hoặc bạn không có quyền truy cập."
            action={
              <Button onClick={() => navigate(ROUTES.OWNER_CONTRACTS)}>
                Về danh sách hợp đồng
              </Button>
            }
          />
        )}
      </div>
    );
  }

  const room = typeof contract.roomId === 'string' ? null : contract.roomId;
  const property =
    room && typeof room.propertyId !== 'string' ? room.propertyId : null;
  const tenant = typeof contract.tenantId === 'string' ? null : contract.tenantId;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hợp đồng phòng ${room ? room.name : String(contract.roomId)}`}
        subtitle={`Mã hợp đồng: ${contract.id || contract._id}`}
        backTo={ROUTES.OWNER_CONTRACTS}
        backLabel="Quay lại danh sách hợp đồng"
        action={
          <div className="flex items-center gap-3">
            <StatusLabel status={contract.status} />
            {contract.status === 'ACTIVE' && (
              <Button
                variant="danger"
                leftIcon={<FileX2 className="h-4 w-4" />}
                onClick={() => endModal.open()}
              >
                Kết thúc hợp đồng
              </Button>
            )}
          </div>
        }
      />

      {successMessage && (
        <Alert variant="success" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {contract.status === 'ENDED' && (
        <Alert variant="info" title="Hợp đồng lưu trữ lịch sử (Chỉ đọc)">
          Hợp đồng này đã kết thúc vào ngày{' '}
          <strong>{formatDateTimeVN(contract.actualEndDate)}</strong>. Theo quy tắc V1.1.1,
          hợp đồng đã kết thúc không được xóa cứng hoặc kích hoạt lại; nếu cho thuê lại, hãy tạo
          hợp đồng mới.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Thông tin phòng & Người thuê"
            action={<Building2 className="h-5 w-5 text-slate-400" />}
          />
          <CardBody className="space-y-4 text-sm">
            <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="text-xs font-medium uppercase text-slate-500">Phòng thuê</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {room ? `${room.name} (${room.area} m²)` : String(contract.roomId)}
                </p>
                {room && <StatusLabel status={room.status} />}
              </div>
              {property && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {property.name} — {property.address}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-medium uppercase text-slate-500">
                <User className="h-3.5 w-3.5" />
                <span>Người thuê</span>
              </div>
              {tenant ? (
                <div className="mt-1 space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {tenant.fullName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    SĐT: {tenant.phone} · Email: {tenant.email}
                  </p>
                </div>
              ) : (
                <p className="mt-1 font-medium">{String(contract.tenantId)}</p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Thời hạn & Ghi chú"
            action={<Calendar className="h-5 w-5 text-slate-400" />}
          />
          <CardBody className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-xs text-slate-500 dark:text-slate-400">Ngày bắt đầu</p>
                <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateVN(contract.startDate)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ngày kết thúc dự kiến
                </p>
                <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateVN(contract.expectedEndDate)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ngày kết thúc thực tế
                </p>
                <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateTimeVN(contract.actualEndDate)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-xs text-slate-500 dark:text-slate-400">Ngày tạo bản ghi</p>
                <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateTimeVN(contract.createdAt)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ghi chú</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                {contract.note || 'Không có ghi chú.'}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <ContractPriceSnapshotCard
        rentPrice={contract.rentPrice}
        electricityUnitPrice={contract.electricityUnitPrice}
        waterUnitPrice={contract.waterUnitPrice}
        serviceFee={contract.serviceFee}
        depositAmount={contract.depositAmount}
      />

      <Card>
        <CardHeader
          title="Chỉ số gốc bàn giao (MeterReading BASELINE)"
          subtitle="Chỉ số khởi tạo gắn riêng với hợp đồng này (unique key: contractId + period = BASELINE)."
          action={<Gauge className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
        />
        <CardBody>
          {contract.baseline ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-xs text-slate-500 dark:text-slate-400">Chỉ số điện gốc</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                  {formatNumberVN(contract.baseline.electricityCurrent)} kWh
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-xs text-slate-500 dark:text-slate-400">Chỉ số nước gốc</p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                  {formatNumberVN(contract.baseline.waterCurrent)} m³
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-xs text-slate-500 dark:text-slate-400">Thời điểm ghi nhận</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatDateTimeVN(contract.baseline.recordedAt)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Chưa tìm thấy bản ghi chỉ số BASELINE cho hợp đồng này.
            </p>
          )}
        </CardBody>
      </Card>

      <EndContractModal
        contract={contract}
        isOpen={endModal.isOpen}
        isSubmitting={mutationStatus === 'loading'}
        onClose={endModal.close}
        onConfirm={handleConfirmEnd}
      />
    </div>
  );
}
