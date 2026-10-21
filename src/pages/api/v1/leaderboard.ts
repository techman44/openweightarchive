import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { leaderboard,json } from '../../../../lib/server/leaderboard';
export const prerender=false;
export const GET:APIRoute=async({url})=>{try{return json(await leaderboard(env.OWA_DB,url.searchParams),200,true);}catch{return json({error:'Storage unavailable'},503);}};
