/* The building. One sculpture stands in the middle and every page is a room on one of its sides.
   Going to another page walks you round the corner: the next page's word was on the other side all along.
   React owns the pages. This file owns the camera, the 3D and the moment between two pages. */
import { INK, WHITE, ROOMS, ROUTES, inkOf, nameOf } from '../rooms';
import { WORDS } from '../words';

const RAD = Math.PI / 180, web = typeof window !== 'undefined', D = web ? document : null;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), soft = t => t * t * (3 - 2 * t), glide = t => t * t * t * (t * (t * 6 - 15) + 10), mod = n => ((n % 4) + 4) % 4;
const cache = new Map();
let S = null, still = false, small = false, failed = false, started = false, cur = null, turn = null, left = null, F = null, M = null, last = 0, sway = 0, swayTo = 0, sig = '', slow = 16, lastY = 0, suppress = 0, popped = false;
const trail = []; let at = -1;
const watchers = new Set(), tell = () => watchers.forEach(f => f());
let facts = { still: false, ready: false, failed: false, turning: false };
const fact = p => { facts = { ...facts, ...p }; tell(); };

/* ---------- words ---------- */
// Widths are in capital-letter heights, so a word can be set flush with the text before any 3D exists.
let pen = null; const sizes = {};
export function measure(word) {
  const known = WORDS[word]; if (known) { const [w, l, r] = known[small ? 1 : 0]; return { w, l, r, cap: WORDS.cap[small ? 1 : 0] }; }
  const key = (small ? 'n' : 'w') + word; if (sizes[key]) return sizes[key]; pen = pen || D.createElement('canvas').getContext('2d'); pen.font = `900 ${small ? 'extra-condensed' : 'expanded'} 200px Archivo, "Arial Black", Impact, sans-serif`;
  const cap = pen.measureText('H').actualBoundingBoxAscent, all = [...word].map(c => pen.measureText(c)), n = all.length - 1, w = all.reduce((s, m) => s + m.width / cap + .035, -.035);
  const r = { w, l: Math.max(0, -all[0].actualBoundingBoxLeft / cap), r: Math.max(0, (all[n].width - all[n].actualBoundingBoxRight) / cap), cap: cap / 200 }; if (D.fonts.check('900 20px Archivo')) sizes[key] = r; return r;
}
export function pair(a, b, order) { const key = [small ? 'n' : 'w', a, b, order || ''].join('|'); let s = cache.get(key); if (s) cache.delete(key); else s = S.sculpt(a, b, 5, order); cache.set(key, s); if (cache.size > 48) cache.delete(cache.keys().next().value); return s; }
// The place of an element on its page, whatever 3D the page is under.
export function box(c, e) { if (c.spot) { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; } let x = 0, y = 0, n = e; while (n && n !== c.inner) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { left: x, top: y - (c.live ? scrollY : c.y), width: e.offsetWidth, height: e.offsetHeight }; }
// A word set flush left in an element. Its height follows its width, so nothing is left empty under it.
export function setWord(e, word, tint) {
  if (!e) return; const m = measure(word), max = (+e.dataset.h || .42) * innerHeight, k = Math.min(e.clientWidth / (m.w - m.l - m.r), max); e._k = k; e._m = m; e.style.height = Math.round(k) + 'px';
  let s = e.querySelector('svg.word.js'); if (!s) { e.querySelectorAll('svg.word').forEach(x => x.style.display = 'none'); s = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'word js'); s.setAttribute('aria-hidden', 'true'); s.append(D.createElementNS('http://www.w3.org/2000/svg', 'text')); e.prepend(s); }
  const t = s.firstChild; t.textContent = word; t.setAttribute('x', -m.l * k); t.setAttribute('y', k); t.style.cssText = `font:900 ${k / m.cap}px Archivo,"Arial Black",sans-serif;font-stretch:${small ? 62.5 : 125}%;letter-spacing:${.035 * k}px;fill:${tint}`;
}
// On an upright phone a word is wide but not high. It stands in the middle between the bar and the words below it.
export const between = wall => { const b = wall.querySelector('.beat'); return (72 + (b.offsetTop || innerHeight * .6)) / 2; };
function place(c, e) {
  const b = box(c, e); if (c.spot) { const m = measure(c.word), k = Math.min(b.width / (m.w - m.l - m.r), b.height); return { k, cx: b.left + b.width / 2 - (m.l - m.r) / 2 * k, cy: b.top + b.height / 2, top: b.top + b.height / 2 - k / 2, h: k }; }
  const k = e._k || 100, m = e._m || { w: 3, l: 0 }; return { k, cx: b.left + (m.w / 2 - m.l) * k, cy: b.top + k / 2, top: b.top, h: b.height };
}

