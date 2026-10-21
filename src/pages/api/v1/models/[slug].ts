import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getModel,json } from '../../../../../lib/server/leaderboard';
export const prerender=false;
export const GET:APIRoute=async({params})=>{try{const model=await getModel(env.OWA_DB,params.slug!);return json(model??{error:'Not found'},model?200:404,!!model);}catch{return json({error:'Storage unavailable'},503);}};
