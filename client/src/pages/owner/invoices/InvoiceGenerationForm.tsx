import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { ROUTES } from '../../../constants/routes';
import { invoiceService } from '../../../services/invoiceService';
import type { KetQuaDongPhatHanhHoaDon, PhongPhatHanhHoaDon, ThongKeHangLoat } from '../../../types/billing';
import { getApiErrorMessage } from '../../../utils/format';

const GIOI_HAN_PHONG = 50;
const dinhDangThangVietNam = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
});

function layKyMacDinh(kyHienTai: string) {
  const [nam, thang] = kyHienTai.split('-').map(Number);
  return new Date(Date.UTC(nam, thang - 2, 1)).toISOString().slice(0, 7);
}

type DanhSachPhong = { items: PhongPhatHanhHoaDon[]; error?: string };
type DongThanhCong = Extract<KetQuaDongPhatHanhHoaDon, { success: true }>;
type DongThatBai = Extract<KetQuaDongPhatHanhHoaDon, { success: false }>;

interface InvoiceGenerationFormProps {
  search: string;
  onClose: () => void;
  onIssued: () => void;
}

export function InvoiceGenerationForm({ search, onClose, onIssued }: InvoiceGenerationFormProps) {
  const [kyHienTai] = useState(() => dinhDangThangVietNam.format(new Date()));
  const [ky, datKy] = useState(() => layKyMacDinh(kyHienTai));
  const [hanThanhToan, datHanThanhToan] = useState('');
  const [danhSach, datDanhSach] = useState<DanhSachPhong>();
  const [lanTai, datLanTai] = useState(0);
  const [daChon, datDaChon] = useState<string[]>([]);
  const [dangGui, datDangGui] = useState(false);
  const [loiGui, datLoiGui] = useState('');
  const [thongKe, datThongKe] = useState<ThongKeHangLoat>();
  const [daPhatHanh, datDaPhatHanh] = useState<DongThanhCong[]>([]);
  const [cacDongLoi, datCacDongLoi] = useState<DongThatBai[]>([]);
  const dangGuiRef = useRef(false);

  useEffect(() => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ky)) return;
    const controller = new AbortController();
    void invoiceService.layPhongPhatHanh(ky, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) datDanhSach({ items });
      },
      (loi) => {
        if (!controller.signal.aborted) {
          datDanhSach({ items: [], error: getApiErrorMessage(loi, 'Không tải được phòng cho kỳ này.') });
        }
      },
    );
    return () => controller.abort();
  }, [ky, lanTai]);

  function doiKy(kyMoi: string) {
    datKy(kyMoi);
    datDanhSach(undefined);
    datDaChon([]);
    datLoiGui('');
    datThongKe(undefined);
    datDaPhatHanh([]);
    datCacDongLoi([]);
  }

  async function guiYeuCau(suKien: FormEvent<HTMLFormElement>) {
    suKien.preventDefault();
    if (dangGuiRef.current || !hanThanhToan || !daChon.length || daChon.length > GIOI_HAN_PHONG) return;
    dangGuiRef.current = true;
    datDangGui(true);
    datLoiGui('');
    const chung = { period: ky, dueDate: hanThanhToan };

    try {
      if (daChon.length === 1) {
        const hoaDon = await invoiceService.phatHanhHoaDon({ ...chung, roomId: daChon[0] });
        datDaPhatHanh((truoc) => [...truoc, { roomId: hoaDon.roomId, success: true, invoiceId: hoaDon._id }]);
        datDaChon([]);
        datCacDongLoi((truoc) => truoc.filter((dong) => dong.roomId !== daChon[0]));
        datThongKe({ total: 1, succeeded: 1, failed: 0 });
        onIssued();
      } else {
        const { data, meta } = await invoiceService.phatHanhHoaDonHangLoat({ ...chung, roomIds: daChon });
        const thanhCong = data.filter((dong) => dong.success);
        const thatBai = data.flatMap((dong, viTri) => dong.success
          ? []
          : [{ ...dong, roomId: dong.roomId ?? daChon[viTri] ?? null }]);
        datDaPhatHanh((truoc) => [...truoc, ...thanhCong]);
        datDaChon(thatBai.flatMap((dong) => dong.roomId ? [dong.roomId] : []));
        datCacDongLoi((truoc) => [
          ...truoc.filter((dong) => dong.roomId && !daChon.includes(dong.roomId)),
          ...thatBai,
        ]);
        datThongKe(meta);
        if (thanhCong.length) onIssued();
      }
    } catch (loi) {
      datLoiGui(getApiErrorMessage(loi, 'Không thể phát hành hóa đơn. Vui lòng thử lại.'));
    } finally {
      dangGuiRef.current = false;
      datDangGui(false);
    }
  }

  const tenPhong = (roomId: string | null) => danhSach?.items.find((phong) => phong.roomId === roomId)?.roomName
    ?? roomId ?? 'Phòng chưa xác định';

  return (
    <Modal isOpen onClose={() => { if (!dangGuiRef.current) onClose(); }} title="Phát hành hóa đơn" size="lg">
      <form onSubmit={guiYeuCau} className="max-h-[70vh] space-y-4 overflow-y-auto p-1" aria-busy={dangGui}>
        <fieldset disabled={dangGui} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">
              <span>Kỳ hóa đơn</span>
              <Input type="month" required max={kyHienTai} value={ky} onChange={(suKien) => doiKy(suKien.target.value)} />
            </label>
            <label className="space-y-1 text-sm font-medium">
              <span>Hạn thanh toán</span>
              <Input type="date" required value={hanThanhToan} onChange={(suKien) => datHanThanhToan(suKien.target.value)} />
            </label>
          </div>

          {ky && !danhSach && <p role="status" className="text-sm">Đang tải phòng có chỉ số của kỳ này…</p>}
          {danhSach?.error && (
            <Alert variant="danger" title="Không tải được danh sách phòng">
              <p>{danhSach.error}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => {
                datDanhSach(undefined);
                datLanTai((lan) => lan + 1);
              }}>Tải lại</Button>
            </Alert>
          )}
          {danhSach && !danhSach.error && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Phòng ({daChon.length}/{GIOI_HAN_PHONG})</legend>
              {danhSach.items.length === 0 ? (
                <p className="text-sm text-zinc-500">Chưa có phòng có chỉ số tháng và hợp đồng bao phủ kỳ này.</p>
              ) : (
                <div className="max-h-48 divide-y divide-stone-200 overflow-y-auto rounded-lg border border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
                  {danhSach.items.map((phong) => {
                    const duocChon = daChon.includes(phong.roomId);
                    const daTao = daPhatHanh.some((dong) => dong.roomId === phong.roomId);
                    return (
                      <label key={phong.roomId} className="flex items-start gap-3 px-3 py-2 text-sm">
                        <input type="checkbox" className="mt-1 accent-teal-700" checked={duocChon}
                          disabled={daTao || (!duocChon && daChon.length >= GIOI_HAN_PHONG)}
                          onChange={(suKien) => {
                            const chon = suKien.target.checked;
                            datDaChon((truoc) => chon ? [...truoc, phong.roomId] : truoc.filter((ma) => ma !== phong.roomId));
                          }} />
                        <span className="min-w-0 break-words">
                          <span className="block font-medium">{phong.roomName}</span>
                          <span className="text-zinc-500 dark:text-zinc-400">
                            {phong.tenantName ?? 'Chưa có thông tin người thuê'}{daTao && ' · Đã phát hành'}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
          )}
        </fieldset>

        {loiGui && <Alert variant="danger">{loiGui}</Alert>}
        {thongKe && (
          <section aria-label="Kết quả phát hành" aria-live="polite" className="space-y-2 text-sm">
            <p className="font-medium">Lần gửi gần nhất: {thongKe.succeeded}/{thongKe.total} thành công · {thongKe.failed} lỗi</p>
            {thongKe.requestId && <p className="break-all text-zinc-500">Mã yêu cầu: {thongKe.requestId}</p>}
            <ul className="space-y-1">
              {daPhatHanh.map((dong) => (
                <li key={dong.invoiceId}>
                  <Link className="text-teal-700 underline dark:text-teal-400"
                    to={{ pathname: ROUTES.OWNER_INVOICE_DETAIL.replace(':id', encodeURIComponent(dong.invoiceId)), search }}>
                    Xem hóa đơn phòng {tenPhong(dong.roomId)}
                  </Link>
                </li>
              ))}
              {cacDongLoi.map((dong, viTri) => (
                <li key={`${dong.roomId}-${viTri}`} className="text-rose-700 dark:text-rose-400">
                  {tenPhong(dong.roomId)} · {dong.error.message}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-stone-200 pt-3 dark:border-zinc-800">
          <Button variant="outline" onClick={onClose} disabled={dangGui}>Đóng</Button>
          <Button type="submit" isLoading={dangGui} disabled={!daChon.length || !hanThanhToan}>
            {cacDongLoi.length ? 'Thử lại phòng đã chọn' : 'Phát hành hóa đơn'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
