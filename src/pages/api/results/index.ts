import type { APIRoute } from 'astro';
import { archive, pageOffset } from '../../../../lib/server/library';
export const prerender = false;
export const GET: APIRoute = async ({ url }) => {
  const offset = pageOffset(url.searchParams.get('page'));
  const { items, offline } = await archive(offset);
  if (offline) return Response.json({ error: 'The archive is unavailable.' }, { status: 503 });
  return Response.json({
    schema: 'owa.results.v1',
    page: offset / 100 + 1,
    items,
    next: items.length === 100 ? '/api/results?page=' + (offset / 100 + 2) : null,
  });
};
