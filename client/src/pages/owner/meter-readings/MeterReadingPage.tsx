import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { meterService } from '../../../services/invoiceService';
import type { DongGhiChiSo, KetQuaDongGhiChiSo, ThongKeHangLoat } from '../../../types/billing';
import { getApiErrorMessage } from '../../../utils/format';
import { layKyHienTai, layPhongCoHopDong, luocDoDongNhap, luocDoKyGhi, type DuLieuDongNhap } from './meterReadingForm';

interface DongNhapChiSo extends DuLieuDongNhap {
  maDong: number;
  loiNhap?: string;
  ketQua?: KetQuaDongGhiChiSo;
}

type TrangThaiTaiPhong =
  | { trangThai: 'dangTai' }
  | { trangThai: 'daTai'; cacPhong: SelectOption[] }
  | { trangThai: 'loi'; thongBao: string };

const oNhap = 'block min-w-0 space-y-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-200';
const thongBaoPhang = 'rounded-none! border-x-0! border-b-0! bg-transparent! px-0!';
const khungTrongPhang = 'border-y border-stone-200 dark:border-zinc-800 [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent';

// Mã dòng độc lập với mã phòng để kết quả vẫn đúng khi đổi hoặc xóa dòng.
function taoDongNhap(maDong: number): DongNhapChiSo {
  return { maDong, roomId: '', electricityCurrent: '', waterCurrent: '' };
}

