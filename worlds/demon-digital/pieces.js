/* Looks up a piece's words, link and media in the world file, by space and id. The floors only decide where it goes and what it does. */
import { piece } from '../../engine/rooms.js';
import { isVideo } from '../../engine/media.js';
import { WORLD } from './world.js';

/* a slot's value to an address: web addresses stay as they are, anything else is a file in this world's media folder */
function mediaURL(v){
  v=(v||'').trim(); if(!v) return null; if(/^(https?:|data:|blob:)/i.test(v)) return v;
  return new URL('media/'+v.replace(/\\/g,'/').split('/').map(encodeURIComponent).join('/'),import.meta.url).href;
}
const slot=(space,id)=>mediaURL((WORLD.media[space]||{})[id]);
/* pieces('gallery') gives a function: P('mural-01',{...behaviour}) makes the piece */
function pieces(space){
  const objs=WORLD.objects[space]||{}, hums=WORLD.sound.objects[space]||{};
  return (id,o={})=>{
    const w=objs[id]; if(!w) console.warn(`world.js has no object "${id}" in objects.${space}`);
    const {label='',title=id,meta='',text='',link='',button='Visit link'}=w||{}, src=slot(space,id);
    const d=piece(label,title,Object.assign({meta,body:text,link:link||null,linkLabel:button},o));
    if(o.sound){ const file=o.ctrl==='audio'?src:mediaURL(hums[id]); d.sound=file?{...o.sound,src:file}:{...o.sound}; }
    if(src&&o.ctrl!=='audio') d.media={src,video:isVideo(src),state:'loading'};
    return d;
  };
}
const spaceOn=fl=>Object.keys(WORLD.spaces).find(k=>WORLD.spaces[k].floor===fl);

export { pieces, slot, mediaURL, spaceOn };
