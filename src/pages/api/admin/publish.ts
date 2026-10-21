import type {APIRoute} from 'astro';
import {env} from 'cloudflare:workers';
import {json} from '../../../../lib/server/leaderboard';
export const prerender=false;
export const POST:APIRoute=async({request})=>{
 try {
 const v=await request.json() as Record<string,string>;
 if(typeof v.slug!=='string'||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug)||v.slug.length>100||typeof v.title!=='string'||!v.title.trim()||v.title.length>300||typeof v.body!=='string'||!v.body.trim()||v.body.length>30000||!['news','methodology','postmortem'].includes(v.tag))return json({error:'Valid slug, title, tag and Markdown body required (max 30KB)'},400);
 const existing=await env.OWA_DB.prepare('SELECT post_id FROM post_publications WHERE slug=?').bind(v.slug).first<{post_id:string}>();
 const id=existing?.post_id??crypto.randomUUID();const now=new Date().toISOString();
 await env.OWA_DB.batch([
 env.OWA_DB.prepare("INSERT INTO posts(id,slug,data_json,created_at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET data_json=excluded.data_json").bind(id,v.slug,JSON.stringify({slug:v.slug,title:v.title,description:v.body.slice(0,400),published:now.slice(0,10),category:v.tag==='methodology'?'Methods':'Archive notes',author:'OpenWeightArchive',body:v.body}),now),
 env.OWA_DB.prepare('INSERT INTO post_publications VALUES(?,?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,tag=excluded.tag,body=excluded.body,updated_at=excluded.updated_at').bind(id,v.slug,v.title,v.tag,v.body,now,now)
 ]);return json({slug:v.slug,message:'Published'},200);
 }catch{return json({error:'Invalid request or storage unavailable'},400);}
};
