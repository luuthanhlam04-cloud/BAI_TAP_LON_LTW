import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-6xl font-bold text-blue-600 dark:text-blue-400">404</p>
      <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-100">
        Không tìm thấy trang
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Đường dẫn bạn yêu cầu không tồn tại hoặc đã bị di chuyển.
      </p>
      <Link to={ROUTES.HOME} className="mt-6">
        <Button>Về trang chủ</Button>
      </Link>
    </div>
  );
}
