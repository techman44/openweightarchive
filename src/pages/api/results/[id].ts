import type { APIRoute } from 'astro';
import { publicResult } from '../../../../lib/server/library';
export const prerender = false;
export const GET: APIRoute = async ({ params, url }) => {
  const { item, offline } = await publicResult(params.id || '');
  if (offline) return Response.json({ error: 'The archive is unavailable.' }, { status: 503 });
  if (!item) return Response.json({ error: 'No public result found.' }, { status: 404 });
  return Response.json(item.record, {
    headers: url.searchParams.has('download')
      ? { 'Content-Disposition': 'attachment; filename="owa-' + item.id + '.json"' }
      : {},
  });
};
