import { Building2, FileSignature, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { ROUTES } from '../../constants/routes';

export function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-600 to-indigo-700 p-8 text-white shadow-sm sm:p-12 dark:border-slate-800">
        <div className="max-w-2xl space-y-4">
          <p className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide">
            Boarding House Management System · V1.1.1
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Hệ thống Quản lý Nhà trọ tập trung cho Chủ nhà & Người thuê
          </h1>
          <p className="text-sm text-blue-100 sm:text-base">
            Số hóa toàn bộ quy trình quản lý nhà, phòng, vòng đời hợp đồng, chỉ số điện nước,
            hóa đơn định kỳ, thanh toán và yêu cầu bảo trì trên một nền tảng duy nhất.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to={ROUTES.PUBLIC_ROOMS}>
              <Button variant="secondary" size="lg">
                Tìm phòng trống
              </Button>
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button
                variant="outline"
                size="lg"
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                Đăng nhập hệ thống
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardBody className="space-y-2.5">
            <div className="inline-flex rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <FileSignature className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Hợp đồng & Snapshot giá an toàn
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tạo hợp đồng đồng bộ tạo chỉ số gốc (BASELINE) và cập nhật trạng thái phòng trong
              cùng một MongoDB transaction.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2.5">
            <div className="inline-flex rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Điện nước & Hóa đơn minh bạch
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Chỉ số theo từng hợp đồng, chống nhập lùi kỳ, Backend tự động tính tiền theo
              snapshot hợp đồng.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-2.5">
            <div className="inline-flex rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Phân quyền chặt chẽ theo tài nguyên
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Kiểm soát xác thực JWT, phân quyền Guest / Owner / Tenant và kiểm tra chủ sở hữu
              tài nguyên trực tiếp ở Backend.
            </p>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
