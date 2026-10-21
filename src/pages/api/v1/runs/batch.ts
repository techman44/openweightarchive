import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { ingest } from '../../../../../lib/server/leaderboard';
export const prerender=false;
export const POST:APIRoute=({request})=>ingest(request,env.OWA_DB,true);
