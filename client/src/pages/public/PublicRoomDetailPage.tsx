import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { publicRoomService, type PublicRoom } from "../../services/propertyRoomService";

export default function PublicRoomDetailPage() {
  const { id } = useParams();
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    publicRoomService.getById(id)
      .then(setRoom)
      .catch(() => setError("Không tìm thấy phòng trống này."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p>Đang tải dữ liệu...</p>;
  if (error || !room) return <p className="text-red-600">{error || "Không tìm thấy phòng."}</p>;

  return (
    <article className="rounded-xl border bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <Link to="/rooms" className="text-teal-700 hover:underline">← Danh sách phòng trống</Link>
      <h1 className="mt-5 text-2xl font-bold">{room.name}</h1>
      <p className="mt-1 text-zinc-500">{room.propertyId.name} — {room.propertyId.address}</p>
      {room.images.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {room.images.map((url) => (
            <img
              key={url}
              src={url}
              alt={`Hình phòng ${room.name}`}
              className="h-56 w-full rounded-xl object-cover"
            />
          ))}
        </div>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <p><span className="text-zinc-500">Diện tích:</span> <strong>{room.area} m²</strong></p>
        <p><span className="text-teal-700">Giá thuê:</span> <strong>{room.rentPrice.toLocaleString("vi-VN")} đ/tháng</strong></p>
        <p><span className="text-zinc-500">Phí dịch vụ:</span> <strong>{room.serviceFee.toLocaleString("vi-VN")} đ</strong></p>
      </div>
      {room.description && <p className="mt-6 whitespace-pre-line text-zinc-600 dark:text-zinc-300">{room.description}</p>}
    </article>
  );
}
