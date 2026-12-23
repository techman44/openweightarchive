import { env } from 'cloudflare:workers';
import { getPublished, listPublished, type PublishedRecord } from './benchlab.ts';

export async function archive(start = 0) {
  try {
    if (!env.OWA_DB) return { items: [], offline: true };
    const items = await listPublished(env.OWA_DB, start);
    return { items, offline: false };
  } catch {
    return { items: [], offline: true };
  }
}
export async function publicResult(id: string) {
  try {
    if (env.OWA_DB) return { item: await getPublished(env.OWA_DB, id), offline: false };
  } catch {
    /* A storage problem is different from an unpublished record. */
  }
  return { item: null, offline: true };
}
export async function selectedRuns(ids: string[]) {
  if (!env.OWA_DB || ids.length > 4) return [];
  const rows = await Promise.all([...new Set(ids)].map(async (id) => (await publicResult(id)).item));
  return rows.filter((entry): entry is PublishedRecord => entry !== null);
}
export function pageOffset(query: string | null) {
  return query && /^[1-9]\d{0,4}$/.test(query) ? (Number(query) - 1) * 100 : 0;
}
