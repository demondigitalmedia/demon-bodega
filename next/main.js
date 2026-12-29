/* Boots the next version behind the front door (next/index.html): styles and fonts first (signs are painted with them), then the new world, then the ride's own engine.
   The ride runs behind the door, so its first pictures are ready when the door opens. */
const inert = on => { for (const e of document.body.children) if (e.id !== 'door') e.inert = on; }, wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(requestAnimationFrame);
inert(true); door.step(.03);
try {
  await Promise.all([...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.media === 'all' ? 0 : l.href.includes('fonts.googleapis') ? Promise.race([sheet(l), door.all.then(() => wait(1500))]) : sheet(l)));
  await Promise.race([document.fonts.load('800 100px "Big Shoulders Display"').catch(() => {}), door.all.then(() => wait(1500))]);   /* never held up by a slow font for longer than the building itself */
  await import('./world/steady.js'); await import('./world/build.js'); door.step(.05);
  const { start } = await import('../engine/loop.js'), { guard } = await import('./world/back.js'), { soundReady } = await import('./world/sound.js'), { reduce } = await import('../engine/core.js'), { rehearse } = await import('./world/rehearse.js'); start(); await frame(); await frame(); await rehearse(k => door.step(.05 + .06 * k)); await frame(); await frame();
  soundReady(); document.getElementById('snd').inert = false; door.ready(byHand => { inert(false); guard(); if (!byHand && !reduce) sendOff(); }); document.body.dataset.ready = '1';
} catch (e) { console.error(e); door.fail('[' + String(e && e.message || e).slice(0, 220) + (e && e.stack ? ' @ ' + String(e.stack).split('\n').slice(0, 2).join(' | ').replace(/https?:\/\/[^/]+\//g, '').slice(0, 260) : '') + ']'); }
function sheet(l) { return new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); }); }
/* the door opened by itself: a gentle push down the track to show which way to go. Any touch, wheel or key takes over at once */
function sendOff() {
  const off = new AbortController(), t0 = performance.now(), from = scrollY, far = 280, ms = 4200; for (const n of ['wheel', 'pointerdown', 'touchstart', 'keydown']) addEventListener(n, () => off.abort(), { signal: off.signal, passive: true });
  requestAnimationFrame(function roll(now) { if (off.signal.aborted) return; const k = Math.min(1, Math.max(0, (now - t0) / ms)); scrollTo(0, from + far * k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(roll); else off.abort(); });
}
