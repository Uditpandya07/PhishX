/* ENTER, as five revolving doors. Each letter stands on its own pivot.
   They turn one after the other when you arrive. Pass the mouse along them and they give way. Every character you type turns the next one.
   A wrong password only rattles them. The right one leaves them open, and scrolling down opens them too. */
import { stage, clamp, seg, soft } from './stage';
import { WHITE, INK } from '../rooms';

const PULL = 62, DRAG = 12.6; // a door that swings just past its frame once before it rests
export function makeDoors() {
  let C = null, of = null, set = null, door = [], last = 0, lift = 0, wave = 0, next = 0, open = false, over = -1, gap = 0;
  const idle = () => stage.still || !stage.S || !C || !C.live, push = (i, turns = 1) => { const d = door[i]; if (d && !open) d.to += 360 * turns; }, rests = d => Math.abs(d.a - d.to) < 50;
  // Which letter the mouse is on, once the doors have been hung.
  const under = e => { if (!set || !C) return -1; const F = stage.F, x = (e.clientX - F.cx) / F.k; return set.pivot.findIndex((p, i) => Math.abs(x - p) <= set.half[i]); };
  const move = e => { if (idle() || e.pointerType !== 'mouse' || e.buttons) return; const i = under(e); if (i !== over) { over = i; if (i >= 0 && rests(door[i])) push(i, e.movementX < 0 ? 1 : -1); } }, out = () => { over = -1; };
  return {
    upright: true,
    init(root, c) { C = c; const e = root.querySelector('[data-stage]'); if (!e) return; e.addEventListener('pointermove', move); e.addEventListener('pointerleave', out); return () => { e.removeEventListener('pointermove', move); e.removeEventListener('pointerleave', out); }; },
    landed() { open = false; gap = 0; wave = performance.now() + 120; }, ready() { gap = 0; wave = performance.now() + 350; }, motion(c, on) { if (on) wave = performance.now() + 120; else door.forEach(d => { d.a = d.to = d.v = 0; }); },
    // One more character, or one less.
    type(way) { if (idle() || !door.length) return; if (way > 0) push(next++ % door.length, -1); else push(--next < 0 ? next = 0 : next % door.length); },
    rattle() { if (!idle()) door.forEach((d, i) => { d.v += (i % 2 ? -1 : 1) * (330 + 40 * i); }); },
    // The way is free: resolves when the doors stand open.
    pass() { if (idle() || !stage.F.on || !door.length) return Promise.resolve(); open = true; door.forEach((d, i) => { d.to = Math.round(d.to / 360) * 360 - 84; }); return new Promise(r => setTimeout(r, 480)); },
    idle(s, now, c) {
      const dt = clamp((now - last) / 1000, 0, .04); last = now; if (stage.still || !stage.S) return;
      if (of !== c.word + stage.small) { of = c.word + stage.small; set = stage.S.panels(c.word); door = set.pivot.map(() => ({ a: 0, v: 0, to: 0 })); lift = 0; }
      if (wave && now > wave && c.live) { const n = now - wave, k = Math.floor(n / 95); for (; gap <= k && gap < door.length; gap++) push(gap, -1); if (gap >= door.length) { wave = 0; gap = 0; } }
      // Scrolling the word away swings the doors open, the first one first.
      const e = c.stage, top = e ? e.offsetTop + s.k : 300, y = c.live ? scrollY : 0, w = seg(y, 10, Math.max(140, top * .92)), hand = 1 - seg(Math.abs(c.spin || 0), 0, 16); let off = 0;
      for (let q = 0; q < 2; q++) door.forEach(d => { const h = dt / 2; d.v += ((d.to - d.a) * PULL - d.v * DRAG) * h; d.a += d.v * h; });
      const deg = door.map((d, i) => { if (!open && Math.abs(d.a - d.to) < .05 && Math.abs(d.v) < 1) { d.a = d.to = 0; d.v = 0; } const a = (d.a - 88 * soft(seg(w * 1.7 - i * .7 / door.length, 0, 1))) * hand, m = ((a % 360) + 540) % 360 - 180; off = Math.max(off, Math.abs(m), Math.min(90, Math.abs(d.v) * .12) * hand); return a; });
      const goal = soft(clamp(off / 34, 0, 1)); lift += (goal - lift) * (1 - Math.exp(-dt * 9)); if (lift < .004 && goal < .004) { lift = 0; return; }
      const yaw = c.q * 90; Object.assign(s, { a: stage.S.pivoted(set, deg), b: set, m: 0, ya: yaw, yb: yaw, fa: c.tint, sa: c.tint === INK ? WHITE : INK, lift: 0, spin: 0, spread: 0 });
      // The camera steps back just enough to show that the letters are solid. Nothing may cover the words below.
      const t = lift, foot = s.cy + s.k / 2; s.persp = Math.max(s.persp, .72 * t); s.el += 11 * t; s.flat = Math.min(s.flat, 1 - soft(seg(t, 0, .3))); s.k *= 1 - .07 * t; s.ref = .4 + .3 * t; s.cy = Math.min(s.cy, foot + 6 - stage.S.reach({ ...s, ya: yaw }, set.wa, set.wb * .9));
    }
  };
}
