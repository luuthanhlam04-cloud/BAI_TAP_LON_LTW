import { useCallback, useState } from 'react';

export interface UsePaginationOptions {
  initialPage?: number;
  initialLimit?: number;
}

/**
 * Custom hook quản lý phân trang (Handbook §20).
 */
export function usePagination(options: UsePaginationOptions = {}) {
  const { initialPage = 1, initialLimit = 10 } = options;
  const [page, setPage] = useState<number>(initialPage);
  const [limit, setLimitState] = useState<number>(initialLimit);

  const goToPage = useCallback((nextPage: number) => {
    setPage(Math.max(1, nextPage));
  }, []);

  const setLimit = useCallback((nextLimit: number) => {
    setLimitState(Math.min(100, Math.max(1, nextLimit)));
    setPage(1);
  }, []);

  const resetPage = useCallback(() => {
    setPage(1);
  }, []);

  return {
    page,
    limit,
    goToPage,
    setLimit,
    resetPage,
  };
}
