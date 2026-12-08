import { Loader2 } from 'lucide-react';

export interface LoadingProps {
  label?: string;
  fullPage?: boolean;
}

export function Loading({ label = 'Đang tải dữ liệu...', fullPage = false }: LoadingProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 text-zinc-500 dark:text-zinc-400 ${
        fullPage ? 'min-h-[60vh]' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
