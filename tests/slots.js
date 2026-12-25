/* Which media slots are filled, which are empty, and what is wrong with the filled ones. Run: npm run slots  (add  empty  to list every empty slot) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { WORLD } from '../worlds/demon-digital/world.js';
const media=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../worlds/demon-digital/media');
const KIND={ image:['jpg','jpeg','png','webp','gif','svg','avif'], video:['mp4','m4v','webm','mov','ogv'], audio:['mp3','m4a','aac','ogg','opus','wav','flac'] };
const kindOf=v=>{ const x=(v.split(/[?#]/)[0].match(/\.(\w+)$/)||[])[1]; return x?Object.keys(KIND).find(k=>KIND[k].includes(x.toLowerCase()))||'unknown':'none'; };
/* find a file with its exact capitals: GitHub cares, Windows does not */
function exact(rel){ let dir=media; for(const part of rel.replace(/\\/g,'/').split('/').filter(Boolean)){ let names=[]; try{ names=fs.readdirSync(dir); }catch(e){} if(!names.includes(part)){ const near=names.find(n=>n.toLowerCase()===part.toLowerCase()); return near?{near}:null; } dir=path.join(dir,part); } return {file:dir}; }

const slots=[], problems=[];
const add=(group,id,value,wants)=>slots.push({group,name:group+' / '+id,value,wants});
for(const [sp,list] of Object.entries(WORLD.media)) for(const [id,v] of Object.entries(list)){ const o=(WORLD.objects[sp]||{})[id];
  if(!o) problems.push(`${sp} / ${id}: no object has this id, so nothing will show it`);
  const t=o?o.type:''; add(sp,id,v,/play/.test(t)?['audio']:/watch/.test(t)?['video','image']:['image']); }
for(const [sp,b] of Object.entries(WORLD.sound.beds)) add('room music',sp,b.file,['audio']);
for(const [sp,list] of Object.entries(WORLD.sound.objects)) for(const [id,v] of Object.entries(list)) add('hums',sp+' '+id,v,['audio']);
for(const g of ['outside','putting']) for(const [id,v] of Object.entries(WORLD.sound[g])) add(g,id,v,['audio']);

for(const s of slots){ if(typeof s.value!=='string'){ problems.push(`${s.name}: needs a path in quotes, or ''`); s.value=''; } s.value=s.value.trim(); if(!s.value) continue;
  const k=kindOf(s.value), web=/^https?:/i.test(s.value);
  if(k==='none'?!web:!s.wants.includes(k)) problems.push(`${s.name}: "${s.value}" should be ${s.wants.join(' or ')} (${s.wants.flatMap(w=>KIND[w]).slice(0,6).join(', ')})`);
  if(/\.mov$/i.test(s.value)) problems.push(`${s.name}: .mov does not play in Firefox. Save it as mp4 (H.264)`);
  if(web){ if(/^http:/i.test(s.value)) problems.push(`${s.name}: use https, browsers block http files on a secure site`); continue; }
  const f=exact(s.value); if(!f) problems.push(`${s.name}: file not found: media/${s.value}`); else if(f.near) problems.push(`${s.name}: capitals do not match. The file is called "${f.near}"`);
  else { const st=fs.statSync(f.file); if(!st.isFile()) problems.push(`${s.name}: "${s.value}" is a folder`); else if(st.size>100e6) problems.push(`${s.name}: ${Math.round(st.size/1e6)} MB. GitHub refuses files over 100 MB`); }
}
const full=slots.filter(s=>s.value), showEmpty=process.argv.includes('empty');
for(const g of [...new Set(slots.map(s=>s.group))]){ const l=slots.filter(s=>s.group===g); console.log(`${g.padEnd(12)} ${l.filter(s=>s.value).length} of ${l.length} filled`);
  l.forEach(s=>{ if(s.value) console.log(`   ${s.name.split(' / ')[1]}: ${s.value}`); else if(showEmpty) console.log(`   ${s.name.split(' / ')[1]}: empty (${s.wants.join(' or ')})`); }); }
const links=Object.values(WORLD.objects).flatMap(o=>Object.values(o)).filter(o=>o.link), stand=links.filter(o=>o.link===WORLD.world.standInLink).length;
console.log(`\n${full.length} of ${slots.length} slots filled. ${stand} of ${links.length} links still use the stand-in address.${showEmpty?'':' To list the empty ones: npm run slots -- empty'}`);
if(problems.length){ console.log('\nTO FIX\n'+problems.map(p=>' - '+p).join('\n')); process.exitCode=1; } else console.log('No problems found.');