/* ---------- rooms ---------- */
export const flat4 = c => [c, c, c, c];
const css = (e, o) => { for (const k in o) e.style.setProperty(k, o[k]); };
function paint(c) { css(c.root, { '--fg': inkOf(c.color), '--back': c.color }); c.root.dataset.room = nameOf(c.color); }
// Paints the live page and everything behind it in one colour.
export function tint(c, col) { if (c.color !== col || c.root.style.getPropertyValue('--back') !== col) { c.color = col; paint(c); } D.documentElement.style.backgroundColor = col; hx.key = ''; head(0, col, col, false); }
export function tone(c, col) { if (c.color === col) return; c.color = col; paint(c); D.documentElement.style.backgroundColor = col; }
export function page(id, o) { const r = ROUTES[id]; return { id, r, word: r.word, tint: r.tint, color: r.color, q: 0, y: 0, live: false, view: null, ...o }; }
function lay(c) { c.stage = c.inner.querySelector('[data-stage]'); c.next = c.inner.querySelector('.next'); if (c.stage && c.word) setWord(c.stage, c.word, c.tint); if (c.next) c.next.style.setProperty('--nfg', inkOf(ROUTES[c.r.next].color)); c.view && c.view.lay && c.view.lay(c); }
// The word of a page in its own colours, with a sibling cut into the side you do not see yet.
function own(c) { if (!c.sh) { const m = ROUTES[c.r.mate]; c.sh = { a: pair(c.word, c.r.side || (m && m.word) || c.word), yaw: c.q * 90, F: c.tint, S: m ? m.tint : c.tint === INK ? WHITE : INK, mine: true }; } return c.sh; }

/* ---------- where the camera is ---------- */
function rest(c, now, dt) {
  if (c.view && c.view.shot) return c.view.shot(c, now, dt);
  const p = place(c, c.stage), sh = own(c), y = c.live && !c.spot ? scrollY : 0, tilt = still || c.spot || c.view && c.view.upright ? 0 : soft(seg(y, 4, Math.max(60, p.top + y + p.k * .9))), w = sh.a.wa || p.k;
  const s = { a: sh.a, b: sh.a, m: 0, ya: sh.yaw, yb: sh.yaw, fa: sh.F, sa: sh.S, fb: sh.F, sb: sh.S, walls: flat4(c.color), az: c.q * 90 + tilt * 13 + sway * 6 * (1 - tilt), el: tilt * 26, persp: tilt, k: p.k * (1 - .14 * tilt), cx: p.cx, cy: p.cy, flat: 1 - soft(seg(tilt, 0, .22)), sun: c.q * 90, ext: clamp(measure(c.word).w * .72, 3, 8), word: c.word, ref: .4 };
  // Leaning back must not cover the words below it: the front edge stays where the bottom of the word was.
  if (tilt) s.cy = Math.min(s.cy, p.top + p.k + 8 - S.reach(s, w, sh.a.wb || p.k));
  if (c.spin) { if (c.back) { const u = seg(now, c.back, c.back + 500); c.from == null && (c.from = c.spin); c.spin = c.from * (1 - soft(u)); if (u >= 1) { c.spin = 0; c.back = 0; c.from = null; } } const h = Math.sin(clamp(c.spin, 0, 90) * 2 * RAD), m = ROUTES[c.r.mate]; s.az += c.spin; s.persp = Math.max(s.persp, h); s.el += h * 12; s.flat = Math.min(s.flat, 1 - h); s.k *= 1 - h * (1 - Math.min(1, innerWidth * .9 / ((s.a.wa + s.a.wb) * .74) / s.k)); s.cx = mix(s.cx, innerWidth / 2, h * .6); if (m) { s.walls[mod(c.q + 1)] = m.color; s.peek = m.id; } }
  if (c.view && c.view.idle) c.view.idle(s, now, c);
  if (c.next && c.live && !still) tease(c, s, c.q, c.color);
  return s;
}
// The end of a page is the corner to the next one. The word of that page stands on its own wall, in whole letters, and turns into view.
export function tease(c, s, q, color) {
  const b = box(c, c.next), H = innerHeight, W = innerWidth, over = b.height - H; if (b.top > H * .9) return;
  const n = ROUTES[c.r.next], a = soft(seg(-b.top, -H * .9, 0)), t = soft(seg(-b.top, 0, over * .85)), top = b.top > 0 ? b.top : Math.min(0, b.top + over), key = [W, H, small].join();
  const sh = c.ahead && c.ahead.word === n.word ? c.ahead : c.ahead = Object.assign(S.panels(n.word, small ? .34 : .46), { word: n.word }), side = n.color === ROOMS.night ? ROOMS.blue : n.tint === INK ? WHITE : INK, yaw = (q + 1) * 90;
  const at = { a: sh, b: sh, m: 0, lift: 0, ya: yaw, yb: yaw, fa: n.tint, sa: side, fb: n.tint, sb: side, el: 8, persp: 1, cy: top + H * (small ? .4 : .44), ty: .5, flat: 0, sun: yaw, ext: 8 };
  // Sized once for where the camera comes to rest, so nothing grows or shrinks on the way there.
  if (sh.key !== key) { const g = small ? 20 : W * .034, e = snug({ ...at, az: yaw - 27, cy: H * .44, cx: W / 2, k: Math.min(W * .9 / sh.wa, H * (small ? .3 : .42)) }, g, W - g); sh.key = key; sh.k0 = e.k; sh.x0 = e.cx; }
  Object.assign(s, at, { az: q * 90 + 4 + a * 12 + t * 47, k: sh.k0, cx: sh.x0, peek: c.r.next, whole: { a: sh, yaw, F: n.tint, S: side }, on: true, pick: -1 }); s.walls = flat4(color); s.walls[mod(q + 1)] = n.color;
}
// What is standing there right now, if it is a plain word: the next page can then hide on its other side.
function pose(c) { if (c.view && c.view.pose) return c.view.pose(c, F); return { word: c.word, tint: c.tint, q: c.q }; }
const seen = s => s.cy + s.k * 1.3 > -20 && s.cy - s.k * 2.8 < innerHeight + 20;

