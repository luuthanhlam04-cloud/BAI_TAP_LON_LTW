import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { hasError = false, className = '', rows = 3, ...rest },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`block w-full rounded-lg border px-3 py-2 text-sm transition-colors placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 dark:disabled:bg-slate-800 ${
        hasError
          ? 'border-red-500 bg-red-50/40 text-slate-900 focus:border-red-500 focus:ring-red-200 dark:bg-red-950/20 dark:text-slate-100'
          : 'border-slate-300 bg-white text-slate-900 focus:border-blue-500 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900'
      } ${className}`}
      {...rest}
    />
  );
});
