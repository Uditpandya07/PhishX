/* The start page and the scanner. Scrolling walks once around the sculpture, one room per side, and ends at the scanner.
   While a link is being checked its word is taken apart and stacked up as 22 towers, as far as the check has come. */
import { stage, clamp, mix, seg, soft, glide, mod, box, pair, measure, setWord, onWall, tint, tone, between as middle, snug } from './stage';
import { makeRow } from './row';
import { ROOMS, INK, WHITE, VERDICT, inkOf } from '../rooms';
import { STORY, FEATURES, YESNO, value } from '../lib/links';

export const END = 7.4; const STOPS = [0, 1.95, 3.85, 5.85, END], HOLD = [[0, 0], [90, 90], [172, 188], [262, 278]], FLAT = [ROOMS.blue, ROOMS.red, ROOMS.pale, ROOMS.night];

/* The link in the scanner. Front: what it shows. Side: what it is. It outlives the page, so coming back finds it again. */
const link = { front: 'CHECK', side: 'CHECK', verdict: 'none', az: 0, from: 0, to: 0, t0: 0, ms: 0, done: null, load: null, swap: null };
let live = null, run = 0;
const wait = ms => new Promise(r => setTimeout(r, stage.still ? 0 : ms)), sideInk = v => v === 'none' ? WHITE : inkOf(VERDICT[v]);
const redraw = () => { stage.dirty(); if (stage.failed && live) live.flat(); };
function walk(to, ms) { link.done && link.done(); if (stage.still || !stage.S) { link.az = to; redraw(); return Promise.resolve(); } link.from = link.az; link.to = to; link.t0 = performance.now(); link.ms = ms; return new Promise(r => { link.done = r; }); }
export const scanner = {
  get side() { return link.az > 45 ? 1 : 0; },
  // Show a finished result without any fuss.
  show(r, side = 1) { run++; link.load = link.swap = null; Object.assign(link, { front: r.faces[0], side: r.faces[1], verdict: r.verdict, az: side * 90, done: null }); redraw(); },
  reset() { run++; Object.assign(link, { front: 'CHECK', side: 'CHECK', verdict: 'none', az: 0, load: null, swap: null, done: null }); redraw(); },
  // Someone is typing: the block is cut again, to the name that the address drops.
  say(front) {
    if (link.load || link.verdict !== 'none' || link.front === front && link.side === front) return; const from = link.front, can = stage.S && !stage.still && live && link.az < 1;
    link.swap = can ? { a: pair(from, link.side), from, t0: performance.now() } : null; link.front = link.side = front; redraw();
  },
  turn: k => walk(k * 90, 1100),
  // The link is on its way to the server: its own name goes up, then comes apart.
  begin(front, x) {
    run++; link.swap = null; const S = stage.S; if (!S || stage.still) { Object.assign(link, { front, side: front, verdict: 'none', az: 0, load: null }); redraw(); return; }
    const old = pair(link.front, link.side), oldInk = sideInk(link.verdict); walk(0, 600); link.load = { a: old, aInk: oldInk, b: S.towers(x, 5), to: null, m: 0, p: 0, t0: performance.now(), out: 0 }; link.front = front; link.side = front; link.verdict = 'none'; stage.dirty();
  },
  progress(p) { if (link.load) link.load.p = p / 100; },
  // The answer is in: the towers turn back into the word, and the camera walks round to what it really is.
  async finish(r) {
    const my = ++run, L = link.load; if (!L || !stage.S || stage.still) { scanner.show(r); return true; }
    L.p = 1; while (my === run && link.load === L && L.m < .97) await wait(30); if (my !== run) return false; await wait(260); if (my !== run) return false; Object.assign(link, { front: r.faces[0], side: r.faces[1], verdict: r.verdict }); L.to = pair(link.front, link.side); L.out = performance.now(); await wait(1080); if (my !== run) return false; link.load = null; walk(90, 1300); await wait(700); return my === run;
  },
  fail() { const L = link.load; run++; link.side = link.front; if (!L || !stage.S) { redraw(); return; } L.to = pair(link.front, link.side); L.p = Math.max(L.p, .3); L.out = performance.now(); const my = run; wait(1080).then(() => { if (my === run) link.load = null; }); },
  cancel() { run++; link.load = null; link.side = link.front; link.verdict = 'none'; redraw(); }
};

