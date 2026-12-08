
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  roomService,
  propertyService,
  type Room,
  type Property,
} from "../../services/propertyRoomService";
import { Pagination } from "../../components/common/Pagination";
import type { PaginationMeta } from "../../types/api";

export default function RoomListPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [roomResult, propertyData] = await Promise.all([
        roomService.getPage({
          propertyId: propertyId || undefined,
          status: status
            ? (status as "AVAILABLE" | "OCCUPIED")
            : undefined,
          page,
          limit: 10,
        }),
        propertyService.getAll(),
      ]);

      setRooms(roomResult.items);
      if (roomResult.meta) setMeta(roomResult.meta);
      setProperties(propertyData);
    } catch {
      setError("Không thể tải danh sách phòng.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa phòng này?")) return;

    try {
      await roomService.remove(id);
      await loadData();
    } catch {
      alert("Không thể xóa phòng. Phòng có thể đang có hợp đồng.");
    }
  };

  useEffect(() => {
    loadData();
  }, [propertyId, status, page]);

  if (loading) return <p className="p-6">Đang tải dữ liệu...</p>;
  if (error) return <p className="p-6 text-red-600">{error}</p>;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Quản lý phòng
            </h1>
            <p className="mt-1 text-gray-500">
              Danh sách phòng và tình trạng hiện tại
            </p>
          </div>

          <Link
            to="/owner/rooms/new"
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            + Thêm phòng
          </Link>
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <select
            value={propertyId}
            onChange={(e) => {
              setPage(1);
              setPropertyId(e.target.value);
            }}
            className="rounded-lg border bg-white p-2"
          >
            <option value="">Tất cả nhà trọ</option>
            {properties.map((property) => (
              <option
                key={property.id || property._id}
                value={property.id || property._id}
              >
                {property.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="rounded-lg border bg-white p-2"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="AVAILABLE">Còn trống</option>
            <option value="OCCUPIED">Đang thuê</option>
          </select>
        </div>

        {rooms.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
            Không tìm thấy phòng phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-4">Tên phòng</th>
                  <th className="p-4">Diện tích</th>
                  <th className="p-4">Giá thuê</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => {
                  const id = room.id || room._id || "";
                  return (
                    <tr key={id} className="border-t">
                      <td className="p-4 font-medium">{room.name}</td>
                      <td className="p-4">{room.area} m²</td>
                      <td className="p-4">
                        {room.rentPrice.toLocaleString("vi-VN")} đ
                      </td>
                      <td className="p-4">
                        <span
                          className={
                            room.status === "AVAILABLE"
                              ? "rounded-full bg-green-100 px-3 py-1 text-green-700"
                              : "rounded-full bg-orange-100 px-3 py-1 text-orange-700"
                          }
                        >
                          {room.status === "AVAILABLE"
                            ? "Còn trống"
                            : "Đang thuê"}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-3">
                          <Link
                            to={`/owner/rooms/${id}`}
                            className="text-blue-600 hover:underline"
                          >
                            Chi tiết
                          </Link>
                          <button
                            onClick={() => handleDelete(id)}
                            className="text-red-600 hover:underline"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-4">
              <Pagination meta={meta} onPageChange={setPage} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
