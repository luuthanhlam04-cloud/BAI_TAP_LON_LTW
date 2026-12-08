import { useEffect, useState } from 'react';

/**
 * Custom hook trì hoãn cập nhật giá trị khi người dùng nhập từ khóa tìm kiếm/lọc (Handbook §20).
 */
export function useDebounce<T>(value: T, delayMs = 350): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
