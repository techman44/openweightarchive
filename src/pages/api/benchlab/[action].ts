import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { benchlabIntake } from '../../../../lib/server/benchlab';

export const prerender = false;

export const GET: APIRoute = ({ request, params }) =>
  benchlabIntake(request, params.action ?? '', env.OWA_DB);

export const POST = GET;
