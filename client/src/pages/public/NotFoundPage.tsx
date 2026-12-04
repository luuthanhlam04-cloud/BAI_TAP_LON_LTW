import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold tracking-widest text-teal-700 tabular-nums dark:text-teal-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        Không tìm thấy trang
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
        Đường dẫn bạn vừa mở không tồn tại hoặc đã thay đổi.
      </p>
      <Link to={ROUTES.HOME} className="mt-6">
        <Button>Về trang chủ</Button>
      </Link>
    </div>
  );
}
