export type Page<T> = { items: T[]; total: number | null; hasMore: boolean };

export function parseTotal(header: string | null): number | null {
  return header !== null && /^\d+$/.test(header) ? Number(header) : null;
}

export function toPage<T>(fetched: T[], start: number, pageSize: number, totalHeader: string | null): Page<T> {
  const items = fetched.slice(0, pageSize);
  const total = parseTotal(totalHeader);
  const hasMore = total === null ? fetched.length > pageSize : start + items.length < total;
  return { items, total, hasMore };
}

export async function collectPages<T extends { hasMore: boolean }>(
  pageLimit: number,
  load: (page: number) => Promise<T>,
  batchSize: number,
): Promise<T[]> {
  const pages: T[] = [];
  for (let first = 1; first <= pageLimit; first += batchSize) {
    const numbers = Array.from({ length: Math.min(batchSize, pageLimit - first + 1) }, (_, index) => first + index);
    const batch = await Promise.all(numbers.map((page) => load(page)));
    const last = batch.findIndex((loaded) => !loaded.hasMore);
    pages.push(...(last === -1 ? batch : batch.slice(0, last + 1)));
    if (last !== -1) break;
  }
  return pages;
}
