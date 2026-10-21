import type {APIRoute} from 'astro';
import {env} from 'cloudflare:workers';
import {json} from '../../../../lib/server/leaderboard';
export const prerender=false;
export const POST:APIRoute=async({request})=>{
 try {const v=await request.json() as {key_hash:string}; if(!/^[a-f0-9]{64}$/.test(v.key_hash))return json({error:'Invalid key hash'},400);
 const result=await env.OWA_DB.prepare('UPDATE ingest_keys SET revoked_at=? WHERE key_hash=? AND revoked_at IS NULL').bind(new Date().toISOString(),v.key_hash).run();return json({message:result.meta.changes?'Key revoked':'Key not active'});
 }catch{return json({error:'Invalid request'},400);}
};
