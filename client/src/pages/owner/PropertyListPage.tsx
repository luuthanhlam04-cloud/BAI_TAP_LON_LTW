
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  propertyService,
  type Property,
} from "../../services/propertyRoomService";
import { Pagination } from "../../components/common/Pagination";
import type { PaginationMeta } from "../../types/api";

export default function PropertyListPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState("");
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const loadProperties = async () => {
    try {
      setLoading(true);
      setError("");
      const result = await propertyService.getPage({
        page,
        limit: 10,
        search: search || undefined,
        isActive: isActive === "" ? undefined : isActive === "true",
      });
      setProperties(result.items);
      if (result.meta) setMeta(result.meta);
    } catch {
      setError("Không thể tải danh sách nhà trọ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn muốn ngừng/xóa nhà trọ này?")) return;

    try {
      await propertyService.remove(id);
      await loadProperties();
    } catch {
      alert("Không thể thực hiện thao tác. Hãy kiểm tra điều kiện xóa.");
    }
  };

  useEffect(() => {
    loadProperties();
  }, [page, search, isActive]);

  if (loading) return <p className="p-6">Đang tải dữ liệu...</p>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Quản lý nhà trọ
            </h1>
            <p className="mt-1 text-gray-500">
              Danh sách các nhà trọ của bạn
            </p>
          </div>

          <Link
            to="/owner/properties/new"
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            + Thêm nhà trọ
          </Link>
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <input
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
            placeholder="Tìm theo tên hoặc địa chỉ"
            className="min-w-64 rounded-lg border bg-white p-2"
          />
          <select
            value={isActive}
            onChange={(event) => {
              setPage(1);
              setIsActive(event.target.value);
            }}
            className="rounded-lg border bg-white p-2"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã ngừng</option>
          </select>
        </div>

        {properties.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <p className="text-gray-500">Bạn chưa có nhà trọ nào.</p>
            <Link
              to="/owner/properties/new"
              className="mt-3 inline-block text-blue-600"
            >
              Thêm nhà trọ đầu tiên
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-4">Tên nhà</th>
                  <th className="p-4">Địa chỉ</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {properties.map((property) => {
                  const id = property.id || property._id || "";
                  return (
                    <tr key={id} className="border-t">
                      <td className="p-4 font-medium">{property.name}</td>
                      <td className="p-4">{property.address}</td>
                      <td className="p-4">
                        {property.isActive ? "Đang hoạt động" : "Đã ngừng"}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-3">
                          <Link
                            to={`/owner/properties/${id}`}
                            className="text-blue-600 hover:underline"
                          >
                            Chi tiết
                          </Link>
                          <button
                            onClick={() => handleDelete(id)}
                            className="text-red-600 hover:underline"
                          >
                            Ngừng/xóa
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

