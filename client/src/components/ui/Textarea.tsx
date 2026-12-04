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
      className={`block w-full rounded-lg border px-3 py-2 text-sm leading-relaxed transition-colors duration-150 placeholder:text-zinc-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-stone-100 dark:disabled:bg-zinc-800 ${
        hasError
          ? 'border-rose-500 bg-rose-50/40 text-zinc-900 focus:border-rose-500 focus:ring-rose-200 dark:bg-rose-950/20 dark:text-zinc-100'
          : 'border-stone-300 bg-white text-zinc-900 focus:border-teal-600 focus:ring-teal-600/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500/20'
      } ${className}`}
      {...rest}
    />
  );
});