/* ---------- going to another room ---------- */
const drop = f => { if (!f) return; f.c.off && f.c.off(); f.c.off = null; f.ghost && f.ghost.root.remove(); };
// React is about to take a page away. Keep a picture of it, so it can swing out while the next one swings in.
export function leave(c) {
  let ghost = null; const y = turn && turn.c === c ? 0 : scrollY; if (at >= 0 && cur === c) trail[at].y = y;
  if (S && F && !still && !D.hidden && !M && (cur === c || turn && turn.c === c)) {
    const root = c.root.cloneNode(true), a = c.root.querySelectorAll('input,textarea'), b = root.querySelectorAll('input,textarea'); a.forEach((e, i) => { if (e.type === 'checkbox') b[i].checked = e.checked; else b[i].value = e.value; }); root.querySelectorAll('video').forEach(v => v.removeAttribute('src'));
    root.inert = true; root.setAttribute('aria-hidden', 'true'); root.classList.remove('live'); const turner = root.firstElementChild; ghost = { root, turner, inner: turner.firstElementChild };
  }
  const mine = left = { c, y, ghost, p: S && F && !still ? pose(c) : null }; queueMicrotask(() => { if (left === mine) { left = null; drop(mine); } });
}
export function enter(c) {
  if (left && left.c === c) { left = null; return; } // React checking its effects in development
  const out = left, menu = M; left = null; const mid = turn; if (mid) { turn = null; drop({ c: mid.from, ghost: mid.ghost }); }
  // Which way: back turns the camera the other way round.
  let dir = 1, y = 0; if (popped) { popped = false; if (at > 0 && trail[at - 1].path === c.id) { at--; dir = -1; } else if (trail[at + 1] && trail[at + 1].path === c.id) at++; else dir = -1; if (trail[at] && trail[at].path === c.id) y = trail[at].y || 0; else trail[at] = { path: c.id, y: 0 }; } else { trail.length = at + 1; trail.push({ path: c.id, y: 0 }); at++; }
  const first = !cur; showBar(); c.y = y; lay(c); if (out) { out.c.off && out.c.off(); out.c.off = null; } c.off = c.view && c.view.init ? c.view.init(c.inner, c) || null : null; fact({});
  if (menu) { M = null; menu.close && menu.close(); }
  if (first || !S || still || !F || !(out || menu)) { c.q = out ? out.c.q + dir : 0; drop(out); if (c.view && c.view.enter) c.view.enter(c); cur = c; land(c, y, first); return; }
  // Set off.
  const from = menu ? menu.c : out.c, p = mid ? null : menu ? menu.t ? null : pose(from) : out.p, same = menu && !menu.t && menu.c.id === c.id, gone = !F.on, sure = !!p && !!c.word && !(c.view && c.view.shot && !c.view.corner) && (gone || F.flat > .97 || F.peek === c.id && (dir > 0 || !F.whole));
  if (same) dir = 0; c.q = same ? from.q : p && (sure || gone) ? p.q + dir : dir > 0 ? Math.ceil((F.az + 25) / 90) : Math.floor((F.az - 25) / 90); if (c.view && c.view.enter) c.view.enter(c);
  c.root.classList.remove('live'); c.inner.style.marginTop = -y + 'px';
  let ghost = null; if (!menu && out.ghost) { ghost = out.ghost; ghost.root.style.zIndex = 1; ghost.turner.style.cssText = ''; ghost.inner.style.marginTop = -out.y + 'px'; D.getElementById('ghosts').append(ghost.root); }
  scrollTo(0, 0); lastY = 0; if (ghost) ghost.oy = innerHeight / 2; c.oy = innerHeight / 2;
  turn = { c, from, ghost, dir, y, t0: 0, ms: same ? 720 : sure ? 1120 : 1320, corner: sure, whole: sure && F.peek === c.id && F.whole, F: { ...F }, az0: mid ? mid.Taz : F.az, dom: true };
  if (gone) { turn.F.cy = -F.k; turn.F.az = turn.az0 = p ? p.q * 90 : F.az; turn.F.persp = turn.F.el = 0; }
  arrange(turn, p, c); head(0); D.body.classList.add('turning'); fact({ turning: true });
}
// Two plain words share one block, so the camera only has to walk. Anything else is taken apart and flown over.
function arrange(t, p, c) {
  if (t.whole) t.sh = t.whole;
  else if (t.corner && t.dir) { const a = t.dir > 0 ? pair(p.word, c.word) : pair(c.word, p.word); t.sh = { a, yaw: (t.dir > 0 ? p.q : c.q) * 90, F: t.dir > 0 ? p.tint : c.tint, S: t.dir > 0 ? c.tint : p.tint }; }
  else if (t.corner && p.word === c.word && p.tint === c.tint) t.sh = { a: pair(p.word, p.word), yaw: c.q * 90, F: c.tint, S: c.tint };
  else { t.corner = false; t.snap = S.snap(); const v = F.m > .5; t.sk = [v ? F.fb : F.fa, v ? F.sb : F.sa]; }
}
function land(c, y, first) {
  c.live = true; c.root.classList.add('live'); ['z-index', 'clip-path', 'opacity', 'visibility'].forEach(k => c.root.style.removeProperty(k)); paint(c); c.turner.style.cssText = ''; c.inner.style.marginTop = ''; D.documentElement.style.backgroundColor = c.color; if (!first) scrollTo(0, y); lastY = scrollY; showBar(); if (!S) head(0, c.color, c.color, false); sig = ''; D.body.classList.remove('turning'); fact({ turning: false }); c.view && c.view.landed && c.view.landed(c, first);
  if (!first) { const h = c.inner.querySelector('h1'), a = D.activeElement; if (h && (!a || a === D.body || !c.inner.contains(a))) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
function turning(now, dt) {
  const t = turn; if (!t.t0) t.t0 = now; const u = clamp((now - t.t0) / t.ms, 0, 1), T = { ...D0, ...rest(t.c, now, dt) }, e = glide(u), go = t.dir ? 1 : 0, b = soft(seg(u, 0, .2)) * (1 - soft(seg(u, .8, 1))) * go, h = Math.sin(e * Math.PI) * go, A = t.F, m = k => mix(A[k], T[k], e);
  t.Taz = T.az;
  const s = { ...T, az: m('az'), el: m('el') + h * 12 * (1 - Math.max(A.el, T.el) / 30), persp: Math.max(m('persp'), b), flat: Math.min(m('flat'), 1 - b), cx: m('cx'), cy: m('cy'), ty: mix(A.ty == null ? .5 : A.ty, T.ty == null ? .5 : T.ty, e), sun: m('sun'), ext: Math.max(A.ext, T.ext), k: Math.exp(mix(Math.log(A.k), Math.log(T.k), e)), ref: Math.max(m('ref'), b), pick: -1, on: true, after: null, peek: null };
  const q = mod(t.c.q), a = mod(t.c.q - t.dir), z = mod(t.c.q + t.dir); s.walls = A.walls.slice(); s.walls[q] = T.walls[q]; s.walls[z] = T.walls[z]; if (t.dir) s.walls[a] = A.walls[a];
  if (t.corner) { const sh = t.sh, fit = Math.min((t.wide || innerWidth) * .94 / ((sh.a.wa + sh.a.wb) * .74), innerHeight * .62); Object.assign(s, { a: sh.a, b: sh.a, m: 0, ya: sh.yaw, yb: sh.yaw, fa: sh.F, sa: sh.S, fb: sh.F, sb: sh.S }); s.k *= 1 - h * (1 - Math.min(1, fit / s.k)); s.cx = mix(s.cx, t.mid == null ? innerWidth / 2 : t.mid, h * .6); }
  else { const v = T.m > .5; Object.assign(s, { a: t.snap, b: v ? T.b : T.a, ya: 0, yb: v ? T.yb : T.ya, m: u, fa: t.sk[0], sa: t.sk[1], fb: v ? T.fb : T.fa, sb: v ? T.sb : T.sa, lift: 1, spin: 1, spread: 1 }); }
  s.turn = t; if (u >= 1) { turn = null; if (t.menu) { t.done(); return T; } drop({ c: t.from, ghost: t.ghost }); const c = t.c; if (t.corner) c.sh = c.view && c.view.shot || !t.dir || t.whole ? null : t.sh; cur = c; land(c, t.y); return T; }
  return s;
}
// Pages are painted on the walls: they swing out and in with the camera, cut off exactly where the room turns.
function swing(c, d) { const f = S.f; if (Math.abs(d) > 78) { c.turner.style.visibility = 'hidden'; return; } c.turner.style.visibility = ''; c.turner.style.transformOrigin = `${F.cx}px ${c.oy}px`; c.turner.style.transform = Math.abs(d) < .001 ? 'none' : `perspective(${f}px) translateZ(${f}px) rotateY(${-d}deg) translateZ(${-f}px)`; }
export function onWall(e, d) { const f = S.f, W = innerWidth; if (Math.abs(d) > 60 || Math.abs(Math.tan(d * RAD) * f) > W * 1.6) { e.style.visibility = 'hidden'; return false; } e.style.visibility = 'visible'; e.style.transform = Math.abs(d) < .01 ? 'none' : `perspective(${f}px) translateZ(${f}px) rotateY(${-d}deg) translateZ(${-f}px)`; return true; }

/* ---------- the window in the menu: point at a room and the building turns to it ---------- */
const ghostly = () => { const root = D.createElement('div'), turner = D.createElement('div'), inner = D.createElement('div'); return { root, turner, inner }; };
export function openMenu(win, close) {
  if (!S || !cur) return () => { }; let off = false, timer = 0; const go = () => {
    if (off) return; if (turn || !F) { timer = setTimeout(go, 90); return; }
    const c = page(cur.id, { ...ghostly(), stage: win, spot: true, live: true, q: Math.round(F.az / 90) }), p = pose(cur); if (p) c.q = p.q; M = { c, close, want: null, t: null };
    if (still) { sig = ''; return; }
    const t = turn = { c, from: cur, dir: 0, y: 0, t0: 0, ms: 620, corner: !!p && F.on && F.flat > .97, F: { ...F }, az0: F.az, menu: true, done: settled }; if (!F.on) { t.F.cy = -F.k; t.F.persp = t.F.el = 0; t.F.az = c.q * 90; } arrange(t, p, c);
  }; go(); return () => { off = true; clearTimeout(timer); };
}
function settled() { if (!M) return; M.t = null; const w = M.want; M.want = null; if (w && w !== M.c.id) pointMenu(w); else fact({}); }
export function pointMenu(id) {
  if (!M || !S || !ROUTES[id]) return; if (turn) { M.want = id; if (turn.menu) turn.ms = Math.min(turn.ms, 460); return; } if (M.c.id === id) return; const old = M.c, c = page(id, { ...ghostly(), stage: old.stage, spot: true, live: true, q: old.q + 1 });
  if (still) { c.q = old.q; M.c = c; sig = ''; fact({}); return; }
  const r = old.stage.getBoundingClientRect(), p = pose(old), t = turn = { c, from: old, dir: 1, y: 0, t0: 0, ms: 640, corner: F.flat > .97, F: { ...F }, az0: F.az, menu: true, done: settled, mid: r.left + r.width / 2, wide: r.width }; M.t = t; M.c = c; arrange(t, p, c); fact({});
}
// Closed without choosing: the building turns back to the page you were on.
export function closeMenu() {
  if (!M) return; const m = M; M = null; if (turn && turn.menu) turn = null; if (!cur || !F) return; const c = cur, same = m.c.id === c.id && !m.t; if (still) { sig = ''; return; }
  const P = pose(c), p = m.t || F.flat < .97 ? null : pose(m.c); let to = P; if (!same) { const dq = m.c.q + 1 - (P ? P.q : Math.round((c.view && c.view.facing ? c.view.facing(c) : c.q * 90) / 90)); c.q += dq; c.sh = null; c.view && c.view.rebase && c.view.rebase(c, dq); if (P) to = { ...P, q: P.q + dq }; }
  const t = turn = { c, from: m.c, dir: same ? 0 : 1, y: 0, t0: 0, ms: same ? 420 : 640, corner: !!p && !!to, F: { ...F }, az0: F.az, menu: true, done() { } }; arrange(t, p, to || c);
}
export const menuRoom = () => M && M.c.id;

/* ---------- every frame ---------- */
// Keep it smooth: a slower computer draws fewer pixels. If that does not make it faster, the screen itself is the limit, and the picture stays sharp.
let count = 0, was = 0, vain = 0, best = 1, tuned = false;
function pace(raw) {
  if (tuned || raw <= 0 || raw > 200) return; slow = slow * .94 + raw * .06; if (++count < 40 || slow < 21) return;
  if (was && slow > was * .88) { if (++vain > 1) { S.quality(best); tuned = true; return; } } else { vain = 0; best = S.scale; }
  if (S.scale < .56) { tuned = true; return; } was = slow; S.quality(S.scale * .82); count = 0; slow = 16;
}
let ids = 0; const D0 = { ref: 1, m: 0, lift: 0, spin: 0, spread: 0, ty: .5, pick: -1, vote: -1, persp: 0, el: 0 };
function frame(now, hand) {
  if (hand !== true) requestAnimationFrame(frame); if (D.hidden || !cur) return; const raw = now - last, dt = clamp(raw / 1000 || .016, 0, .05); last = now; sway += (swayTo - sway) * (1 - Math.exp(-dt * 6)); if (Math.abs(swayTo - sway) < .002) sway = swayTo;
  const s = { ...D0, ...(turn ? turning(now, dt) : rest(M ? M.c : cur, now, dt)) }; if (s.on == null) s.on = seen(s); F = s; s.a._i = s.a._i || ++ids; s.b._i = s.b._i || ++ids;
  const key = [s.a._i, s.b._i, s.m, s.ya, s.yb, s.fa, s.sa, s.fb, s.sb, s.walls, s.az, s.el, s.persp, s.on ? s.cx : 0, s.on ? s.cy : 0, s.k, s.ty, s.flat, s.ref, s.sun, s.pick, s.vote, innerWidth, innerHeight, S.scale, s.on].map(x => typeof x === 'number' ? x.toFixed(4) : x).join(); if (key === sig && !turn) return; const fresh = key !== sig; sig = key;
  if (fresh) { draw(s); if (s.on && hand !== true) pace(raw); }
  dress(s); s.after && s.after(s);
}
function draw(s) {
    const U = S.U, C = S.C; if (s.on) S.use(s.a, s.b); Object.assign(U, { uM: s.m, uLift: s.lift, uSpin: s.spin, uSpread: s.spread, uY: [s.ya * RAD, s.yb * RAD], uFA: C(s.fa), uSA: C(s.sa), uFB: C(s.fb), uSB: C(s.sb), uQA: C(mod(Math.round((s.az - s.ya) / 90)) % 2 ? s.sa : s.fa), uQB: C(mod(Math.round((s.az - s.yb) / 90)) % 2 ? s.sb : s.fb), uW0: C(s.walls[0]), uW1: C(s.walls[1]), uW2: C(s.walls[2]), uW3: C(s.walls[3]), uFlat: s.flat, uRef: s.ref, uPick: s.pick, uVote: s.vote });
    S.shoot(s); S.render(s.on);
}
// The sculpture as a picture that stays where it is put. The next frame draws the stage itself again.
export function picture(e, s) { const g = D.getElementById('c'); if (!S || !g) return; draw({ ...D0, ...s, on: true }); e.width = g.width; e.height = g.height; e.getContext('2d').drawImage(g, 0, 0); sig = ''; }
// Seen at an angle some letters stand nearer than others. This moves and sizes the word until all of it lies between two lines.
export function snug(s, left, right) {
  const { p, s: d } = s.a, most = s.k * 1.12; for (let n = 0; n < 5; n++) { S.shoot({ ...D0, ...s }); let a = 1e9, b = -1e9; for (let i = 0; i < p.length; i += 28) if (d[i]) for (const e of [-.5, .5]) for (const g of [-.5, .5]) { const x = S.project([p[i] + d[i] * e, p[i + 1], p[i + 2] + d[i + 2] * g], s.ya)[0]; a = Math.min(a, x); b = Math.max(b, x); } const f = Math.min(most / s.k, (right - left) / (b - a)); s.k *= f; s.cx += left - (s.cx + (a - s.cx) * f); } return s;
}
// Which wall is on the left, which on the right, and where they meet.
function corner(s) { const l = Math.round(S.angle(0) / 90), r = Math.round(S.angle(innerWidth) / 90); if (l === r) return { l, r, a: null }; const e = S.edge((Math.min(l, r) + .5) * 90); return { l, r, a: e }; }
function dress(s) {
  const c = corner(s), W = innerWidth, x = c.a ? c.a[0] + (c.a[1] - c.a[0]) * .045 : 0, L = s.walls[mod(c.l)], K = s.walls[mod(c.r)]; if (!M) { const o = !s.turn && cur.over; o ? head(0, o, o, false) : head(x, L, K, !!c.a); } s.edge = c; const t = s.turn;
  if (t && t.dom) {
    const cx = t.dir > 0, half = (t.c.q - t.dir * .5) * 90, before = cx ? s.az < half : s.az > half, p = c.a || (before === cx ? [-9, -9] : [W + 9, W + 9]), lft = `polygon(0 0,${p[0]}px 0,${p[1]}px 100%,0 100%)`, rgt = `polygon(${p[0]}px 0,100% 0,100% 100%,${p[1]}px 100%)`;
    if (t.dir) { swing(t.c, s.az - t.Taz); t.c.root.style.clipPath = cx ? lft : rgt; if (t.ghost) { swing(t.ghost, s.az - t.az0); t.ghost.root.style.clipPath = cx ? rgt : lft; } } else t.c.root.style.opacity = seg((last - t.t0) / t.ms, .5, 1); t.c.root.style.zIndex = 2;
  }
  // Turning the word by hand turns its wall too.
  if (!t && !M && cur.live) { if (cur.spin) { cur.oy = scrollY + innerHeight / 2; swing(cur, cur.spin); const p = c.a, y0 = scrollY, y1 = y0 + innerHeight; cur.root.style.clipPath = p ? (cur.spin > 0 ? `polygon(${p[0]}px ${y0}px,100% ${y0}px,100% ${y1}px,${p[1]}px ${y1}px)` : `polygon(0 ${y0}px,${p[0]}px ${y0}px,${p[1]}px ${y1}px,0 ${y1}px)`) : ''; cur.held = true; } else if (cur.held) { cur.held = false; cur.turner.style.cssText = ''; cur.root.style.clipPath = ''; } }
  const nx = !turn && !M && cur.next; if (nx) { const e = nx.querySelector('.to'), p = c.a; e.style.clipPath = still ? '' : p ? `polygon(0 0,${p[0]}px 0,${p[1]}px 100%,0 100%)` : s.whole && c.l * 90 === s.ya ? '' : 'inset(0 100% 0 0)'; }
}

/* ---------- the bar at the top ---------- */
let hx = [], hy = 0;
function head(x, l, r, split) { const h = D.getElementById('hd'); if (!l || !h) return; const [a, b] = h.children, il = inkOf(l), ir = inkOf(r), key = [Math.round(x), l, r, split].join(); if (key === hx.key) return; hx.key = key; css(D.documentElement, { '--thumb': ir, 'background-color': r }); a.dataset.wall = nameOf(split && x < 130 && il === ir ? r : l); b.dataset.wall = nameOf(r); if (!split || il === ir) { a.style.color = split ? il : ir; a.style.clipPath = ''; b.style.visibility = 'hidden'; } else { a.style.color = il; b.style.color = ir; b.style.visibility = ''; a.style.clipPath = `inset(0 calc(100% - ${x}px) 0 0)`; b.style.clipPath = `inset(0 0 0 ${x}px)`; } }
// The bar leaves with the page and comes back, on a solid ground, when you scroll up.
function showBar() { hy = 0; const h = D.getElementById('hd'); if (h) { h.classList.remove('solid'); h.style.transform = ''; } hx.key = ''; }
function onScroll() {
  const y = scrollY, d = y - lastY, bar = D.getElementById('hd'); lastY = y; if (turn || !cur || M || !bar) return; const v = cur.view; v && v.scrolled && v.scrolled(cur); const free = v && v.barFree ? v.barFree(y) : 0, h = bar.offsetHeight, z = y - free - 3; if (z <= 0) hy = 0; else hy = d > 0 ? Math.min(h, hy + d) : Math.max(0, hy + d * 1.2);
  const solid = z > h && hy < h; bar.classList.toggle('solid', solid && z > 0); bar.style.setProperty('--hb', cur.color); bar.style.transform = hy ? `translateY(${-hy}px)` : ''; if (solid) { hx.key = ''; const [a, b] = bar.children; a.dataset.wall = nameOf(cur.color); a.style.color = inkOf(cur.color); a.style.clipPath = ''; b.style.visibility = 'hidden'; } else if (S) { hx.key = ''; sig = ''; } else head(0, cur.color, cur.color, false);
}

/* ---------- wiring ---------- */
// Take hold of a word and turn it. Past the corner you are on its sibling page.
function hold() {
  let d = null; addEventListener('pointerdown', e => { const st = e.target.closest && e.target.closest('[data-stage]'); if (!st || !S || turn || M || !cur || cur.view && cur.view.shot || cur.stage !== st || e.button) return; d = { x: e.clientX, moved: false }; });
  addEventListener('pointermove', e => { if (!d || !cur) return; const dx = d.x - e.clientX; if (!d.moved && Math.abs(dx) > 6) { d.moved = true; cur.back = 0; if (!cur.sh || !cur.sh.mine) { cur.sh = null; own(cur); } } if (d.moved) { cur.spin = clamp(dx * .22, -10, 90); swayTo = 0; } });
  const up = () => { if (!d) return; const m = d.moved; d = null; if (!m || !cur) return; suppress = performance.now(); if (cur.spin > 42 && cur.r.mate) stage.navigate(cur.r.mate); else cur.back = performance.now(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('click', e => { if (performance.now() - suppress < 80 && e.target.closest('[data-stage]')) { e.stopPropagation(); e.preventDefault(); } }, true);
}
export function motion(on) { if (cur) cur.hold = scrollY; still = !on; try { localStorage.setItem('phishx_motion', on ? 'on' : 'off'); } catch { /* private window */ } D.body.classList.toggle('still', still); sig = ''; if (cur) { lay(cur); cur.view && cur.view.motion && cur.view.motion(cur, on); cur.hold = null; } fact({ still }); }
async function start(canvas) {
  if (started) return; started = true; let pick = null; try { pick = localStorage.getItem('phishx_motion'); } catch { /* private window */ } still = pick === 'off'; small = innerWidth / innerHeight < .8; D.body.classList.toggle('still', still); fact({ still }); if (still && cur) lay(cur);
  history.scrollRestoration = 'manual'; addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); addEventListener('pageshow', () => { history.scrollRestoration = 'manual'; }); addEventListener('popstate', () => { popped = true; setTimeout(() => { popped = false; }, 4000); }); hold(); addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const d = e.clientX / innerWidth - .5; swayTo = still ? 0 : d * 2 * (Math.abs(d) > .12 ? 1 : .3); } }, { passive: true }); D.addEventListener('mouseleave', () => { swayTo = 0; });
  let w = innerWidth, h = innerHeight; addEventListener('resize', () => { S && S.resize(); const dw = innerWidth !== w; if (!dw && Math.abs(innerHeight - h) < 130) { sig = ''; return; } w = innerWidth; h = innerHeight; const old = small; small = w / h < .8; if (old !== small) cache.clear(); [cur, turn && turn.c, M && M.c].forEach(c => { if (c) { c.sh = null; if (!c.spot) lay(c); } }); sig = ''; });
  const faces = Promise.race([Promise.all(['900 expanded 100px Archivo', '900 extra-condensed 100px Archivo', '500 40px Archivo'].map(f => D.fonts.load(f, 'REALFK'))), new Promise(r => setTimeout(r, 5000))]).catch(() => 0); faces.then(() => { if (cur) lay(cur); });
  const [scene] = await Promise.all([import('./scene').then(m => m.createScene(canvas)).catch(e => { console.warn('PhishX runs without 3D here:', e.message); return null; }), faces]);
  if (!scene) { failed = true; D.body.classList.add('nogl'); fact({ failed }); if (cur) { lay(cur); cur.view && cur.view.nogl && cur.view.nogl(cur); head(0, cur.color, cur.color, false); } return; }
  S = scene; S.onRestore = () => { sig = ''; }; if (cur) { lay(cur); cur.view && cur.view.ready && cur.view.ready(cur); } requestAnimationFrame(n => { last = n; frame(n); requestAnimationFrame(() => { D.body.classList.add('gl'); fact({ ready: true }); }); });
}
export const stage = {
  start, motion, navigate: () => { }, dirty() { sig = ''; }, facts: () => facts, watch(f) { watchers.add(f); return () => watchers.delete(f); }, relay() { if (cur) { lay(cur); sig = ''; } }, setSway(v) { swayTo = v; },
  get S() { return S; }, get still() { return still; }, get small() { return small; }, get failed() { return failed; }, get cur() { return cur; }, get turn() { return turn; }, get F() { return F; }, get sway() { return sway; }
};
if (web && process.env.NODE_ENV !== 'production' && window.PXDEBUG) location.reload();
if (web && process.env.NODE_ENV !== 'production') window.PXDEBUG = { stage, get ms() { return slow; }, hold(u) { if (turn) { turn.ms = 1e7; turn.t0 = performance.now() - 1e7 * u; } }, end() { if (turn) turn.t0 = -1e9; }, run(ms, step = 16) { let v = Math.max(last, performance.now()); for (let k = 0; k < ms / step; k++) frame(v += step, true); return F; } };
