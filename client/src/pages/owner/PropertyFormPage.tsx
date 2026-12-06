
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
        await propertyService.create({
          ...form,
          images: [],
        });
      }

      navigate("/owner/properties");
    } catch {
      setError("Không thể lưu nhà trọ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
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
