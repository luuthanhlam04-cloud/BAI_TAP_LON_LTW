import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicRoomService, type PublicRoom } from "../../services/propertyRoomService";
import { Pagination } from "../../components/common/Pagination";
import type { PaginationMeta } from "../../types/api";

export default function PublicRoomListPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minArea, setMinArea] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });

  const loadRooms = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await publicRoomService.getPage({
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minArea: minArea ? Number(minArea) : undefined,
        page,
        limit: 12,
      });
      setRooms(result.items);
      if (result.meta) setMeta(result.meta);
    } catch {
      setError("Không thể tải danh sách phòng trống.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRooms();
  }, [page]);

  return (
    <section>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Phòng trống</h1>
      <div className="mt-5 grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
        <input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Giá tối thiểu" className="rounded-lg border p-2 dark:border-zinc-700 dark:bg-zinc-800" />
        <input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Giá tối đa" className="rounded-lg border p-2 dark:border-zinc-700 dark:bg-zinc-800" />
        <input type="number" min="0" value={minArea} onChange={(event) => setMinArea(event.target.value)} placeholder="Diện tích tối thiểu" className="rounded-lg border p-2 dark:border-zinc-700 dark:bg-zinc-800" />
        <button
          type="button"
          onClick={() => {
            if (page === 1) void loadRooms();
            else setPage(1);
          }}
          className="rounded-lg bg-teal-700 px-4 py-2 text-white"
        >
          Lọc phòng
        </button>
      </div>

      {loading && <p className="mt-6 text-zinc-500">Đang tải dữ liệu...</p>}
      {error && <p className="mt-6 text-red-600">{error}</p>}
      {!loading && !error && rooms.length === 0 && (
        <p className="mt-6 rounded-xl border bg-white p-8 text-center text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">Hiện chưa có phòng trống phù hợp.</p>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => {
          const id = room.id || room._id || "";
          return (
            <Link key={id} to={`/rooms/${id}`} className="rounded-xl border bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">{room.name}</h2>
              <p className="mt-1 text-sm text-zinc-500">{typeof room.propertyId === "object" ? room.propertyId.name : ""}</p>
              <p className="mt-3 text-teal-700 dark:text-teal-400">{room.rentPrice.toLocaleString("vi-VN")} đ/tháng</p>
              <p className="text-sm text-zinc-500">{room.area} m²</p>
            </Link>
          );
        })}
      </div>
      {!loading && !error && rooms.length > 0 && (
        <Pagination meta={meta} onPageChange={setPage} />
      )}
    </section>
  );
}
