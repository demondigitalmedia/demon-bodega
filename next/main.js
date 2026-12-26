/* Boots the next version: fonts first (signs are painted with them), then the new world, then the ride's own engine. */
const fail = m => { const c = document.getElementById('curtain'); c.textContent = m; c.style.cssText += ';display:grid;place-items:center;padding:24px;text-align:center;color:#f3e9da;font:12px/1.6 ui-monospace,monospace;opacity:1'; };
try { await Promise.race([document.fonts.load('800 100px "Big Shoulders Display"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
try { await import('./world/build.js'); const { start } = await import('../engine/loop.js'); start(); document.body.dataset.ready = '1'; }
catch (e) { console.error(e); fail('Could not load the building. Reload to try again. [' + String(e && e.message || e).slice(0, 220) + (e && e.stack ? ' @ ' + String(e.stack).split('\n').slice(0, 2).join(' | ').replace(/https?:\/\/[^/]+\//g, '').slice(0, 260) : '') + ']'); }
