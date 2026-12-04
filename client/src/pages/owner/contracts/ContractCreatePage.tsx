import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loading } from '../../../components/common/Loading';
import { PageHeader } from '../../../components/layout/PageHeader';
import { ROUTES } from '../../../constants/routes';
import { contractService } from '../../../services/contractService';
import { useAppDispatch, useAppSelector } from '../../../store';
import {
  clearContractError,
  createContractThunk,
} from '../../../store/slices/contractSlice';
import type { CreateContractPayload } from '../../../types/contract';
import type { RoomSummary, TenantSummary } from '../../../types/room';
import { ContractForm } from './components/ContractForm';

export function ContractCreatePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { mutationStatus, error } = useAppSelector((state) => state.contracts);

  const [availableRooms, setAvailableRooms] = useState<RoomSummary[]>([]);
  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [roomsApiReady, setRoomsApiReady] = useState(true);
  const [tenantsApiReady, setTenantsApiReady] = useState(true);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);

  useEffect(() => {
    dispatch(clearContractError());
    let mounted = true;

    async function loadOptions() {
      setIsLoadingOptions(true);
      const [roomsRes, tenantsRes] = await Promise.allSettled([
        contractService.getAvailableRooms(),
        contractService.getTenants(),
      ]);

      if (!mounted) return;

      if (roomsRes.status === 'fulfilled') {
        setAvailableRooms(roomsRes.value);
        setRoomsApiReady(true);
      } else {
        setAvailableRooms([]);
        setRoomsApiReady(false);
      }

      if (tenantsRes.status === 'fulfilled') {
        setTenants(tenantsRes.value);
        setTenantsApiReady(true);
      } else {
        setTenants([]);
        setTenantsApiReady(false);
      }

      setIsLoadingOptions(false);
    }

    void loadOptions();

    return () => {
      mounted = false;
    };
  }, [dispatch]);

  const handleCreate = async (payload: CreateContractPayload) => {
    const resultAction = await dispatch(createContractThunk(payload));
    if (createContractThunk.fulfilled.match(resultAction)) {
      const created = resultAction.payload;
      navigate(`/owner/contracts/${created.id || created._id}`, { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tạo hợp đồng thuê phòng mới"
        subtitle="Tạo Contract ACTIVE, chụp đơn giá từ Phòng, lưu chỉ số BASELINE và chuyển trạng thái Phòng sang OCCUPIED trong một transaction."
        backTo={ROUTES.OWNER_CONTRACTS}
        backLabel="Quay lại danh sách hợp đồng"
      />

      {isLoadingOptions ? (
        <Loading label="Đang tải danh sách phòng trống và người thuê..." />
      ) : (
        <ContractForm
          availableRooms={availableRooms}
          tenants={tenants}
          roomsAvailableFromApi={roomsApiReady}
          tenantsAvailableFromApi={tenantsApiReady}
          isSubmitting={mutationStatus === 'loading'}
          submitError={error}
          onSubmit={handleCreate}
          onCancel={() => navigate(ROUTES.OWNER_CONTRACTS)}
        />
      )}
    </div>
  );
}
