import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { Table, type TableColumn } from '../../components/common/Table';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { StatusLabel } from '../../components/common/StatusLabel';
import { propertyService, type Property } from '../../services/propertyService';
import { roomService, type Room } from '../../services/roomService';
import type { PaginationMeta } from '../../types/api';
import { formatNumberVN, formatVnd, getApiErrorMessage } from '../../utils/format';

const EMPTY_META: PaginationMeta = { page: 1, limit: 10, total: 0, totalPages: 0 };

export default function RoomListPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [pendingDelete, setPendingDelete] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [roomResult, propertyData] = await Promise.all([
        roomService.getPage({
          propertyId: propertyId || undefined,
          status: status ? status as 'AVAILABLE' | 'OCCUPIED' : undefined,
          page,
          limit: 10,
        }),
        propertyService.getAll(),
      ]);
      setRooms(roomResult.items);
      if (roomResult.meta) setMeta(roomResult.meta);
      setProperties(propertyData);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể tải danh sách phòng.'));
    } finally {
      setLoading(false);
    }
  }, [propertyId, status, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError('');
    try {
      await roomService.remove(pendingDelete.id || pendingDelete._id || '');
      setPendingDelete(null);
      await loadData();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể xóa phòng.'));
    } finally {
      setDeleting(false);
    }
  };

  const columns: TableColumn<Room>[] = [
    { key: 'property', header: 'Nhà trọ', render: (room) => typeof room.propertyId === 'object' ? room.propertyId.name : '—' },
    { key: 'name', header: 'Tên phòng', render: (room) => <span className="font-medium">{room.name}</span> },
    { key: 'area', header: 'Diện tích', className: 'text-right tabular-nums', render: (room) => `${formatNumberVN(room.area)} m²` },
    { key: 'rent', header: 'Giá thuê', className: 'text-right tabular-nums', render: (room) => formatVnd(room.rentPrice) },
    { key: 'status', header: 'Trạng thái', render: (room) => <StatusLabel status={room.status} /> },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (room) => {
        const id = room.id || room._id || '';
        return (
          <div className="flex items-center gap-3">
            <Link to={`/owner/rooms/${id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">Chi tiết</Link>
            <Button size="sm" variant="ghost" onClick={() => setPendingDelete(room)}>Xóa</Button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý phòng"
        subtitle="Danh sách phòng, nhà trọ và tình trạng hiện tại."
        action={<Link to="/owner/rooms/new"><Button>Thêm phòng</Button></Link>}
      />
      {error && <Alert variant="danger" className="mb-5">{error}</Alert>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Select
          value={propertyId}
          onChange={(event) => {
            setPage(1);
            setPropertyId(event.target.value);
          }}
          options={properties.map((property) => ({
            value: property.id || property._id || '',
            label: property.name,
          }))}
          placeholder="Tất cả nhà trọ"
        />
        <Select
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
          options={[
            { value: 'AVAILABLE', label: 'Còn trống' },
            { value: 'OCCUPIED', label: 'Đang thuê' },
          ]}
          placeholder="Tất cả trạng thái"
        />
      </div>
      <Table
        columns={columns}
        data={rooms}
        rowKey={(room) => room.id || room._id || room.name}
        isLoading={loading}
        emptyTitle="Không tìm thấy phòng"
        emptyDescription="Thay đổi bộ lọc hoặc tạo phòng mới."
        emptyAction={<Link to="/owner/rooms/new"><Button>Thêm phòng</Button></Link>}
      />
      {!loading && rooms.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Xóa phòng?"
        description={`Bạn có chắc muốn xóa phòng “${pendingDelete?.name ?? ''}”? Không thể xóa phòng có hợp đồng hoặc hóa đơn lịch sử.`}
        confirmLabel="Xóa phòng"
        isLoading={deleting}
      />
    </div>
  );
}