// A smooth curve through the given points that never overshoots, so a hold stays a hold.
function curve(t, P) {
  const n = P.length; if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (t > P[i + 1][0]) i++;
  const s = j => (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]), d = j => { if (j === 0 || j === n - 1) return 0; const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * P[i][1] + (u3 - 2 * u2 + u) * h * d(i) + (3 * u2 - 2 * u3) * P[i + 1][1] + (u3 - u2) * h * d(i + 1);
}
const fit = (word, a) => { const m = measure(word), k = Math.min(a.width / (m.w - m.l - m.r), a.max); return { k, cx: a.left + (m.w / 2 - m.l) * k, cy: a.top + (a.mid ? a.max / 2 : k / 2) }; };
const between = (a, b, u) => ({ k: Math.exp(mix(Math.log(a.k), Math.log(b.k), u)), cx: mix(a.cx, b.cx, u), cy: mix(a.cy, b.cy, u) });
const within = (r, w, h) => { const [x0, y0, x1, y1] = r; return { k: Math.min((x1 - x0) * innerWidth / 2 / w, (y1 - y0) * innerHeight / 2 / h), cx: (x0 + x1) / 2 * innerWidth, cy: (y0 + y1) / 2 * innerHeight }; };
const low = () => innerHeight < 480 && innerWidth > innerHeight; // A phone held sideways.
const lean = () => stage.small ? 56 : 30; // On a phone the row of towers runs away from you, so it can stand taller.

