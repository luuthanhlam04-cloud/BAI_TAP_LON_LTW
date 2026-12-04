import { Loader2 } from 'lucide-react';

export interface LoadingProps {
  label?: string;
  fullPage?: boolean;
}

export function Loading({ label = 'Đang tải dữ liệu...', fullPage = false }: LoadingProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400 ${
        fullPage ? 'min-h-[60vh]' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
