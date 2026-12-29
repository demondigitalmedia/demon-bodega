/* Boots the next version behind the front door (next/index.html): styles and fonts first (signs are painted with them), then the new world, then the ride's own engine.
   The ride runs behind the door, so its first pictures are ready before anyone boards. Boarding is the tap that lets the browser play sound. */
const inert = on => { for (const e of document.body.children) if (e.id !== 'door') e.inert = on; }, wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(requestAnimationFrame);
inert(true); door.step(.03);
try {
  await Promise.all([...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.media === 'all' ? 0 : l.href.includes('fonts.googleapis') ? Promise.race([sheet(l), door.all.then(() => wait(1500))]) : sheet(l)));
  await Promise.race([document.fonts.load('800 100px "Big Shoulders Display"').catch(() => {}), door.all.then(() => wait(1500))]);   /* never held up by a slow font for longer than the building itself */
  await import('./world/build.js'); door.step(.08);
  const { start } = await import('../engine/loop.js'), { guard } = await import('./world/back.js'); start(); await frame(); await frame(); await frame();
  door.ready(sound => { inert(false); guard(); if (sound) document.getElementById('audioBtn').click(); }); document.body.dataset.ready = '1';
} catch (e) { console.error(e); door.fail('[' + String(e && e.message || e).slice(0, 220) + (e && e.stack ? ' @ ' + String(e.stack).split('\n').slice(0, 2).join(' | ').replace(/https?:\/\/[^/]+\//g, '').slice(0, 260) : '') + ']'); }
function sheet(l) { return new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); }); }