// Trang ghi chỉ số tháng chỉ gửi dữ liệu đồng hồ và hiển thị quyết định từ Backend.
export function MeterReadingPage() {
  const [kyGhi, datKyGhi] = useState(layKyHienTai);
  const [cacDong, datCacDong] = useState(() => [taoDongNhap(1)]);
  const [taiPhong, datTaiPhong] = useState<TrangThaiTaiPhong>({ trangThai: 'dangTai' });
  const [lanTai, datLanTai] = useState(0);
  const [dangGhi, datDangGhi] = useState(false);
  const [loiKy, datLoiKy] = useState<string>();
  const [loiGui, datLoiGui] = useState<string>();
  const [thongKe, datThongKe] = useState<ThongKeHangLoat>();
  const maDongTiepTheo = useRef(2);

  useEffect(() => {
    let dangMoTrang = true;
    void layPhongCoHopDong().then(
      (cacPhong) => { if (dangMoTrang) datTaiPhong({ trangThai: 'daTai', cacPhong }); },
      (loi) => {
        if (dangMoTrang) datTaiPhong({ trangThai: 'loi', thongBao: getApiErrorMessage(loi, 'Không thể tải danh sách phòng') });
      },
    );
    return () => { dangMoTrang = false; };
  }, [lanTai]);

  const coDongCanGhi = cacDong.some((dong) => !dong.ketQua?.success);

  // Giữ bản nháp chưa lưu khi đổi kỳ và bỏ chỉ số đã lưu của kỳ cũ.
  function doiKy(kyMoi: string) {
    datKyGhi(kyMoi);
    datLoiKy(undefined);
    datLoiGui(undefined);
    datThongKe(undefined);
    datCacDong((danhSach) => danhSach.map((dong) => ({
      ...dong,
      electricityCurrent: dong.ketQua?.success ? '' : dong.electricityCurrent,
      waterCurrent: dong.ketQua?.success ? '' : dong.waterCurrent,
      loiNhap: undefined,
      ketQua: undefined,
    })));
  }

  function themDong() {
    const dongMoi = taoDongNhap(maDongTiepTheo.current++);
    datCacDong((danhSach) => [...danhSach, dongMoi]);
  }

  function suaDong(maDong: number, truong: keyof DuLieuDongNhap, giaTri: string) {
    datCacDong((danhSach) => danhSach.map((dong) => dong.maDong === maDong
      ? { ...dong, [truong]: giaTri, loiNhap: undefined, ketQua: undefined }
      : dong));
  }

  // Chỉ gửi dòng chưa lưu và ghép kết quả theo thứ tự request, kể cả dòng lỗi không có mã phòng.
  async function guiChiSo(suKien: FormEvent<HTMLFormElement>) {
    suKien.preventDefault();
    if (dangGhi || !coDongCanGhi) return;

    datLoiGui(undefined);
    const kyHopLe = luocDoKyGhi.safeParse(kyGhi);
    if (!kyHopLe.success) {
      datLoiKy(kyHopLe.error.issues[0]?.message);
      return;
    }

    const maPhongDaChon = new Set(cacDong.filter((dong) => dong.ketQua?.success).map((dong) => dong.roomId));
    const loiNhap = new Map<number, string>();
    const cacDongGui: { maDong: number; duLieu: DongGhiChiSo }[] = [];
    for (const dong of cacDong) {
      if (dong.ketQua?.success) continue;
      const duLieu = luocDoDongNhap.safeParse(dong);
      if (!duLieu.success) {
        loiNhap.set(dong.maDong, duLieu.error.issues.map((loi) => loi.message).join('. '));
      } else if (maPhongDaChon.has(duLieu.data.roomId)) {
        loiNhap.set(dong.maDong, 'Phòng đã có trong bảng của kỳ này');
      } else {
        maPhongDaChon.add(duLieu.data.roomId);
        cacDongGui.push({ maDong: dong.maDong, duLieu: duLieu.data });
      }
    }

    if (loiNhap.size > 0) {
      datCacDong((danhSach) => danhSach.map((dong) => ({ ...dong, loiNhap: loiNhap.get(dong.maDong) })));
      datLoiGui('Kiểm tra các dòng được đánh dấu trước khi lưu');
      return;
    }

    datDangGhi(true);
    try {
      const phanHoi = await meterService.ghiChiSoHangLoat({
        period: kyHopLe.data,
        readings: cacDongGui.map((dong) => dong.duLieu),
      });
      if (phanHoi.data.length !== cacDongGui.length) {
        datLoiGui('Phản hồi không đủ kết quả cho các dòng đã gửi');
        return;
      }

      const ketQuaTheoDong = new Map(cacDongGui.map((dong, viTri) => [dong.maDong, phanHoi.data[viTri]]));
      datThongKe(phanHoi.meta);
      datCacDong((danhSach) => danhSach.map((dong) => ketQuaTheoDong.has(dong.maDong)
        ? { ...dong, ketQua: ketQuaTheoDong.get(dong.maDong), loiNhap: undefined }
        : dong));
    } catch (loi) {
      datLoiGui(getApiErrorMessage(loi, 'Không thể lưu chỉ số điện nước. Vui lòng thử lại'));
    } finally {
      datDangGhi(false);
    }
  }

  return (
    <section>
      <PageHeader title="Ghi chỉ số điện nước" subtitle="Nhập chỉ số mới cho các phòng đang có hợp đồng hiệu lực." />

      {taiPhong.trangThai === 'dangTai' && <Loading label="Đang tải danh sách phòng..." />}
      {taiPhong.trangThai === 'loi' && (
        <Alert variant="danger" title="Không tải được danh sách phòng" className={thongBaoPhang}>
          <p>{taiPhong.thongBao}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => {
            datTaiPhong({ trangThai: 'dangTai' });
            datLanTai((lan) => lan + 1);
          }}>Tải lại danh sách phòng</Button>
        </Alert>
      )}
      {taiPhong.trangThai === 'daTai' && taiPhong.cacPhong.length === 0 && (
        <div className={khungTrongPhang}>
          <EmptyState title="Chưa có phòng đang cho thuê" description="Phòng sẽ xuất hiện ở đây khi có hợp đồng đang hoạt động." />
        </div>
      )}
      {taiPhong.trangThai === 'daTai' && taiPhong.cacPhong.length > 0 && (
        <form noValidate onSubmit={guiChiSo} className="space-y-5" aria-busy={dangGhi}>
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <label className={`${oNhap} w-full sm:w-52`}>
                <span>Kỳ ghi chỉ số</span>
                <Input type="month" required value={kyGhi} disabled={dangGhi} hasError={Boolean(loiKy)}
                  aria-invalid={Boolean(loiKy)} onChange={(suKien) => doiKy(suKien.target.value)} />
                {loiKy && <span className="block text-xs text-rose-700 dark:text-rose-300">{loiKy}</span>}
              </label>
              <Button variant="outline" disabled={dangGhi} leftIcon={<Plus className="size-4" aria-hidden="true" />} onClick={themDong}>
                Thêm phòng
              </Button>
            </div>

            {cacDong.length === 0 && (
              <div className={khungTrongPhang}>
                <EmptyState title="Chưa có dòng nhập chỉ số" description="Chọn Thêm phòng để bắt đầu." />
              </div>
            )}
            {cacDong.length > 0 && (
              <ul className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-zinc-800 dark:border-zinc-800" aria-label="Các dòng nhập chỉ số">
                {cacDong.map((dong, viTri) => {
                  const daLuu = dong.ketQua?.success === true;
                  const thongBaoDong = dong.loiNhap ?? (dong.ketQua?.success === false ? dong.ketQua.error.message : undefined);
                  const loiCoDinhDanh = `loi-dong-chi-so-${dong.maDong}`;
                  return (
                    <li key={dong.maDong} className="space-y-3 py-4">
                      <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                        <label className={`${oNhap} col-span-2 sm:col-span-1`}>
                          <span>Phòng</span>
                          <Select placeholder="Chọn phòng" aria-label={`Phòng, dòng ${viTri + 1}`} value={dong.roomId}
                            disabled={dangGhi || daLuu} aria-describedby={thongBaoDong ? loiCoDinhDanh : undefined}
                            options={taiPhong.cacPhong} onChange={(suKien) => suaDong(dong.maDong, 'roomId', suKien.target.value)} />
                        </label>
                        <label className={oNhap}>
                          <span>Điện mới <span className="font-normal text-zinc-500">(kWh)</span></span>
                          <Input type="number" min="0" step="any" inputMode="decimal" aria-label={`Điện mới, dòng ${viTri + 1}`}
                            value={dong.electricityCurrent} disabled={dangGhi || daLuu} aria-describedby={thongBaoDong ? loiCoDinhDanh : undefined}
                            onChange={(suKien) => suaDong(dong.maDong, 'electricityCurrent', suKien.target.value)} />
                        </label>
                        <label className={oNhap}>
                          <span>Nước mới <span className="font-normal text-zinc-500">(m³)</span></span>
                          <Input type="number" min="0" step="any" inputMode="decimal" aria-label={`Nước mới, dòng ${viTri + 1}`}
                            value={dong.waterCurrent} disabled={dangGhi || daLuu} aria-describedby={thongBaoDong ? loiCoDinhDanh : undefined}
                            onChange={(suKien) => suaDong(dong.maDong, 'waterCurrent', suKien.target.value)} />
                        </label>
                        {!daLuu && (
                          <Button variant="ghost" size="sm" className="col-span-2 justify-self-end sm:col-span-1 sm:mt-7"
                            aria-label={`Xóa dòng ${viTri + 1}`} disabled={dangGhi}
                            leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
                            onClick={() => datCacDong((danhSach) => danhSach.filter((muc) => muc.maDong !== dong.maDong))}>
                            Xóa
                          </Button>
                        )}
                      </div>
                      {daLuu && <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Đã lưu chỉ số</p>}
                      {thongBaoDong && <p id={loiCoDinhDanh} className="text-sm text-rose-700 dark:text-rose-300">{thongBaoDong}</p>}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex justify-end">
              <Button type="submit" isLoading={dangGhi} disabled={!coDongCanGhi}>
                {dangGhi ? 'Đang lưu chỉ số...' : 'Lưu chỉ số'}
              </Button>
            </div>
          </div>

          {loiGui && <Alert variant="danger" title="Chưa lưu được chỉ số" className={thongBaoPhang}>{loiGui}</Alert>}
          {thongKe && (
            <Alert variant={thongKe.failed > 0 ? 'warning' : 'success'} title="Kết quả lần lưu gần nhất" className={thongBaoPhang}>
              {thongKe.succeeded}/{thongKe.total} dòng đã lưu · {thongKe.failed} dòng có lỗi
            </Alert>
          )}
        </form>
      )}
    </section>
  );
}
