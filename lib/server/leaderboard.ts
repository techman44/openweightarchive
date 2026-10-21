import type { D1Database } from '@cloudflare/workers-types';
export const suites = ['composite', 'classics', 'math', 'code', 'speed', 'long-context', 'hle'];
export const verifications = ['measured','verified','community','estimated'];
type Model = {slug:string; name:string; org?:string; family?:string; license?:string; released_on?:string; params_total?:number; params_active?:number; quant_class?:string; ctx_native?:number; modality?:string; source_url?:string};
type Metric = {task:string; metric:string; score:number; n:number; stderr?:number; higher_is_better?:number; extra?:Record<string,unknown>};
export type RunInput = {model:Model; engine:string; hardware:string; suite:string; recorded_at:string; config:Record<string,unknown>; verification:string; evidence_url?:string; metrics:Metric[]};
export class InputError extends Error {}
function check(ok:unknown, message:string):asserts ok { if (!ok) throw new InputError(message); }
const text = (v:unknown, max=300):v is string => typeof v==='string' && v.trim().length>0 && v.length<=max;
const number = (v:unknown):v is number => typeof v==='number' && Number.isFinite(v);
export function safeUrl(v:unknown) { return typeof v==='string' && (/^https?:\/\//i.test(v) || /^\/(?!\/)/.test(v)); }
export function validateRun(value:unknown):RunInput {
 check(value && typeof value==='object' && !Array.isArray(value),'Run must be an object');
 const r=value as RunInput; const m=r.model;
 check(m && text(m.slug,100) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.slug) && text(m.name),'Model requires a slug and name');
 for(const k of ['org','family','license','quant_class','modality','released_on'] as const) check(m[k]===undefined || text(m[k]),`Invalid model.${k}`);
 for(const k of ['params_total','params_active','ctx_native'] as const) check(m[k]===undefined || number(m[k]) && m[k]!>0,`Invalid model.${k}`);
 check(m.ctx_native===undefined || Number.isSafeInteger(m.ctx_native),'ctx_native must be an integer');
 check(m.source_url===undefined || safeUrl(m.source_url),'Invalid source URL');
 check(text(r.engine) && text(r.hardware) && suites.slice(1).includes(r.suite),'Engine, hardware and valid suite required');
 check(text(r.recorded_at) && /^\d{4}-\d\d-\d\dT/.test(r.recorded_at) && Number.isFinite(Date.parse(r.recorded_at)),'recorded_at must be ISO datetime');
 r.recorded_at=new Date(r.recorded_at).toISOString();
 check(r.config && typeof r.config==='object' && !Array.isArray(r.config) && JSON.stringify(r.config).length<16000,'config must be an object under 16KB');
 check(verifications.includes(r.verification),'Invalid verification');
 check(r.evidence_url===undefined || text(r.evidence_url,2000) && safeUrl(r.evidence_url),'Invalid evidence URL');
 check(Array.isArray(r.metrics) && r.metrics.length>0 && r.metrics.length<=30,'Supply 1–30 completed metrics');
 const seen=new Set<string>();
 for(const v of r.metrics) {
  check(v && text(v.task,100) && text(v.metric,100),'Metric task/name required');
  check(number(v.score),'score must be finite');
  const unit=v.extra?.unit ?? (r.suite==='speed'?'tok/s':'%');
  check(['%','tok/s','s'].includes(String(unit)),'Unit must be %, tok/s, or s');
  if (v.metric==='tok/s') check(unit==='tok/s','tok/s metrics require tok/s units');
  if (Object.values(baskets).flat().includes(`${v.task}/${v.metric}`)) {
   check(unit===(v.metric==='tok/s'?'tok/s':'%'),'Ranked task has incorrect units');
   check(v.higher_is_better===undefined || v.higher_is_better===1,'Ranked tasks must be higher-is-better');
  }
  check(unit==='%' ? v.score>=0 && v.score<=100 : v.score>0,'Score outside unit range');
  check(Number.isSafeInteger(v.n) && v.n>0,'n must be a positive integer');
  check(v.stderr===undefined || number(v.stderr) && v.stderr>=0,'stderr must be nonnegative');
  check(v.higher_is_better===undefined || [0,1].includes(v.higher_is_better),'Invalid direction');
  check(v.extra===undefined || typeof v.extra==='object' && v.extra!==null && !Array.isArray(v.extra),'extra must be an object');
  const key=`${v.task}/${v.metric}`; check(!seen.has(key),'Duplicate metric'); seen.add(key);
  v.extra={...v.extra,unit};
 }
 return r;
}
export async function hashKey(key:string) {return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
export const json=(value:unknown,status=200,cache=false)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache?'public, max-age=30':'no-store','Access-Control-Allow-Origin':'*'}});
export async function ingest(request:Request, db:D1Database, batch=false) {
 try {
  const bearer=request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if(!bearer) return json({error:'Bearer key required'},401);
  const hash=await hashKey(bearer);
  const key=await db.prepare('SELECT label,can_verify FROM ingest_keys WHERE key_hash=? AND revoked_at IS NULL').bind(hash).first<{label:string;can_verify:number}>();
  if(!key) return json({error:'Invalid or revoked key'},401);
  check(request.headers.get('Content-Type')?.split(';')[0].trim()==='application/json','Content-Type must be application/json');
  const reader=request.body?.getReader(); check(reader,'JSON body required');
  const chunks:Uint8Array[]=[]; let size=0;
  try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256000){await reader.cancel();throw new InputError('Request exceeds 256KB');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  const raw=new TextDecoder().decode(bytes);
  let payload; try {payload=JSON.parse(raw);} catch {throw new InputError('Invalid JSON');}
  const values=batch?payload?.runs:[payload]; check(Array.isArray(values) && values.length>0 && values.length<=10,'Supply 1–10 runs');
  const runs=values.map(validateRun);
  if(!key.can_verify && runs.some(r=>r.verification!=='community')) return json({error:'This key may upload community runs only'},403);
  const ids=runs.map(()=>crypto.randomUUID());
  const statements=[db.prepare('DELETE FROM ingest_limits WHERE key_hash=? AND at<?').bind(hash,Date.now()-3600000),db.prepare('INSERT INTO ingest_limits VALUES(?,?,?)').bind(crypto.randomUUID(),hash,Date.now()),db.prepare('UPDATE ingest_keys SET last_used_at=? WHERE key_hash=?').bind(new Date().toISOString(),hash)];
  runs.forEach((r,i)=>{
   const m=r.model;
   statements.push(db.prepare(`INSERT INTO leaderboard_models(slug,name,org,family,license,params_total,params_active,quant_class,ctx_native,modality,released_on,source_url) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING`).bind(m.slug,m.name,m.org??null,m.family??null,m.license??null,m.params_total??null,m.params_active??null,m.quant_class??null,m.ctx_native??null,m.modality??null,m.released_on??null,m.source_url??null));
   // Existing canonical metadata is only editable by operator keys.
   if(key.can_verify) statements.push(db.prepare('UPDATE leaderboard_models SET name=?,org=COALESCE(?,org),family=COALESCE(?,family),license=COALESCE(?,license),params_total=COALESCE(?,params_total),params_active=COALESCE(?,params_active),quant_class=COALESCE(?,quant_class),ctx_native=COALESCE(?,ctx_native),modality=COALESCE(?,modality),released_on=COALESCE(?,released_on),source_url=COALESCE(?,source_url) WHERE slug=?').bind(m.name,m.org??null,m.family??null,m.license??null,m.params_total??null,m.params_active??null,m.quant_class??null,m.ctx_native??null,m.modality??null,m.released_on??null,m.source_url??null,m.slug));
   statements.push(db.prepare('INSERT INTO leaderboard_runs(id,model_slug,engine,hardware,suite,config_json,recorded_at,verification,submitted_by,evidence_url) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(ids[i],m.slug,r.engine,r.hardware,r.suite,JSON.stringify(r.config),r.recorded_at,r.verification,key.label,r.evidence_url??null));
   for(const v of r.metrics) statements.push(db.prepare('INSERT INTO metrics(run_id,task,metric,score,n,stderr,higher_is_better,extra_json) VALUES(?,?,?,?,?,?,?,?)').bind(ids[i],v.task,v.metric,v.score,v.n,v.stderr??null,v.higher_is_better??1,JSON.stringify(v.extra??{})));
  });
  await db.batch(statements);
  return json(batch?{run_ids:ids}:{run_id:ids[0]},201);
 } catch(e) {
  if(String(e).includes('OWA_INGEST_RATE_LIMIT')) return json({error:'120 requests per hour per key'},429);
  if(e instanceof InputError) return json({error:e.message},400);
  console.error(e); return json({error:'Storage unavailable'},503);
 }
}
export type Observation={model_slug:string;name:string;engine:string;hardware:string;suite:string;verification:string;recorded_at:string;run_id:string;task:string;metric:string;score:number;n:number;stderr:number|null;extra_json:string;evidence_url:string|null;config_json:string};
export type Ranked={rank:number|null;slug:string;name:string;engine:string;hardware:string;score:number|null;n:number;verification:string;coverage:string;metrics:Observation[]};
const baskets:Record<string,string[]>={composite:['gsm8k/flexible','math500/math_verify','ifeval/prompt-strict'],classics:['gsm8k/flexible','ifeval/prompt-strict'],math:['math500/math_verify'],code:['humaneval/pass@1','mbpp/pass@1'],speed:['code/tok/s','prose/tok/s','structured/tok/s'],'long-context':['needle/pass'],hle:['hle/accuracy']};
export function rankObservations(observations:Observation[],suite:string):Ranked[] {
 const required=baskets[suite]??baskets.composite;
 const groups=new Map<string,Observation[]>();
 for(const o of observations) {const k=JSON.stringify([o.model_slug,o.engine,o.hardware,o.verification]);groups.set(k,[...(groups.get(k)??[]),o]);}
 const rows:Ranked[]=[];
 for(const group of groups.values()) {
  const latest=new Map<string,Observation>();
  for(const o of group.sort((a,b)=>b.recorded_at.localeCompare(a.recorded_at)||b.run_id.localeCompare(a.run_id))) {const k=`${o.task}/${o.metric}`; if(required.includes(k)&&!latest.has(k))latest.set(k,o);}
  const metrics=[...latest.values()]; if(!metrics.length) continue;
  const o=group[0]; const complete=metrics.length===required.length;
  rows.push({rank:null,slug:o.model_slug,name:o.name,engine:o.engine,hardware:o.hardware,score:complete?metrics.reduce((sum,m)=>sum+m.score,0)/required.length:null,n:metrics.reduce((sum,m)=>sum+m.n,0),verification:o.verification,coverage:`${metrics.length}/${required.length}`,metrics});
 }
 rows.sort((a,b)=>(b.score??-1)-(a.score??-1)||a.name.localeCompare(b.name));
 rows.forEach((r,i)=>{r.rank=r.score===null?null:i+1;}); return rows;
}
export async function leaderboard(db:D1Database, params:URLSearchParams) {
 const suite=suites.includes(params.get('suite')??'')?params.get('suite')!:'composite';
 const hardware=params.get('hardware')??''; const verification=params.get('verification')??'';
 const result=await db.prepare(`SELECT m.slug AS model_slug,m.name,r.engine,r.hardware,r.suite,r.verification,r.recorded_at,r.id AS run_id,r.evidence_url,r.config_json,t.task,t.metric,t.score,t.n,t.stderr,t.extra_json FROM leaderboard_models m JOIN leaderboard_runs r ON r.model_slug=m.slug JOIN metrics t ON t.run_id=r.id WHERE (?='' OR r.hardware=?) AND (?='' OR r.verification=?)`).bind(hardware,hardware,verification,verification).all<Observation>();
 let rows=rankObservations(result.results,suite);
 const q=params.get('q')?.toLowerCase(); if(q)rows=rows.filter(r=>r.name.toLowerCase().includes(q)||r.engine.toLowerCase().includes(q));
 if(params.get('sort')==='name')rows.sort((a,b)=>a.name.localeCompare(b.name));
 if(params.get('sort')==='score-asc')rows.sort((a,b)=>(a.score??Infinity)-(b.score??Infinity));
 const queue=await db.prepare('SELECT slug,name FROM leaderboard_models m WHERE NOT EXISTS(SELECT 1 FROM leaderboard_runs r WHERE r.model_slug=m.slug) ORDER BY name').all<{slug:string;name:string}>();
 const hardwareOptions=await db.prepare('SELECT DISTINCT hardware FROM leaderboard_runs ORDER BY hardware').all<{hardware:string}>();
 return {suite,unit:suite==='speed'?'tok/s':'%',methodology:'Fixed basket, equal task weights; latest result per task and engine/hardware/verification. Missing tasks produce no aggregate. Different configs may occur: inspect provenance. Verified means operator-verified, not independent replication.',required_tasks:baskets[suite],rows,queue:queue.results,hardware:hardwareOptions.results.map(h=>h.hardware)};
}
export async function getRun(db:D1Database,id:string) {
 const run=await db.prepare('SELECT * FROM leaderboard_runs WHERE id=?').bind(id).first<{id:string;model_slug:string;engine:string;hardware:string;suite:string;config_json:string;recorded_at:string;verification:string;submitted_by:string;evidence_url:string|null}>(); if(!run)return null;
 const metrics=await db.prepare('SELECT task,metric,score,n,stderr,higher_is_better,extra_json FROM metrics WHERE run_id=?').bind(id).all<Metric & {extra_json:string}>();
 return {...run,config:JSON.parse(String(run.config_json)),metrics:metrics.results.map(m=>({...m,extra:JSON.parse(String(m.extra_json))}))};
}
export async function getModel(db:D1Database,slug:string) {
 const model=await db.prepare('SELECT * FROM leaderboard_models WHERE slug=?').bind(slug).first<Model>(); if(!model)return null;
 const ids=await db.prepare('SELECT id FROM leaderboard_runs WHERE model_slug=? ORDER BY recorded_at DESC').bind(slug).all<{id:string}>();
 return {...model,runs:await Promise.all(ids.results.map(r=>getRun(db,r.id)))};
}
