/* Pages you walk through: a new word at every corner. */
import { stage, clamp, mix, seg, soft, glide, mod, flat4, box, pair, measure, setWord, onWall, tease, tint, tone, between, snug } from './stage';
import { makeRow } from './row';
import { ROOMS, INK, WHITE, inkOf } from '../rooms';

const PER = 1.2;
export function makeWalker(steps) {
  const n = steps.length, st = { t: 0, h: 800, e: 0, on: -1 }, col = s => ROOMS[s.room], cols = steps.map(col); let C = null;
  // Without motion: every step is a wall of its own, one below the other, with its word turned a little.
  const row = makeRow({ colors: cols, state(c, j) {
    const A = steps[j], side = cols[j] === ROOMS.night ? ROOMS.blue : A.tint === INK ? WHITE : INK, sh = stage.S.panels(A.word, .5), e = c.walls[j].querySelector('.hero'), m = measure(A.word), k = Math.min(e.offsetWidth / (m.w - m.l - m.r), innerHeight * (stage.small ? .4 : .46)), q = (c.q0 + j) * 90;
    return snug({ a: sh, b: sh, ya: q, yb: q, fa: A.tint, sa: side, fb: A.tint, sb: side, az: q + 17, el: 8, persp: .7, flat: 0, k, cx: innerWidth / 2, cy: stage.small ? between(c.walls[j]) - innerHeight * .03 : e.offsetTop + k / 2, sun: q, ext: clamp(sh.wa * .62, 3.4, 8), walls: flat4(cols[j]) }, e.offsetLeft, e.offsetLeft + e.offsetWidth);
  } }), per = () => row.on() ? 1 : PER, end = () => (n - 1) * per() * st.h;
  // Without 3D: one flat wall at a time.
  const words = c => c.walls.forEach((w, i) => { let e = w.querySelector('.hero'); if (!e) { e = document.createElement('div'); e.className = 'stage hero'; e.dataset.h = '.46'; w.prepend(e); } setWord(e, steps[i].word, steps[i].tint); if (stage.small) e.style.top = Math.round(between(w) - e.offsetHeight / 2 - innerHeight * .03) + 'px'; });
  const flat = (c, i) => { c.walls.forEach((w, j) => { w.style.visibility = i === j ? 'visible' : 'hidden'; }); setWord(c.stage, steps[i].word, steps[i].tint); tint(c, col(steps[i])); mark(i); };
  const mark = m => { if (m === st.on) return; st.on = m; C.root.querySelectorAll('[data-k]').forEach((b, j) => { b.toggleAttribute('data-on', j === m); const p = b.parentNode; if (j === m && p.scrollWidth > p.clientWidth) p.scrollTo({ left: b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2, behavior: stage.still ? 'auto' : 'smooth' }); }); };
  return {
    corner: true, barFree: () => row.on() ? 0 : end(),
    init(root, c) {
      C = c; st.on = -1; c.walls = [...root.querySelectorAll('.wall')]; c.track = root.querySelector('.track'); this.lay(c); if (!stage.S && !row.on()) flat(c, 0);
      const click = e => { const b = e.target.closest('[data-k]'); if (b) scrollTo({ top: +b.dataset.k * per() * st.h, behavior: stage.still || Math.abs(b.dataset.k - st.t) > 2 ? 'auto' : 'smooth' }); }, f = () => { if (!stage.S && c.live && !row.on()) flat(c, Math.round(clamp(scrollY / (PER * st.h), 0, n - 1))); };
      root.addEventListener('click', click); addEventListener('scroll', f, { passive: true }); return () => { root.removeEventListener('click', click); removeEventListener('scroll', f); };
    },
    lay(c) {
      if (!c.track) return; const was = c.th, y = c.hold == null ? scrollY : c.hold, idx = c.root.querySelector('.idx');
      if (row.on()) { row.build(c); words(c); st.h = c.walls[0].offsetHeight || innerHeight; if (idx) idx.style.setProperty('--ih', idx.offsetHeight + 'px'); }
      else { if (row.up) { row.clear(c); c.walls.forEach(w => w.querySelectorAll('.hero').forEach(e => e.remove())); if (idx) idx.style.color = ''; if (!stage.S) flat(c, 0); } st.h = innerHeight; c.track.style.height = end() + innerHeight + 'px'; if (stage.small && c.stage) c.stage.style.top = Math.round(between(c.walls[0]) - c.stage.offsetHeight / 2 - innerHeight * .03) + 'px'; }
      c.th = end(); if (c.live && was && was !== c.th) scrollTo(0, y > was ? y + c.th - was : y / was * c.th); if (c.live) this.scrolled(c);
    },
    scrolled(c) { if (!row.on()) return; const i = Math.max(0, Math.min(n - 1, row.scrolled(c, cols[n - 1]))), idx = c.root.querySelector('.idx'); mark(i); if (idx) idx.style.color = inkOf(cols[Math.min(n - 1, Math.floor((scrollY + innerHeight - 50) / st.h))]); },
    landed(c) { this.scrolled(c); },
    enter(c) { st.t = clamp(c.y / (per() * st.h), 0, n - 1); c.q0 = c.q - Math.round(st.t); const s = steps[Math.round(st.t)]; c.word = s.word; c.tint = s.tint; tone(c, col(s)); },
    rebase(c, dq) { c.q0 += dq; }, facing: c => (c.q0 + st.e) * 90,
    shot(c, now, dt) {
      if (row.on()) { const A = steps[n - 1], sh = pair(A.word, A.word), q = (c.q0 + n - 1) * 90; st.e = st.t = n - 1; return { a: sh, b: sh, ya: q, yb: q, fa: A.tint, sa: A.tint, fb: A.tint, sb: A.tint, az: q, k: 1, cx: 0, cy: -1e5, flat: 1, sun: q, ext: 4, walls: flat4(cols[n - 1]), word: null }; }
      const y = c.live ? scrollY : c.y, still = stage.still, small = stage.small, goal = clamp(y / (PER * st.h), 0, n - 1); if (still) st.t = Math.round(goal); else if (!c.live) st.t = goal; else { st.t += (goal - st.t) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - st.t) < .0004) st.t = goal; }
      const i = Math.min(n - 2, Math.floor(st.t)), f = seg(st.t - i, .24, .98), e = glide(f), b = soft(seg(f, 0, .2)) * (1 - soft(seg(f, .8, 1))), h = Math.sin(e * Math.PI), A = steps[i], B = steps[i + 1], q = c.q0 + i, sh = pair(A.word, B.word), a = box(c, c.stage), max = innerHeight * (small ? .4 : .46), up = Math.max(0, y - end()), top = Math.max(92, innerHeight * .115);
      const fit = (w, j) => { const m = measure(w), k = Math.min(a.width / (m.w - m.l - m.r), max); return { k, cx: a.left + (m.w / 2 - m.l) * k, cy: (small ? between(c.walls[j]) - innerHeight * .03 : top + k / 2) - up }; }, P = fit(A.word, i), Q = fit(B.word, i + 1); let k = Math.exp(mix(Math.log(P.k), Math.log(Q.k), e)); k *= 1 - h * (1 - Math.min(1, innerWidth * .94 / ((sh.wa + sh.wb) * .74) / k));
      const s = { a: sh, b: sh, m: 0, lift: 0, ya: q * 90, yb: q * 90, fa: A.tint, sa: B.tint, fb: A.tint, sb: B.tint, az: (q + e) * 90 + stage.sway * 6 * (1 - b), el: h * 13, persp: b, k, cx: mix(mix(P.cx, Q.cx, e), innerWidth / 2, h * .6), cy: mix(P.cy, Q.cy, e), flat: 1 - b, sun: (q + e) * 90, ext: clamp((sh.wa + sh.wb) * .36, 3.4, 8), walls: flat4(col(A)), word: null };
      s.walls[mod(q + 1)] = col(B); if (e >= 1) s.walls = flat4(col(B)); st.e = i + e; const shade = col(e > .5 ? B : A);
      if (c.next && c.live && !still) { const L = steps[n - 1]; tease(c, s, L.word, L.tint, c.q0 + n - 1, col(L)); }
      s.after = () => { if (!c.live) return; const g = st.e; c.walls.forEach((w, j) => onWall(w, (g - j) * 90)); tone(c, shade); mark(Math.round(g)); }; return s;
    },
    pose(c, F) { if (F && F.peek) { const L = steps[n - 1]; return { word: L.word, tint: L.tint, q: c.q0 + n - 1 }; } const g = st.e, j = Math.round(g); return Math.abs(g - j) < .015 ? { word: steps[j].word, tint: steps[j].tint, q: c.q0 + j } : null; }
  };
}
export const inkClass = room => inkOf(ROOMS[room]) === '#ffffff' ? '' : ' ink';
