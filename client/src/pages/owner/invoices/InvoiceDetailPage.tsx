import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { PageHeader } from '../../../components/layout/PageHeader';
import { RecordPaymentModal } from '../../../components/payments/RecordPaymentModal';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { ROUTES } from '../../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../../store';
import { taiChiTietHoaDonChuNha } from '../../../store/slices/invoiceSlice';
import type { KhoanTieuThu } from '../../../types/billing';
import { formatDateVN, formatNumberVN, formatVnd } from '../../../utils/format';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';

// Hiển thị từng giá trị snapshot mà Backend đã lưu cho điện hoặc nước.
function ChiTietTieuThu({ tieuDe, donVi, khoan }: { tieuDe: string; donVi: string; khoan: KhoanTieuThu }) {
  return (
    <section className="min-w-0 py-5 md:px-6 md:first:pl-0 md:last:pr-0">
      <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{tieuDe}</h2>
      <dl className="space-y-2.5 text-sm">
        <div className="flex justify-between gap-3"><dt>Chỉ số trước</dt><dd>{formatNumberVN(khoan.previous)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Chỉ số mới</dt><dd>{formatNumberVN(khoan.current)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Mức sử dụng</dt><dd>{formatNumberVN(khoan.usage)} {donVi}</dd></div>
        <div className="flex justify-between gap-3"><dt>Đơn giá</dt><dd>{formatVnd(khoan.unitPrice)}/{donVi}</dd></div>
        <div className="flex justify-between gap-3 border-t border-stone-200 pt-3 font-semibold dark:border-zinc-800">
          <dt>Thành tiền</dt><dd>{formatVnd(khoan.amount)}</dd>
        </div>
      </dl>
    </section>
  );
}

// Tải chi tiết theo mã trên route và hủy yêu cầu cũ khi người dùng rời trang.
export function InvoiceDetailPage() {
  const { id: maHoaDon } = useParams();
  const { search: truyVan } = useLocation();
  const guiHanhDong = useAppDispatch();
  const { hoaDonDangXem: hoaDon, taiChiTiet } = useAppSelector((trangThai) => trangThai.invoices);
  const [lanTai, datLanTai] = useState(0);
  const [khoaDaGui, datKhoaDaGui] = useState('');
  const [moGhiNhanThanhToan, datMoGhiNhanThanhToan] = useState(false);
  const [thongBaoThanhToan, datThongBaoThanhToan] = useState<string | null>(null);
  const khoaYeuCau = `${maHoaDon ?? ''}:${lanTai}`;

  useEffect(() => {
    datMoGhiNhanThanhToan(false);
    datThongBaoThanhToan(null);
  }, [maHoaDon]);

  useEffect(() => {
    if (!maHoaDon) return;
    const yeuCau = guiHanhDong(taiChiTietHoaDonChuNha(maHoaDon));
    datKhoaDaGui(khoaYeuCau);
    return () => { yeuCau.abort(); };
  }, [guiHanhDong, khoaYeuCau, maHoaDon]);

  const veDanhSach = `${ROUTES.OWNER_INVOICES}${truyVan}`;
  const tieuDe = <PageHeader title="Chi tiết hóa đơn" backTo={veDanhSach} backLabel="Danh sách hóa đơn" />;

  if (!maHoaDon) {
    return <section>{tieuDe}<EmptyState title="Thiếu mã hóa đơn" /></section>;
  }
  if (khoaDaGui !== khoaYeuCau || taiChiTiet.trangThai === 'idle' || taiChiTiet.trangThai === 'loading') {
    return <section>{tieuDe}<Loading label="Đang tải chi tiết hóa đơn..." /></section>;
  }
  if (taiChiTiet.trangThai === 'failed') {
    return (
      <section>
        {tieuDe}
        <Alert variant="danger" title="Không tải được chi tiết hóa đơn">
          <p>{taiChiTiet.loi ?? 'Vui lòng thử lại.'}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => datLanTai((lan) => lan + 1)}>Tải lại</Button>
        </Alert>
      </section>
    );
  }
  if (!hoaDon || hoaDon._id.toLowerCase() !== maHoaDon.toLowerCase()) {
    return <section>{tieuDe}<EmptyState title="Không có dữ liệu cho hóa đơn này" /></section>;
  }

  const tieuDeCoHanhDong = (
    <PageHeader
      title="Chi tiết hóa đơn"
      backTo={veDanhSach}
      backLabel="Danh sách hóa đơn"
      action={
        hoaDon.status === 'UNPAID' ? (
          <Button
            size="sm"
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={() => datMoGhiNhanThanhToan(true)}
          >
            Ghi nhận thanh toán
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <section>
      {tieuDeCoHanhDong}
      {thongBaoThanhToan && (
        <Alert
          variant="success"
          className="mb-4"
          onClose={() => datThongBaoThanhToan(null)}
        >
          {thongBaoThanhToan}
        </Alert>
      )}
      <div className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-zinc-800 dark:border-zinc-800">
        <section className="space-y-4 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Kỳ {hoaDon.period}</h2>
            <InvoiceStatusBadge status={hoaDon.status} isOverdue={hoaDon.isOverdue} />
          </div>
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-zinc-500 dark:text-zinc-400">Phòng</dt>
              <dd className="mt-1 break-words font-medium">{hoaDon.room?.name || hoaDon.roomId}</dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Người thuê</dt>
              <dd className="mt-1 font-medium">{hoaDon.tenant?.fullName || 'Chưa có thông tin người thuê'}</dd>
              {hoaDon.tenant?.phone && <dd className="mt-1 text-zinc-600 dark:text-zinc-400">{hoaDon.tenant.phone}</dd>}
            </div>
            <div><dt className="text-zinc-500 dark:text-zinc-400">Ngày phát hành</dt><dd className="mt-1 font-medium">{formatDateVN(hoaDon.issuedAt)}</dd></div>
            <div><dt className="text-zinc-500 dark:text-zinc-400">Hạn thanh toán</dt><dd className="mt-1 font-medium">{formatDateVN(hoaDon.dueDate)}</dd></div>
          </dl>
        </section>
        <div className="grid divide-y divide-stone-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-zinc-800">
          <ChiTietTieuThu tieuDe="Tiền điện" donVi="kWh" khoan={hoaDon.electricity} />
          <ChiTietTieuThu tieuDe="Tiền nước" donVi="m³" khoan={hoaDon.water} />
        </div>
        <section className="py-5">
          <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Các khoản thanh toán</h2>
          <dl className="space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3"><dt>Tiền thuê phòng</dt><dd>{formatVnd(hoaDon.rentAmount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Tiền điện</dt><dd>{formatVnd(hoaDon.electricity.amount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Tiền nước</dt><dd>{formatVnd(hoaDon.water.amount)}</dd></div>
            <div className="flex justify-between gap-3"><dt>Phí dịch vụ</dt><dd>{formatVnd(hoaDon.serviceFee)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-stone-200 pt-3 text-base font-semibold dark:border-zinc-800">
              <dt>Tổng tiền</dt><dd className="text-teal-800 dark:text-teal-300">{formatVnd(hoaDon.totalAmount)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <RecordPaymentModal
        isOpen={moGhiNhanThanhToan}
        onClose={() => datMoGhiNhanThanhToan(false)}
        invoice={{
          id: hoaDon._id,
          period: hoaDon.period,
          roomName: hoaDon.room?.name,
          tenantName: hoaDon.tenant?.fullName,
          totalAmount: hoaDon.totalAmount,
        }}
        onSuccess={() => {
          datThongBaoThanhToan('Đã ghi nhận thanh toán đủ cho hóa đơn này.');
          datLanTai((lan) => lan + 1);
        }}
      />
    </section>
  );
}
