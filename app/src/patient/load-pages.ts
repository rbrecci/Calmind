import type { Page, PageQuery } from '../api/patient/types.ts';

export async function loadPatientPages<T>(load: (query: PageQuery) => Promise<Page<T>>): Promise<T[]> {
  const items: T[] = [];
  for (let current = 1; ; current++) {
    const result = await load({ page: current, per_page: 50 });
    items.push(...result.data);
    if (!result.data.length || items.length >= result.meta.total) return items;
  }
}

// Para a lista que também pagina no servidor: só o necessário para mostrar `limit` itens.
export async function loadFirstItems<T>(
  load: (query: { page: number; per_page: number }) => Promise<Page<T>>,
  limit: number,
): Promise<{ items: T[]; total: number }> {
  const items: T[] = [];
  const perPage = Math.min(limit, 50);
  for (let current = 1; ; current++) {
    const result = await load({ page: current, per_page: perPage });
    items.push(...result.data);
    const total = result.meta.total;
    if (!result.data.length || items.length >= Math.min(limit, total)) return { items: items.slice(0, limit), total };
  }
}
