/* The sound icon in the top right corner is the only thing that turns sound on or off. Hold it, right click it or press M for the mixer; a tap on any speaker in a room opens it too. */
import { actx, muted, openMixer, mixerEl } from '../../engine/audio.js';
const btn = document.getElementById('snd'), ride = document.getElementById('audioBtn');
const show = () => { const on = !!actx && !muted; btn.setAttribute('aria-pressed', String(on)); };
const mixer = () => { if (mixerEl.hidden) openMixer(); else mixerEl.hidden = true; };
let timer = 0, held = false;
btn.addEventListener('pointerdown', e => { held = false; clearTimeout(timer); if (e.button === 0) timer = setTimeout(() => { held = true; mixer(); }, 550); });
for (const n of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(n, () => clearTimeout(timer));
btn.addEventListener('contextmenu', e => { e.preventDefault(); if (e.button === 2 && e.pointerType !== 'touch' && !held) mixer(); });
btn.addEventListener('click', e => { e.stopPropagation(); if (held) { held = false; return; } ride.click(); show(); });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.getElementById('door')) mixer(); });
/* the ride starts its sound when you step into a room. Here it stays off until the icon says so */
function keepQuiet(step) { const was = actx; step(); if (!was && actx) ride.click(); show(); }
const soundReady = () => { btn.hidden = false; };
export { keepQuiet, soundReady };
