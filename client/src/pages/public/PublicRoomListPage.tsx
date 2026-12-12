import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../../components/common/Pagination';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { publicRoomService, type PublicRoom } from '../../services/publicRoomService';
import type { PaginationMeta } from '../../types/api';
import { formatVnd, getApiErrorMessage } from '../../utils/format';

interface RoomFilters {
  minPrice: string;
  maxPrice: string;
  minArea: string;
}

const EMPTY_FILTERS: RoomFilters = { minPrice: '', maxPrice: '', minArea: '' };
const EMPTY_META: PaginationMeta = { page: 1, limit: 12, total: 0, totalPages: 0 };

export default function PublicRoomListPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [filters, setFilters] = useState<RoomFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<RoomFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);

  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const result = await publicRoomService.getPage({
        minPrice: appliedFilters.minPrice ? Number(appliedFilters.minPrice) : undefined,
        maxPrice: appliedFilters.maxPrice ? Number(appliedFilters.maxPrice) : undefined,
        minArea: appliedFilters.minArea ? Number(appliedFilters.minArea) : undefined,
        page,
        limit: 12,
      });
      setRooms(result.items);
      if (result.meta) setMeta(result.meta);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể tải danh sách phòng trống.'));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const applyFilters = () => {
    const values = Object.values(filters).filter((value) => value !== '');
    if (values.some((value) => !Number.isFinite(Number(value)) || Number(value) < 0)) {
      setFilterError('Giá và diện tích phải là số không âm.');
      return;
    }
    if (filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice)) {
      setFilterError('Giá tối thiểu không được lớn hơn giá tối đa.');
      return;
    }
    setFilterError('');
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  return (
    <section>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Phòng trống</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Tìm phòng phù hợp với nhu cầu của bạn.</p>
      <Card className="mt-5">
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-4">
            <Input type="number" min="0" step="1" value={filters.minPrice} onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })} placeholder="Giá tối thiểu (₫)" aria-label="Giá tối thiểu" />
            <Input type="number" min="0" step="1" value={filters.maxPrice} onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })} placeholder="Giá tối đa (₫)" aria-label="Giá tối đa" />
            <Input type="number" min="0" step="any" value={filters.minArea} onChange={(event) => setFilters({ ...filters, minArea: event.target.value })} placeholder="Diện tích tối thiểu (m²)" aria-label="Diện tích tối thiểu" />
            <Button type="button" onClick={applyFilters}>Lọc phòng</Button>
          </div>
          {filterError && <p className="mt-3 text-sm text-red-600" role="alert">{filterError}</p>}
        </CardBody>
      </Card>

      {error && <Alert variant="danger" className="mt-5">{error}</Alert>}
      {loading && <p className="mt-6 text-zinc-500" role="status">Đang tải dữ liệu...</p>}
      {!loading && !error && rooms.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900">Hiện chưa có phòng trống phù hợp.</p>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => {
          const id = room.id || room._id || '';
          return (
            <Link key={id} to={`/rooms/${id}`} className="rounded-xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">{room.name}</h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{room.propertyId.name}</p>
              <p className="mt-3 font-semibold tabular-nums text-teal-700 dark:text-teal-400">{formatVnd(room.rentPrice)}/tháng</p>
              <p className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">{room.area} m²</p>
            </Link>
          );
        })}
      </div>
      {!loading && !error && rooms.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
    </section>
  );
}
