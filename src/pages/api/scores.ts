import type { APIRoute } from 'astro';
import { filteredStudies, csv, scoreRows } from '../../../lib/explorer';
export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const studies = filteredStudies(url.searchParams);
  if (url.searchParams.get('format') === 'csv') {
    const entries = studies.flatMap((study) => study.rows.map((test) => ({ study, test })));
    return new Response(csv(scoreRows(entries)), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="openweightarchive-scores.csv"',
      },
    });
  }
  return Response.json({ schema: 'owa.studies.v1', studies });
};
