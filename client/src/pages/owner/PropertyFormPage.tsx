
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { propertyService } from "../../services/propertyRoomService";

function PropertyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    name: "",
    address: "",
    description: "",
    images: [] as string[],
  });

  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    propertyService.getById(id)
      .then((property) => {
        setForm({
          name: property.name,
          address: property.address,
          description: property.description || "",
          images: property.images || [],
        });
      })
      .catch(() => setError("Không thể tải thông tin nhà trọ."));
  }, [id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.address.trim()) {
      setError("Vui lòng nhập tên và địa chỉ nhà trọ.");
      return;
    }

    try {
      setLoading(true);

      if (id) {
        await propertyService.update(id, form);
      } else {
        await propertyService.create(form);
      }

      navigate("/owner/properties");
    } catch {
      setError("Không thể lưu nhà trọ. Vui lòng thử lại.");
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
      const uploaded = await propertyService.uploadImage(file);
      setForm((current) => ({ ...current, images: [...current.images, uploaded.url] }));
    } catch {
      setError("Không thể tải hình ảnh lên. Kiểm tra cấu hình Cloudinary.");
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div style={{ maxWidth: 650, margin: "30px auto", padding: 20 }}>
      <h2>{isEdit ? "Chỉnh sửa nhà trọ" : "Thêm nhà trọ"}</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label>Tên nhà trọ</label>
          <input
            style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 16px" }}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nhập tên nhà trọ"
          />
        </div>

        <div>
          <label>Địa chỉ</label>
          <input
            style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 16px" }}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Nhập địa chỉ"
          />
        </div>

        <div>
          <label>Mô tả</label>
          <textarea
            style={{ display: "block", width: "100%", padding: 10, margin: "8px 0 16px" }}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Mô tả nhà trọ"
          />
        </div>

        <div>
          <label>Hình ảnh (tối đa 5)</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploadingImage || form.images.length >= 5}
            style={{ display: "block", margin: "8px 0" }}
            onChange={(event) => void handleImageUpload(event.target.files?.[0])}
          />
          {uploadingImage && <p>Đang tải hình ảnh...</p>}
          {form.images.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              {form.images.map((url) => (
                <div key={url} style={{ width: 120 }}>
                  <img
                    src={url}
                    alt="Hình nhà trọ"
                    style={{ width: 120, height: 80, objectFit: "cover", borderRadius: 6 }}
                  />
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({
                      ...current,
                      images: current.images.filter((image) => image !== url),
                    }))}
                    style={{ marginTop: 4 }}
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Đang lưu..." : "Lưu nhà trọ"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/owner/properties")}
          style={{ marginLeft: 10 }}
        >
          Hủy
        </button>
      </form>
    </div>
  );
}

export default PropertyFormPage;
