/* Always a way back. The browser's Back button, the button on screen, Esc and a swipe all go up one level: card, piece, room, window, ride.
   At the top of the ride the browser's Back asks first, so it never throws you out of the building by surprise. */
import { cur, dir, leaveFloor } from '../../engine/visit.js';
import { zoom, release } from './windows.js';
const $ = id => document.getElementById(id), btn = $('backBtn'), ask = $('leave'), open = id => !$(id).hidden; let going = false, from = null;
/* up one level. false when there is nothing left to back out of */
function up() {
  if (!ask.hidden) { stay(); return true; } if (open('confirm')) { $('cStay').click(); return true; } if (open('modal')) { $('mClose').click(); return true; } if (open('mixer')) { $('mxClose').click(); return true; }
  if (cur && dir >= 0) { leaveFloor(); return true; } return release();   /* Back again while still stepping out: that is one more level */
}
function stay() { ask.hidden = true; if (from && from.focus) from.focus(); }
const guard = () => { if (!history.state || !history.state.inside) history.pushState({ inside: 1 }, ''); };
history.scrollRestoration = 'manual';   /* Back must leave you on the floor where you are, not jump to an old scroll position */
if (!history.state || !history.state.inside) { history.replaceState({ door: 1 }, ''); guard(); }   /* after a reload both entries are already there */
addEventListener('popstate', () => { if (going) return; if (document.documentElement.classList.contains('hold')) { history.back(); return; }   /* still at the front door: Back just leaves */
  guard(); if (!up()) { from = document.activeElement; ask.hidden = false; $('lStay').focus(); } });
$('lStay').addEventListener('click', stay); ask.addEventListener('click', e => { if (e.target === ask) stay(); });
$('lGo').addEventListener('click', () => { going = true; history.go(-2); setTimeout(() => { going = false; $('lNote').hidden = false; }, 900); });   /* still here: this tab has nowhere to go back to */
addEventListener('keydown', e => { if (e.key === 'Escape' && !ask.hidden) stay(); });
btn.addEventListener('click', e => { e.stopPropagation(); up(); });
function backTick() { const on = !!cur || zoom.lock; if (btn.hidden === on) btn.hidden = !on; }
export { backTick, up, guard };
