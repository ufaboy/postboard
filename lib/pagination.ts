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
