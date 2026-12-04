import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';

const OWNER_HIGHLIGHTS = [
  'Quản lý nhiều cơ sở, danh sách phòng trống và tình trạng thuê theo thời gian thực.',
  'Lập hợp đồng kèm chốt đơn giá điện, nước, dịch vụ và chỉ số bàn giao ban đầu.',
  'Ghi điện nước hàng tháng, xuất hóa đơn minh bạch và theo dõi công nợ quá hạn.',
];

const TENANT_HIGHLIGHTS = [
  'Tra cứu hợp đồng đang thuê, lịch sử thuê và toàn bộ đơn giá đã thỏa thuận.',
  'Xem chi tiết từng khoản tiền phòng, điện, nước và trạng thái thanh toán.',
  'Gửi yêu cầu sửa chữa kèm ảnh chụp và theo dõi tiến độ xử lý từ chủ nhà.',
];

export function HomePage() {
  return (
    <div className="space-y-12">
      {/* Editorial asymmetric hero — clean, calm, no loud gradients */}
      <section className="grid items-center gap-8 rounded-2xl border border-stone-200/90 bg-white p-7 sm:p-10 lg:grid-cols-12 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-5 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-400">
            Quản lý nhà trọ & phòng cho thuê
          </p>
          <h1 className="text-2xl font-semibold leading-snug tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-100">
            Vận hành nhà trọ gọn gàng, minh bạch từng hợp đồng và hóa đơn.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-[15px] dark:text-zinc-400">
            Một nơi duy nhất để chủ nhà theo dõi phòng trống, hợp đồng thuê, điện nước định kỳ
            và người thuê tra cứu hóa đơn hay gửi yêu cầu bảo trì bất cứ lúc nào.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={ROUTES.PUBLIC_ROOMS}>
              <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Xem phòng đang trống
              </Button>
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button variant="outline" size="lg">
                Đăng nhập tài khoản
              </Button>
            </Link>
          </div>
        </div>

        {/* Realistic operational snapshot card instead of stock illustration */}
        <div className="rounded-xl border border-stone-200/80 bg-[#f7f7f5] p-5 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-zinc-800">
            <div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Mẫu bảng kê hàng tháng
              </p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Phòng P101 · Cơ sở Cầu Giấy
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/70">
              Đang thuê
            </span>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-zinc-600 dark:text-zinc-400">Tiền thuê phòng</dt>
              <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                3.200.000 ₫
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-600 dark:text-zinc-400">Điện (65 kWh × 3.500 ₫)</dt>
              <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                227.500 ₫
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-600 dark:text-zinc-400">Nước (7 m³ × 25.000 ₫)</dt>
              <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                175.000 ₫
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-600 dark:text-zinc-400">Phí dịch vụ cố định</dt>
              <dd className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                150.000 ₫
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-stone-200/90 pt-3 dark:border-zinc-800">
              <dt className="font-semibold text-zinc-900 dark:text-zinc-100">
                Tổng thanh toán
              </dt>
              <dd className="text-base font-semibold text-teal-700 tabular-nums dark:text-teal-400">
                3.752.500 ₫
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Two balanced audience columns — restrained, readable */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-stone-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Dành cho Chủ nhà
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Kiểm soát toàn bộ phòng, hợp đồng và dòng tiền thực thu trên một màn hình.
          </p>
          <ul className="mt-5 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
            {OWNER_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Dành cho Người thuê
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Rõ ràng mọi chi phí hàng tháng, dễ tra cứu lại lịch sử bất kỳ lúc nào.
          </p>
          <ul className="mt-5 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
            {TENANT_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
