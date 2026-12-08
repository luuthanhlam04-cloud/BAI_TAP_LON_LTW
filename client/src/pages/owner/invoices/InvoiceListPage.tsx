import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Pagination } from '../../../components/common/Pagination';
import { Table, type TableColumn } from '../../../components/common/Table';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { ROUTES } from '../../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../../store';
import { taiDanhSachHoaDonChuNha } from '../../../store/slices/invoiceSlice';
import type { Invoice, TrangThaiHoaDon } from '../../../types/billing';
import { formatDateVN, formatVnd } from '../../../utils/format';
import { InvoiceGenerationForm } from './InvoiceGenerationForm';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';

const luaChonTrangThai = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'UNPAID', label: 'Chưa thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán' },
];

// Dùng bộ lọc trong URL để chủ nhà có thể quay lại đúng danh sách sau khi xem chi tiết.
export function InvoiceListPage() {
  const guiHanhDong = useAppDispatch();
  const { danhSach, phanTrang, taiDanhSach } = useAppSelector((trangThai) => trangThai.invoices);
  const [thamSo, datThamSo] = useSearchParams();
  const { search: truyVan } = useLocation();
  const [khoaDaGui, datKhoaDaGui] = useState('');
  const [lanTai, datLanTai] = useState(0);
  const [moPhatHanh, datMoPhatHanh] = useState(false);

  const thamSoKy = thamSo.get('period') ?? '';
  const ky = /^\d{4}-(0[1-9]|1[0-2])$/.test(thamSoKy) && Number(thamSoKy.slice(0, 4)) >= 100
    ? thamSoKy
    : undefined;
  const thamSoTrangThai = thamSo.get('status');
  const trangThai = thamSoTrangThai === 'UNPAID' || thamSoTrangThai === 'PAID' ? thamSoTrangThai : undefined;
  const trangNhap = Number(thamSo.get('page'));
  const trang = Number.isSafeInteger(trangNhap) && trangNhap > 0 ? trangNhap : 1;
  const khoaYeuCau = `${ky ?? ''}:${trangThai ?? ''}:${trang}:${lanTai}`;

  useEffect(() => {
    const yeuCau = guiHanhDong(taiDanhSachHoaDonChuNha({ page: trang, period: ky, status: trangThai }));
    datKhoaDaGui(khoaYeuCau);
    return () => { yeuCau.abort(); };
  }, [guiHanhDong, khoaYeuCau, ky, trang, trangThai]);

  function doiTrang(trangMoi: number, kyMoi = ky ?? '', trangThaiMoi = trangThai ?? '') {
    const thamSoMoi = new URLSearchParams();
    if (kyMoi) thamSoMoi.set('period', kyMoi);
    if (trangThaiMoi) thamSoMoi.set('status', trangThaiMoi);
    if (trangMoi > 1) thamSoMoi.set('page', String(trangMoi));
    datThamSo(thamSoMoi);
  }

  const dangTai = khoaDaGui !== khoaYeuCau || taiDanhSach.trangThai === 'idle' || taiDanhSach.trangThai === 'loading';
  const coLoi = !dangTai && taiDanhSach.trangThai === 'failed';
  const cacCot: TableColumn<Invoice>[] = [
    { key: 'period', header: 'Kỳ hóa đơn', render: (hoaDon) => hoaDon.period },
    { key: 'roomId', header: 'Phòng', render: (hoaDon) => hoaDon.room?.name || hoaDon.roomId },
    { key: 'tenant', header: 'Người thuê', render: (hoaDon) => hoaDon.tenant?.fullName || 'Chưa có thông tin người thuê' },
    { key: 'dueDate', header: 'Hạn thanh toán', render: (hoaDon) => formatDateVN(hoaDon.dueDate) },
    { key: 'totalAmount', header: 'Tổng tiền', className: 'whitespace-nowrap text-right tabular-nums', render: (hoaDon) => formatVnd(hoaDon.totalAmount) },
    { key: 'status', header: 'Trạng thái', className: 'whitespace-nowrap', render: (hoaDon) => <InvoiceStatusBadge status={hoaDon.status} isOverdue={hoaDon.isOverdue} /> },
    {
      key: 'detail', header: 'Chi tiết', className: 'whitespace-nowrap text-right',
      render: (hoaDon) => (
        <Link
          to={{ pathname: ROUTES.OWNER_INVOICE_DETAIL.replace(':id', encodeURIComponent(hoaDon._id)), search: truyVan }}
          aria-label={`Xem hóa đơn kỳ ${hoaDon.period} của phòng ${hoaDon.room?.name || hoaDon.roomId}`}
          className="font-medium text-teal-700 underline-offset-4 hover:underline focus-visible:underline dark:text-teal-400"
        >
          Xem chi tiết
        </Link>
      ),
    },
  ];

  return (
    <section>
      <PageHeader title="Danh sách hóa đơn"
        action={<Button onClick={() => datMoPhatHanh(true)}>Phát hành hóa đơn</Button>} />
      {moPhatHanh && (
        <InvoiceGenerationForm search={truyVan} onClose={() => datMoPhatHanh(false)}
          onIssued={() => datLanTai((lan) => lan + 1)} />
      )}
      <div className="mb-4 flex flex-wrap gap-4">
        <div className="w-full max-w-xs space-y-1.5">
          <label htmlFor="loc-ky-hoa-don" className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Kỳ hóa đơn</label>
          <div className="flex items-center gap-2">
            <Input id="loc-ky-hoa-don" type="month" value={ky ?? ''}
              onChange={(suKien) => doiTrang(1, suKien.target.value)} />
            {ky && <Button variant="outline" onClick={() => doiTrang(1, '')}>Xóa kỳ</Button>}
          </div>
        </div>
        <div className="w-full max-w-xs space-y-1.5">
          <label htmlFor="loc-trang-thai-hoa-don" className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Trạng thái thanh toán</label>
          <Select id="loc-trang-thai-hoa-don" value={trangThai ?? ''} options={luaChonTrangThai}
            onChange={(suKien) => doiTrang(1, ky, suKien.target.value as TrangThaiHoaDon | '')} />
        </div>
      </div>

      {coLoi ? (
        <Alert variant="danger" title="Không tải được danh sách hóa đơn">
          <p>{taiDanhSach.loi ?? 'Vui lòng thử lại.'}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => datLanTai((lan) => lan + 1)}>Tải lại</Button>
        </Alert>
      ) : (
        <>
          <div className="mb-4">
            <Table columns={cacCot} data={danhSach} rowKey={(hoaDon) => hoaDon._id} isLoading={dangTai}
              emptyTitle={ky || trangThai ? 'Không có hóa đơn theo bộ lọc' : 'Chưa có hóa đơn để hiển thị'}
              emptyAction={trang > 1 ? <Button variant="outline" onClick={() => doiTrang(1)}>Về trang đầu</Button> : undefined} />
          </div>
          {!dangTai && phanTrang && danhSach.length > 0 && (
            <Pagination meta={phanTrang} onPageChange={(trangMoi) => doiTrang(trangMoi)} />
          )}
        </>
      )}
    </section>
  );
}
