import { FileCheck2, FileSignature, FileX2, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pagination } from '../../../components/common/Pagination';
import { SearchInput } from '../../../components/common/SearchInput';
import { StatCard } from '../../../components/common/StatCard';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody } from '../../../components/ui/Card';
import { Select } from '../../../components/ui/Select';
import { ROUTES } from '../../../constants/routes';
import { useDebounce } from '../../../hooks/useDebounce';
import { useModal } from '../../../hooks/useModal';
import { usePagination } from '../../../hooks/usePagination';
import { useAppDispatch, useAppSelector } from '../../../store';
import {
  clearContractError,
  endContractThunk,
  fetchContracts,
} from '../../../store/slices/contractSlice';
import type { Contract, ContractStatus } from '../../../types/contract';
import { ContractTable } from './components/ContractTable';
import { EndContractModal } from './components/EndContractModal';

export function ContractListPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { items, meta, listStatus, mutationStatus, error } = useAppSelector(
    (state) => state.contracts
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | ContractStatus>('');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchTerm, 350);
  const { page, limit, goToPage, resetPage } = usePagination({
    initialPage: 1,
    initialLimit: 10,
  });
  const endModal = useModal<Contract>();

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    resetPage();
  };

  const handleStatusChange = (value: '' | ContractStatus) => {
    setStatusFilter(value);
    resetPage();
  };

  useEffect(() => {
    void dispatch(
      fetchContracts({
        page,
        limit,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      })
    );
  }, [dispatch, page, limit, statusFilter, debouncedSearch]);

  const activeInPage = items.filter((c) => c.status === 'ACTIVE').length;
  const endedInPage = items.filter((c) => c.status === 'ENDED').length;

  const handleRefresh = () => {
    setFeedbackMessage(null);
    void dispatch(
      fetchContracts({
        page,
        limit,
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      })
    );
  };

  const handleConfirmEnd = async (note?: string) => {
    const target = endModal.data;
    if (!target) return;
    const contractId = target.id || target._id;
    const resultAction = await dispatch(
      endContractThunk({ id: contractId, payload: note ? { note } : {} })
    );
    if (endContractThunk.fulfilled.match(resultAction)) {
      endModal.close();
      setFeedbackMessage(
        'Đã kết thúc hợp đồng thành công và giải phóng phòng về trạng thái AVAILABLE.'
      );
      // Đồng bộ lại danh sách theo bộ lọc & phân trang hiện tại
      void dispatch(
        fetchContracts({
          page,
          limit,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý hợp đồng thuê phòng"
        subtitle="Theo dõi hợp đồng đang hiệu lực, lịch sử hợp đồng đã kết thúc và đồng bộ trạng thái phòng."
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={handleRefresh}
              isLoading={listStatus === 'loading'}
            >
              Làm mới
            </Button>
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.OWNER_CONTRACTS_NEW)}
            >
              Tạo hợp đồng mới
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Tổng hợp đồng (theo bộ lọc)"
          value={meta.total}
          helper={`Trang ${meta.page} / ${Math.max(1, meta.totalPages)}`}
          icon={<FileSignature className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Đang hiệu lực (trang hiện tại)"
          value={activeInPage}
          helper="Mỗi phòng chỉ có tối đa 1 hợp đồng ACTIVE"
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Đã kết thúc (trang hiện tại)"
          value={endedInPage}
          helper="Lưu trữ lịch sử, không xóa cứng"
          icon={<FileX2 className="h-5 w-5" />}
          accent="slate"
        />
      </div>

      {feedbackMessage && (
        <Alert variant="success" onClose={() => setFeedbackMessage(null)}>
          {feedbackMessage}
        </Alert>
      )}

      {error && (
        <Alert
          variant="danger"
          title="Có lỗi xảy ra"
          onClose={() => dispatch(clearContractError())}
        >
          {error}
        </Alert>
      )}

      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={searchTerm}
            onChange={handleSearchChange}
            placeholder="Tìm theo tên phòng, người thuê, SĐT hoặc ghi chú..."
            className="w-full sm:max-w-md"
          />
          <div className="w-full sm:w-52">
            <Select
              aria-label="Lọc theo trạng thái hợp đồng"
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value as '' | ContractStatus)}
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                { value: 'ACTIVE', label: 'Đang hiệu lực (ACTIVE)' },
                { value: 'ENDED', label: 'Đã kết thúc (ENDED)' },
              ]}
            />
          </div>
        </CardBody>
      </Card>

      <ContractTable
        contracts={items}
        isLoading={listStatus === 'loading'}
        onViewDetail={(contract) =>
          navigate(`/owner/contracts/${contract.id || contract._id}`)
        }
        onRequestEnd={(contract) => endModal.open(contract)}
        onCreateNew={() => navigate(ROUTES.OWNER_CONTRACTS_NEW)}
      />

      <Pagination meta={meta} onPageChange={goToPage} />

      <EndContractModal
        contract={endModal.data ?? null}
        isOpen={endModal.isOpen}
        isSubmitting={mutationStatus === 'loading'}
        onClose={endModal.close}
        onConfirm={handleConfirmEnd}
      />
    </div>
  );
}