/* story: the start page with its walk. Without it: the scanner on its own page. */
export function makeWalk(story, on = {}) {
  let C = null, seenAz = 0, tt = story ? 0 : END, intro = 1, shapes = null, U = 800, labels = [], winked = 0, nod = 0, met = false;
  const ground = () => link.az > 45 && VERDICT[link.verdict] || ROOMS.blue, top = () => story && !row.on() ? END * U : 0;
  // Without motion: the four sides one below the other, the two words turned a little so you see how deep they are.
  const row = makeRow({ colors: FLAT, state(c, j) { c.pose = STOPS[j]; const s = shot(c, performance.now(), .016); c.pose = null; s.after = null; if (j < 2) { const e = C.hero; Object.assign(s, { az: s.az + (j ? -13 : 13), el: 8, persp: .7, flat: 0 }); snug(s, e.offsetLeft, e.offsetLeft + e.offsetWidth); } return s; }, drawn(c, j) { if (j === 2) { tags(); names(c); } } });
  const heroArea = i => { const e = C.hero, tall = stage.small, max = (low() ? .3 : .47) * innerHeight; return { left: e.offsetLeft, width: e.offsetWidth, top: tall ? middle(C.walls[i]) - max / 2 - innerHeight * .03 : e.offsetTop, max, mid: tall }; };
  const scanArea = () => { const b = box(C, C.spot3), t = stage.small ? 78 : 88; return { left: b.left, width: b.width, top: b.top + t, max: Math.max(60, b.height - t - 22), mid: true }; };
  function kit() { if (shapes) return shapes; const S = stage.S; if (!story) return shapes = {}; const word = pair('REAL', 'FAKE', [0, 1, 2, 3]); return shapes = { word, pulled: S.pulled(word), towers: S.towers(STORY.x), forest: S.forest() }; }
  // On a phone the words stand on the floor: how much smaller each has to be so that its nearest letter stays on the screen.
  function tight() { return shapes.tight || (shapes.tight = ['REAL', 'FAKE'].map((w, i) => { const v = fit(w, heroArea(i)), e = C.hero, s = snug({ a: shapes.word, ya: 0, az: i * 90, el: 11, persp: .5, ...v }, e.offsetLeft, e.offsetLeft + e.offsetWidth); return [s.k / v.k, s.cx - v.cx]; })); }
  function tags() {
    if (labels.length || !shapes || !shapes.towers) return; const small = stage.small, order = shapes.towers.tops.map((p, i) => [p[1], i]).sort((a, b) => b[0] - a[0]).map(a => a[1]), pick = []; order.forEach(i => { if (!YESNO.has(i) && STORY.x[i] && pick.length < (small ? 2 : 5) && pick.every(j => Math.abs(j - i) > (small ? 12 : 2))) pick.push(i); }); C.labels.replaceChildren();
    pick.forEach(i => { const e = document.createElement('span'), b = document.createElement('b'); b.textContent = value(STORY.x, i); e.append(b, FEATURES[i][0]); C.labels.append(e); labels.push([e, i]); });
  }
  function shot(c, now, dt) {
    const H = innerHeight, y = c.live ? scrollY : c.y, still = stage.still, K = kit(); let goal = story ? y / U : END; if (story && row.on()) goal = c.pose == null ? END : c.pose;
    if (still || !c.live || c.jump || !story) { tt = goal; c.jump = false; } else { tt += (goal - tt) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - tt) < .0004) tt = goal; }
    const t = tt, base = c.base; if (intro < 1 && (c.live || still)) intro = still ? 1 : Math.min(1, intro + dt / 2.1);
    if (link.done && now >= link.t0) { const u = clamp((now - link.t0) / link.ms, 0, 1); link.az = mix(link.from, link.to, glide(u)); if (u >= 1) { const d = link.done; link.done = null; d(); } }
    const s = { m: 0, lift: 1, spin: 1, spread: 1, fa: WHITE, sa: INK, fb: WHITE, sb: INK, ya: base, yb: base, vote: -1, sun: base, ext: 6 }, L = pair(link.front, link.side), vc = VERDICT[link.verdict] || ROOMS.blue, inScan = t > 6.9, lane = lean(), Q = link.load;
    if (story && intro < 1 && t < .6) Object.assign(s, { a: K.pulled, b: K.word, m: intro, lift: 0, spin: 0, spread: 0 });
    else if (t < 2.32) Object.assign(s, { a: K.word, b: K.word, lift: 0 });
    else if (t < 4.38) Object.assign(s, { a: K.word, b: K.towers, m: seg(t, 2.32, 3.3), yb: base - lane });
    else if (t < 6.4) Object.assign(s, { a: K.towers, b: K.forest, ya: base - lane, m: seg(t, 4.38, 5.25), vote: seg(t, 5.1, 5.85) * STORY.yes - .5 });
    else if (t < END - .015) Object.assign(s, { a: K.forest, b: L, m: seg(t, 6.4, END - .02), vote: STORY.yes - .5 });
    else Object.assign(s, { a: L, b: L, m: 0 });
    if (inScan) s.sb = sideInk(link.verdict); if (s.a === L) s.sa = s.sb;
    // How far the towers stand. The word gives up its slabs only as fast as the check really moves.
    let up = 0; if (Q && t >= END - .015) {
      const yaw = base - (stage.small ? 56 : 12); if (!Q.out) { Q.m += (Q.p - Q.m) * (1 - Math.exp(-dt * 2.6)); if (Q.p >= 1 && Q.m > .985) Q.m = 1; up = seg(Q.m, 0, .3); Object.assign(s, { a: Q.a, b: Q.b, m: Q.m, yb: yaw, sa: Q.aInk, lift: .8 }); }
      else { const u = clamp((now - Q.out) / 1050, 0, 1); up = 1 - soft(seg(u, .35, 1)); Object.assign(s, { a: Q.b, b: Q.to, m: u, ya: yaw, lift: .8 }); }
      up = soft(up);
    }
    const W = !Q && t >= END - .015 ? link.swap : null, wu = W ? clamp((now - W.t0) / 900, 0, 1) : 1; if (W && wu >= 1) link.swap = null; else if (W) Object.assign(s, { a: W.a, b: L, m: wu, lift: .55, spread: .7 });
    s.walls = [0, 0, 0, 0]; const put = (i, col) => { s.walls[mod(Math.round(base / 90) + i)] = col; }; put(0, ROOMS.blue); put(1, inScan ? vc : ROOMS.red); put(2, ROOMS.pale); put(3, inScan && t > END - .3 && link.az > 1 ? ROOMS.blue : ROOMS.night);

    // camera
    const small = stage.small, sa = scanArea(), l0 = wu < 1 ? between(fit(W.from, sa), fit(link.front, sa), soft(wu)) : fit(link.front, sa), l1 = fit(link.side, sa), u = seg(t, END - .5, END - .06), za = clamp(link.az, 0, 90) / 90, zs = soft(za), hb = Math.sin(za * Math.PI) * u, lk = { k: Math.exp(mix(Math.log(l0.k), Math.log(l1.k), zs)), cx: mix(l0.cx, l1.cx, zs), cy: mix(l0.cy, l1.cy, zs) }, lm = Math.min(innerWidth * .9 / ((L.wa + L.wb) * .74), sa.max * .66); lk.k *= 1 - hb * (1 - Math.min(1, lm / lk.k));
    let az = 360; if (story) {
      const v0 = fit('REAL', heroArea(0)), v1 = fit('FAKE', heroArea(1)), wm = K.word.wa + K.word.wb, tw = small ? within([.07, .4, .93, .82], 3.7, 2.9) : within(low() ? [.46, .2, .98, .8] : [.05, .3, .94, .87], 5.5, 1.45), fo = within(small ? [-.05, .08, 1.05, .52] : [.3, .06, 1.04, .98], 4.7, 2.2), midv = { k: Math.min(innerWidth * .88 / (wm * .74), H * .42), cx: innerWidth / 2, cy: H * (small ? .36 : .4) };
      const P = [[.3, v0, .5], [1.0, midv, .42], [1.55, v1, .5], [2.3, v1, .5], [3.35, tw, .75], [4.4, tw, .75], [5.3, fo, .9], [6.4, fo, .9], [END - .02, lk, .5]], g = f => curve(t, P.map(p => [p[0], f(p)]));
      s.k = Math.exp(g(p => Math.log(p[1].k))); s.cx = g(p => p[1].cx); s.cy = t >= END - .02 ? lk.cy : g(p => p[1].cy); s.ty = g(p => p[2]); az = curve(t, [[.3, 0], [.62, 5], [1.55, 90], [2.3, 90], [3.35, 172], [4.4, 188], [5.3, 262], [6.4, 278], [END - .02, 360]]);
      s.persp = Math.max(curve(t, [[.3, 0], [.6, .9], [1.15, 1], [1.55, 0], [2.3, 0], [2.8, .5], [4.4, .5], [5.3, .75], [6.4, .75], [END - .02, 0]]), hb); s.el = curve(t, [[.3, 0], [.62, 7], [1.05, 17], [1.55, 0], [2.3, 0], [3.35, 24], [4.4, 27], [5.3, 26], [6.4, 20], [END - .02, 0]]) + hb * 15;
      if (small) { const near = 1 - soft(seg(t, 2.3, 2.9)); s.persp = Math.max(s.persp, .5 * near); s.el = Math.max(s.el, 11 * near); if (near) { const g = tight(), q = soft(seg(t, .3, 1.55)); s.k *= mix(1, mix(g[0][0], g[1][0], q), near); s.cx += mix(g[0][1], g[1][1], q) * near; } }
    } else Object.assign(s, { ...lk, ty: .5, persp: hb, el: hb * 15 });
    s.flat = Math.min(1 - soft(seg(s.persp, 0, .22)), 1 - hb); let extra = link.az * u;
    if (up) { const T = { k: Math.min(sa.width / (small ? 6.2 : 10.8), sa.max / (small ? 3.4 : 2.5)), cx: sa.left + sa.width / 2, cy: sa.top + sa.max * (small ? .62 : .56) }; s.k = Math.exp(mix(Math.log(s.k), Math.log(T.k), up)); s.cx = mix(s.cx, T.cx, up); s.cy = mix(s.cy, T.cy, up); s.ty = mix(s.ty, .72, up); s.persp = Math.max(s.persp, .55 * up); s.el += 15 * up; s.flat = Math.min(s.flat, 1 - up); extra += up * Math.sin((now - Q.t0) / 1300) * 9; s.ext = 7; }
    if (winked && now > winked && t < .3 && !still) { const w = seg(now, winked, winked + 1700); extra += Math.sin(w * Math.PI) * 13; s.persp = Math.max(s.persp, Math.sin(w * Math.PI) * .7); s.flat = Math.min(s.flat, 1 - soft(Math.sin(w * Math.PI))); s.el += Math.sin(w * Math.PI) * 5; if (w >= 1) winked = 0; }
    // A new name goes up, or the block shows for a moment that it has another side.
    const bow = wu < 1 ? Math.sin(wu * Math.PI) : nod && now > nod && !up && !still && t >= END - .015 && link.az < 1 ? Math.sin(seg(now, nod, nod + 1700) * Math.PI) : 0; if (nod && now > nod + 1700) nod = 0;
    if (bow > 0 && link.verdict === 'none') { extra += bow * (wu < 1 ? 9 : 19); s.persp = Math.max(s.persp, bow * .7); s.flat = Math.min(s.flat, 1 - soft(seg(bow, 0, .35))); s.el += bow * 8; s.k *= 1 - bow * .07; s.sa = s.sb = INK; }
    s.az = base + az + extra + (inScan ? 0 : stage.sway * 6 * s.flat); if (!up) s.ext = clamp((L.wa || 4) * .62, 5.6, 8); s.word = null; s.after = after; s.t = t; s.rel = az + extra; seenAz = s.az; return s;
  }
  function after(s) {
    const t = s.t, c = C, back = s.walls[mod(Math.round(s.az / 90))]; if (!c || !c.live) return;
    if (story && row.on()) { if (c.scan._b !== back) { c.scan._b = back; c.scan.style.color = inkOf(back); c.scan.style.setProperty('--back', back); c.scan.style.setProperty('--fg', inkOf(back)); } if (scrollY + 38 >= c.track.offsetHeight && c.over !== back) row.scrolled(c, back); return; }
    tone(c, back); if (!story) return; const rel = s.rel;
    c.walls.forEach((e, i) => { const [a, b] = HOLD[i], over = t > 6.4 && i < 3 ? 99 : rel < a ? rel - a : rel > b ? rel - b : 0; onWall(e, i === 0 && t < .3 ? 0 : over); e.style.opacity = over > 0 ? 1 - seg(over, 9, 17) : 1; });
    if (t > 4.3 && t < 6.5) c.count.textContent = Math.round(seg(t, 5.1, 5.85) * STORY.yes);
    const a = (rel - link.az * seg(t, END - .5, END - .06)) * Math.PI / 180, W = c.walk; W.dot.setAttribute('cx', (Math.sin(a) * 15).toFixed(1)); W.dot.setAttribute('cy', (Math.cos(a) * 15).toFixed(1)); W.classList.toggle('off', t > 6.6); W.style.color = inkOf(s.walls[mod(stage.small ? s.edge.l : s.edge.r)]);
    const on3 = t > 3.2 && t < 4.42; c.labels.classList.toggle('on', on3); if (on3) { tags(); names(c); } const lag = 1 - seg(Math.min(scrollY / U, END) - t, .3, .8), o = lag > .99 ? '' : lag.toFixed(2); if (c.scan.style.opacity !== o) c.scan.style.opacity = o; // after a big jump the scanner waits until the camera has caught up
    if (t > END - .06 && !met) { met = true; on.arrive && on.arrive(); }
  }
  // Names on the towers. The text always clears the towers next to it, and two names never share a spot.
  function names(c) {
    const tops = kit().towers.tops.map(p => stage.S.project(p, c.base - lean())), at = labels.map(([e, i]) => ({ e, x: tops[i][0], y: tops[i][1], w: e.offsetWidth, l: tops[i][0] + e.offsetWidth > innerWidth - 12 })).sort((a, b) => b.x - a.x);
    at.forEach((a, k) => { const n = at[k - 1]; if (n && !a.l && a.x + a.w + 12 > (n.l ? n.x - n.w : n.x) && a.x - a.w > 12) a.l = true; const x0 = a.l ? a.x - a.w - 24 : a.x - 4, x1 = a.l ? a.x + 4 : a.x + a.w + 24, y = Math.min(a.y, ...tops.filter(t => t[0] > x0 && t[0] < x1).map(t => t[1])), pad = Math.round(20 + a.y - y); if (a.e._p !== pad) a.e.style.paddingBottom = (a.e._p = pad) + 'px'; a.e.classList.toggle('left', a.l); a.e.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px) translate(${a.l ? -100 : 0}%,-100%)`; });
  }
  // Browsers without 3D get the same story as four plain panels.
  function plain(c) { if (story) panels(c); flat(); }
  function panels(c) {
    setWord(c.walls[0].querySelector('.hero'), 'REAL', WHITE); let f = c.walls[1].querySelector('.hero'); if (!f) { f = document.createElement('div'); f.className = 'stage hero'; f.dataset.h = '.47'; c.walls[1].prepend(f); } setWord(f, 'FAKE', INK); c.count.textContent = STORY.yes; let b = c.walls[2].querySelector('.flat'); if (!b) { b = document.createElement('div'); b.className = 'flat'; c.walls[2].append(b); } b.replaceChildren(...STORY.x.map(v => { const i = document.createElement('i'); i.style.height = 4 + Math.log2(1 + v) * 15 + '%'; return i; }));
  }
  function bare(c) { row.clear(c); c.walls[1].querySelectorAll('.hero').forEach(e => e.remove()); c.walls[2].querySelectorAll('.flat').forEach(e => e.remove()); c.scan._b = null; ['color', '--back', '--fg', 'opacity'].forEach(k => c.scan.style.removeProperty(k)); }
  function flat() { const c = C; if (!c || !c.spot3) return; const k = link.az > 45 ? 1 : 0, col = k ? VERDICT[link.verdict] || ROOMS.blue : ROOMS.blue; setWord(c.spot3, k ? link.side : link.front, inkOf(col)); c.flatCol = col; if (c.live && scrollY > c.scan.offsetTop - 60 || !story) tint(c, col); c.root.style.backgroundColor = col; c.scan.style.color = inkOf(col); }
  const view = {
    corner: true, flat, barFree: top, top,
    init(root, c) {
      C = c; live = view; met = false; labels = []; const q = s => root.querySelector(s); Object.assign(c, { spot3: q('.spot'), scan: q('.scan'), walls: [...root.querySelectorAll('.wall')], track: q('.track'), hero: q('.hero'), labels: q('.labels'), count: q('.count span'), walk: q('.walk') }); if (c.walk) c.walk.dot = c.walk.querySelector('.dot'); this.lay(c);
      let drag = null; const st = c.spot3, nudge = e => { if (e.pointerType === 'mouse' && !nod && !link.swap && !link.load && link.verdict === 'none') nod = performance.now(); }, down = e => { if (link.load || !stage.S || link.verdict === 'none') return; link.done = null; drag = { x: e.clientX, az: link.az }; stage.setSway(0); st.setPointerCapture(e.pointerId); }, move = e => { if (drag) link.az = clamp(drag.az - (e.clientX - drag.x) * .22, -8, 98); }, up = () => { if (!drag) return; drag = null; const k = link.az > 45 ? 1 : 0; on.face && on.face(k); walk(k * 90, 600); };
      st.addEventListener('pointerenter', nudge); st.addEventListener('pointerdown', down); st.addEventListener('pointermove', move); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); return () => { st.removeEventListener('pointerenter', nudge); st.removeEventListener('pointerdown', down); st.removeEventListener('pointermove', move); st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up); if (live === view) live = null; };
    },
    // One screen of scrolling. Fixed until the window really changes, so a phone's address bar cannot move the story.
    lay(c) { const y = c.hold == null ? scrollY : c.hold, was = c.th, low0 = c.sc; U = innerHeight; if (c.track) { if (row.on()) { row.build(c); panels(c); } else { if (row.up) bare(c); c.track.style.height = END * U + 'px'; } const is = c.th = c.track.offsetHeight; if (c.live && was && was !== is) { scrollTo(0, y > was + low0 ? y + is - was + c.scan.offsetHeight - low0 : y > was ? y + is - was : y / was * is); c.jump = true; } c.sc = c.scan.offsetHeight; } if (c.hero) { if (!stage.S) setWord(c.hero, 'REAL', WHITE); c.hero.style.top = stage.small ? Math.round(middle(c.walls[0]) - c.hero.offsetHeight / 2 - innerHeight * .03) + 'px' : ''; } if (stage.failed) plain(c); shapes = null; labels = []; if (story && c.live && row.on()) row.scrolled(c, ground()); },
    enter(c) { const late = story && c.y > 3 * U; c.base = c.q * 90 - (late || !story ? 360 : 0); tt = story ? c.y / U : END; c.word = story && !late ? 'REAL' : link.az > 45 ? link.side : link.front; c.tint = WHITE; if ((late || !story) && link.az > 45) c.base -= 90; intro = 1; link.done = null; if (link.az !== 0 && link.az !== 90) link.az = link.az > 45 ? 90 : 0; if ((late || !story) && link.az > 45) c.tint = sideInk(link.verdict); },
    rebase(c, dq) { c.base += dq * 90; }, facing: () => seenAz,
    landed(c, first) { if (first) c.jump = true; if (!story) nod = performance.now() + 700; if (stage.failed) plain(c); if (story && row.on()) row.scrolled(c, ground()); },
    shot, ready() { shapes = null; if (!story) nod = performance.now() + 900; if (!stage.still && story) winked = performance.now() + 500; }, motion(c, on2) { if (on2) c.jump = true; }, nogl: plain,
    scrolled(c) { if (story && row.on()) { row.scrolled(c, stage.failed ? c.flatCol || ROOMS.blue : ground()); if (scrollY > c.scan.offsetTop - U * .4 && !met) { met = true; on.arrive && on.arrive(); } } else if (stage.failed) tint(c, c.flatCol || ROOMS.blue); },
    pose(c) { const t = tt, q = Math.round(c.base / 90); if (story && t < .35 && intro >= 1) return { word: 'REAL', tint: WHITE, q }; if (story && t > 1.52 && t < 2.32) return { word: 'FAKE', tint: INK, q: q + 1 }; if (t > END - .03 && !link.load && !link.swap) return link.az < 2 ? { word: link.front, tint: WHITE, q: q + 4 } : link.az > 88 ? { word: link.side, tint: sideInk(link.verdict), q: q + 5 } : null; return null; },
    play() { intro = 0; }, next() { if (row.on()) { scrollTo(0, C.walls[1].offsetTop); return; } const n = STOPS.find(s => s > scrollY / U + .3); scrollTo({ top: Math.ceil((n === undefined ? END : n) * U), behavior: 'smooth' }); }
  };
  return view;
}
