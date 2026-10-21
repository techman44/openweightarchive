import type {D1Database} from '@cloudflare/workers-types';
export type Post={post_id:string;slug:string;title:string;tag:string;body:string;published_at:string;updated_at:string};
export async function posts(db:D1Database) {return (await db.prepare('SELECT * FROM post_publications ORDER BY published_at DESC').all<Post>()).results;}
// Deliberately small Markdown subset: no raw HTML, links, scripts or embedded content.
export function markdown(body:string) {
 const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 return body.split(/\n\s*\n/).map(block=>{const text=escape(block.trim()); if(text.startsWith('## '))return `<h2>${text.slice(3)}</h2>`;if(text.startsWith('# '))return `<h2>${text.slice(2)}</h2>`;if(text.startsWith('- '))return `<ul>${text.split('\n').map(l=>`<li>${l.replace(/^- /,'')}</li>`).join('')}</ul>`;return `<p>${text.replace(/\n/g,'<br>')}</p>`;}).join('');
}
