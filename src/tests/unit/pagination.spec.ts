import { describe, expect, it } from 'vitest';

import { buildPaginationMeta, parsePagination } from '@/common/utils/pagination';

describe('pagination utilities', () => {
  it('parses pagination query safely', () => {
    const result = parsePagination({
      page: '2',
      limit: '24',
      sortBy: 'price',
      sortOrder: 'asc',
      search: 'oak',
    });

    expect(result.page).toBe(2);
    expect(result.limit).toBe(24);
    expect(result.sortBy).toBe('price');
    expect(result.sortOrder).toBe('asc');
    expect(result.search).toBe('oak');
  });

  it('builds pagination metadata', () => {
    const meta = buildPaginationMeta(42, 2, 10);

    expect(meta.totalPages).toBe(5);
    expect(meta.hasNextPage).toBe(true);
    expect(meta.hasPreviousPage).toBe(true);
  });
});
