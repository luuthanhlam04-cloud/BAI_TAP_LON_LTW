import { forwardRef, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, hasError = false, className = '', ...rest },
  ref
) {
  return (
    <select
      ref={ref}
      className={`block h-10 w-full rounded-lg border px-3 text-sm transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-stone-100 dark:disabled:bg-zinc-800 ${
        hasError
          ? 'border-rose-500 bg-rose-50/40 text-zinc-900 focus:border-rose-500 focus:ring-rose-200 dark:bg-rose-950/20 dark:text-zinc-100'
          : 'border-stone-300 bg-white text-zinc-900 focus:border-teal-600 focus:ring-teal-600/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-teal-500 dark:focus:ring-teal-500/20'
      } ${className}`}
      {...rest}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
});
