/* The history as a street: every building is one checked link. Tall means risky, and phishing links twist. */
import { stage, clamp, seg, mod, flat4, box, pair } from './stage';
import { WHITE } from '../rooms';

const COLOUR = { safe: 0, suspicious: 1, phishing: 2 };
export function makeStreet() {
  const H = { list: [], on: new Set(), a: null, b: null, m: 1, t: 0, pick: -1 }; let C = null, last = null, flag = null, onPoint = null, onPick = null;
  function draw(jump) {
    if (!C) return; if (stage.failed) return flat(); if (!stage.S) return;
    const s = stage.S.skyline(H.list.map(r => ({ h: r.risk / 100, c: COLOUR[r.verdict], twist: r.verdict === 'phishing' ? 1.5 : r.verdict === 'suspicious' ? .5 : 0, on: H.on.has(r.id) })), stage.small ? 5 : 10.4);
    H.a = jump || stage.still || !H.b ? s : H.b; H.b = s; H.m = H.a === s ? 1 : 0; H.t = performance.now(); stage.dirty();
  }
  // Without 3D the same street is a row of plain bars.
  function flat() { const k = C.sky; if (!k) return; let b = k.querySelector('.flat'); if (!b) { b = document.createElement('div'); b.className = 'flat'; k.append(b); } b.replaceChildren(...H.list.map(r => { const i = document.createElement('i'); i.className = r.verdict; i.style.height = 3 + r.risk + '%'; if (!H.on.has(r.id)) i.style.opacity = .25; return i; })); }
  const near = e => { if (!last || !H.list.length || !H.b) return -1; const r = C.sky.getBoundingClientRect(); if (e.clientY > r.bottom) return -1; let k = -1, d = 40; H.list.forEach((x, i) => { const [px] = stage.S.project(H.b.tops[i], last.yb); if (Math.abs(px - e.clientX) < d) { d = Math.abs(px - e.clientX); k = i; } }); return k; };
  return {
    set(list, on) { const had = H.list.length; H.list = list; H.on = on; draw(!had); },
    point(i) { if (H.pick === i) return; H.pick = i; stage.dirty(); },
    listen(p, k) { onPoint = p; onPick = k; },
    init(root, c) {
      C = c; c.sky = root.querySelector('.sky'); flag = root.querySelector('.flag'); draw(true); const sky = c.sky, move = e => { if (stage.S && onPoint) onPoint(near(e)); }, out = () => onPoint && onPoint(-1), pick = e => { if (!stage.S || !onPick) return; const r = H.list[near(e)]; if (r) onPick(r.id); };
      sky.addEventListener('pointermove', move); sky.addEventListener('pointerleave', out); sky.addEventListener('click', pick); return () => { sky.removeEventListener('pointermove', move); sky.removeEventListener('pointerleave', out); sky.removeEventListener('click', pick); };
    },
    shot(c, now) {
      if (H.m < 1) H.m = clamp((now - H.t) / 1000, 0, 1); const b = box(c, c.sky), small = stage.small, y = c.live ? scrollY : 0, t = stage.still ? 0 : seg(y, 0, b.height), s0 = H.b || pair('0', '0'), k = Math.min(innerWidth * .92 / (small ? 5 : 10.6), b.height * .66 / 2.5), q = c.q * 90;
      last = { a: H.m < 1 ? H.a : s0, b: s0, m: H.m < 1 ? H.m : 0, lift: 0, spin: 0, spread: 0, ya: q, yb: q, fa: WHITE, sa: WHITE, fb: WHITE, sb: WHITE, walls: flat4(c.color), az: q - 10 + stage.sway * 9 + t * 16, el: 13 + t * 16, persp: .62, k, cx: innerWidth / 2, cy: b.top + b.height - (small ? 34 : 56), ty: 0, flat: 0, sun: q - 20, ext: 7, pick: H.pick, word: null };
      const s = last; s.after = () => { flag = c.sky.querySelector('.flag'); if (H.pick >= 0 && H.b && flag) { const [x, py] = stage.S.project(H.b.tops[H.pick], s.yb), r = flag.offsetWidth; flag.style.transform = `translate(${clamp(x, r / 2 + 10, innerWidth - r / 2 - 10) - r / 2}px,${py - b.top - 62}px)`; } }; return s;
    },
    pose: () => null, ready: () => draw(true), nogl: () => draw(true), motion: () => draw(true), lay: () => H.list.length && draw(true)
  };
}
export { mod };
