import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getRun,json } from '../../../../../lib/server/leaderboard';
export const prerender=false;
export const GET:APIRoute=async({params})=>{try{const run=await getRun(env.OWA_DB,params.id!);return json(run??{error:'Not found'},run?200:404,!!run);}catch{return json({error:'Storage unavailable'},503);}};
