/* Phones and tablets: the address bar slides away when you start to scroll, which changes the window height and would resize the picture mid move.
   The picture is made for the tall window from the start and stays that size. Only a real change (turning the device, split screen) resizes it. Must load before the engine. */
if (matchMedia('(pointer: coarse)').matches) {
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'; document.body.append(probe);
  const read = Object.getOwnPropertyDescriptor(window, 'innerHeight').get, tall = () => Math.max(Math.round(probe.getBoundingClientRect().height), read.call(window)), BAR = 160;
  let w = innerWidth, h = tall(); const set = () => document.documentElement.style.setProperty('--tall', h + 'px'); set();
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => h });
  addEventListener('resize', e => { const nw = innerWidth, nh = tall(); if (nw === w && Math.abs(nh - h) < BAR) { e.stopImmediatePropagation(); return; } w = nw; h = nh; set(); });
}
