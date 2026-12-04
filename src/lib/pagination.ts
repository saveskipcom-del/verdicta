export interface PaginationSlice<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

/**
 * Shared pure pagination slicer safe for both Server Components and Client Components.
 */
export function paginateItems<T>(
  allItems: T[],
  requestedPage: number,
  pageSize: number
): PaginationSlice<T> {
  const safeSize = Math.max(1, pageSize);
  const totalItems = allItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(totalPages, Math.max(1, Math.floor(requestedPage) || 1));
  const start = (page - 1) * safeSize;
  const end = Math.min(totalItems, start + safeSize);

  return {
    items: allItems.slice(start, end),
    page,
    pageSize: safeSize,
    totalItems,
    totalPages,
    startIndex: totalItems === 0 ? 0 : start + 1,
    endIndex: end,
  };
}
