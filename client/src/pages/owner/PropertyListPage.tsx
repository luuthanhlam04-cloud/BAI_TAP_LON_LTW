import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { Table, type TableColumn } from '../../components/common/Table';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { SearchInput } from '../../components/common/SearchInput';
import { useDebounce } from '../../hooks/useDebounce';
import { propertyService, type Property } from '../../services/propertyService';
import type { PaginationMeta } from '../../types/api';
import { getApiErrorMessage } from '../../utils/format';

const EMPTY_META: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

export default function PropertyListPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [isActive, setIsActive] = useState('');
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [pendingDelete, setPendingDelete] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const result = await propertyService.getPage({
        page,
        limit: 10,
        search: debouncedSearch || undefined,
        isActive: isActive === '' ? undefined : isActive === 'true',
      });
      setProperties(result.items);
      if (result.meta) setMeta(result.meta);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể tải danh sách nhà trọ.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, isActive]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      await propertyService.remove(pendingDelete.id || pendingDelete._id || '');
      setPendingDelete(null);
      await loadProperties();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể ngừng nhà trọ.'));
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<Property>[] = [
    { key: 'name', header: 'Tên nhà trọ', render: (property) => <span className="font-medium">{property.name}</span> },
    { key: 'address', header: 'Địa chỉ', render: (property) => property.address },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (property) => (
        <Badge variant={property.isActive ? 'success' : 'neutral'} dot>
          {property.isActive ? 'Đang hoạt động' : 'Đã ngừng'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (property) => {
        const id = property.id || property._id || '';
        return (
          <div className="flex items-center gap-3">
            <Link to={`/owner/properties/${id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">Chi tiết</Link>
            {property.isActive && (
              <Button size="sm" variant="ghost" onClick={() => setPendingDelete(property)}>Ngừng</Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý nhà trọ"
        subtitle="Danh sách và trạng thái các nhà trọ của bạn."
        action={<Link to="/owner/properties/new"><Button>Thêm nhà trọ</Button></Link>}
      />
      {error && <Alert variant="danger" className="mb-5">{error}</Alert>}
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <SearchInput
          value={search}
          onChange={(value) => {
            setPage(1);
            setSearch(value);
          }}
          placeholder="Tìm theo tên hoặc địa chỉ"
        />
        <Select
          value={isActive}
          onChange={(event) => {
            setPage(1);
            setIsActive(event.target.value);
          }}
          options={[
            { value: 'true', label: 'Đang hoạt động' },
            { value: 'false', label: 'Đã ngừng' },
          ]}
          placeholder="Tất cả trạng thái"
        />
      </div>
      <Table
        columns={columns}
        data={properties}
        rowKey={(property) => property.id || property._id || property.name}
        isLoading={loading}
        emptyTitle="Chưa có nhà trọ"
        emptyDescription="Tạo nhà trọ đầu tiên để bắt đầu quản lý phòng."
        emptyAction={<Link to="/owner/properties/new"><Button>Thêm nhà trọ</Button></Link>}
      />
      {!loading && properties.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Ngừng nhà trọ?"
        description={`Nhà trọ “${pendingDelete?.name ?? ''}” sẽ không còn hiển thị công khai. Dữ liệu lịch sử được giữ lại.`}
        confirmLabel="Ngừng nhà trọ"
        isLoading={deleting}
      />
    </div>
  );
}
