
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  roomService,
  propertyService,
  type Property,
} from "../../services/propertyRoomService";

export default function RoomFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    propertyId: "",
    name: "",
    area: "",
    rentPrice: "",
    electricityUnitPrice: "",
    waterUnitPrice: "",
    serviceFee: "",
    description: "",
    images: [] as string[],
  });

  // Lấy danh sách nhà trọ và thông tin phòng khi chỉnh sửa
  useEffect(() => {
    const loadData = async () => {
      try {
        const propertyData = await propertyService.getAll();
        setProperties(propertyData);

        if (id) {
          const room = await roomService.getById(id);
          const propertyId =
            typeof room.propertyId === "object"
              ? room.propertyId.id || room.propertyId._id || ""
              : room.propertyId;

          setForm({
            propertyId,
            name: room.name,
            area: String(room.area),
            rentPrice: String(room.rentPrice),
            electricityUnitPrice: String(room.electricityUnitPrice),
            waterUnitPrice: String(room.waterUnitPrice),
            serviceFee: String(room.serviceFee),
            description: room.description || "",
            images: room.images || [],
          });
        } else if (propertyData.length > 0) {
          const firstProperty = propertyData[0];
          setForm((prev) => ({
            ...prev,
            propertyId: firstProperty.id || firstProperty._id || "",
          }));
        }
      } catch {
        setError("Không thể tải dữ liệu. Vui lòng thử lại.");
      } finally {
        setInitialLoading(false);
      }
    };

    loadData();
  }, [id]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (
      !form.propertyId ||
      !form.name.trim() ||
      !form.area ||
      !form.rentPrice ||
      !form.electricityUnitPrice ||
      !form.waterUnitPrice ||
      !form.serviceFee
    ) {
      setError("Vui lòng nhập đầy đủ các thông tin bắt buộc.");
      return;
    }

    const numericValues = [
      form.area,
      form.rentPrice,
      form.electricityUnitPrice,
      form.waterUnitPrice,
      form.serviceFee,
    ];

    if (
      numericValues.some(
        (value) => !Number.isFinite(Number(value)) || Number(value) < 0
      ) ||
      Number(form.area) <= 0
    ) {
      setError("Diện tích phải lớn hơn 0. Các mức giá không được âm.");
      return;
    }

    const roomData = {
      propertyId: form.propertyId,
      name: form.name.trim(),
      area: Number(form.area),
      rentPrice: Number(form.rentPrice),
      electricityUnitPrice: Number(form.electricityUnitPrice),
      waterUnitPrice: Number(form.waterUnitPrice),
      serviceFee: Number(form.serviceFee),
      description: form.description.trim(),
      images: form.images,
    };

    try {
      setLoading(true);

      if (id) {
        await roomService.update(id, roomData);
      } else {
        await roomService.create(roomData);
      }

      navigate("/owner/rooms");
    } catch {
      setError("Không thể lưu thông tin phòng. Vui lòng kiểm tra lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    if (form.images.length >= 5) {
      setError("Tối đa 5 hình ảnh.");
      return;
    }
    try {
      setUploadingImage(true);
      setError("");
      const uploaded = await roomService.uploadImage(file);
      setForm((current) => ({ ...current, images: [...current.images, uploaded.url] }));
    } catch {
      setError("Không thể tải hình ảnh lên. Kiểm tra cấu hình Cloudinary.");
    } finally {
      setUploadingImage(false);
    }
  };

  if (initialLoading) {
    return <p className="p-6">Đang tải dữ liệu...</p>;
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Link
            to="/owner/rooms"
            className="text-blue-600 hover:underline"
          >
            ← Quay lại danh sách phòng
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-gray-800">
            {isEdit ? "Chỉnh sửa phòng" : "Thêm phòng mới"}
          </h1>

          <p className="mt-1 text-gray-500">
            Nhập thông tin chi tiết của phòng trọ
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border bg-white p-6 shadow-sm"
        >
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block font-medium">
              Nhà trọ <span className="text-red-500">*</span>
            </label>

            <select
              name="propertyId"
              value={form.propertyId}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3"
            >
              <option value="">-- Chọn nhà trọ --</option>

              {properties.map((property) => (
                <option
                  key={property.id || property._id}
                  value={property.id || property._id}
                >
                  {property.name}
                </option>
              ))}
            </select>

            {properties.length === 0 && (
              <p className="mt-2 text-sm text-red-500">
                Bạn cần tạo nhà trọ trước khi thêm phòng.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Tên phòng <span className="text-red-500">*</span>
            </label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Ví dụ: Phòng 101"
              required
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block font-medium">
                Diện tích (m²) *
              </label>

              <input
                type="number"
                name="area"
                value={form.area}
                onChange={handleChange}
                min="0.01"
                step="any"
                required
                className="w-full rounded-lg border p-3"
                placeholder="Ví dụ: 25"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Giá thuê (VNĐ) *
              </label>

              <input
                type="number"
                name="rentPrice"
                value={form.rentPrice}
                onChange={handleChange}
                min="0"
                required
                className="w-full rounded-lg border p-3"
                placeholder="Ví dụ: 2500000"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Đơn giá điện (VNĐ/kWh) *
              </label>

              <input
                type="number"
                name="electricityUnitPrice"
                value={form.electricityUnitPrice}
                onChange={handleChange}
                min="0"
                required
                className="w-full rounded-lg border p-3"
                placeholder="Ví dụ: 3500"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Đơn giá nước (VNĐ/m³) *
              </label>

              <input
                type="number"
                name="waterUnitPrice"
                value={form.waterUnitPrice}
                onChange={handleChange}
                min="0"
                required
                className="w-full rounded-lg border p-3"
                placeholder="Ví dụ: 15000"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Phí dịch vụ (VNĐ) *
            </label>

            <input
              type="number"
              name="serviceFee"
              value={form.serviceFee}
              onChange={handleChange}
              min="0"
              required
              className="w-full rounded-lg border p-3"
              placeholder="Ví dụ: 100000"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Mô tả phòng
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="Nhập mô tả phòng..."
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Hình ảnh phòng (tối đa 5)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingImage || form.images.length >= 5}
              onChange={(event) => void handleImageUpload(event.target.files?.[0])}
              className="block w-full rounded-lg border p-2"
            />
            {uploadingImage && (
              <p className="mt-2 text-sm text-gray-500">Đang tải hình ảnh...</p>
            )}
            {form.images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {form.images.map((url) => (
                  <div key={url} className="w-32">
                    <img
                      src={url}
                      alt="Hình phòng"
                      className="h-20 w-32 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((current) => ({
                        ...current,
                        images: current.images.filter((image) => image !== url),
                      }))}
                      className="mt-1 text-sm text-red-600 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
            <Link
              to="/owner/rooms"
              className="rounded-lg border px-5 py-2.5 text-gray-600 hover:bg-gray-100"
            >
              Hủy
            </Link>

            <button
              type="submit"
              disabled={loading || properties.length === 0}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Đang lưu..."
                : isEdit
                  ? "Cập nhật phòng"
                  : "Thêm phòng"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
