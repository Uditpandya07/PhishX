/* Pages that are still being built. Their word stands there whole and readable; a few rows slip out once and are pushed home again, as if someone was just working on it.
   They never move far enough to make the word hard to read. */
import { stage, clamp } from './stage';

const LONG = 1500;
export function makeSoon() {
  let t0 = 0, from = null, of = null;
  const again = () => { if (stage.still || performance.now() - t0 < LONG) return; t0 = performance.now(); stage.dirty(); };
  return {
    init(root, c) { const e = root.querySelector('[data-stage]'); if (!e) return; e.addEventListener('pointerenter', again); return () => e.removeEventListener('pointerenter', again); },
    landed() { setTimeout(again, 250); },
    idle(s, now, c) {
      if (!t0 || stage.still || !stage.S || c.spin) return; const u = clamp((now - t0) / LONG, 0, 1); if (u >= 1) return;
      if (of !== s.a) { of = s.a; from = stage.S.loose(s.a); } const out = u < .32 ? Math.sin(u / .32 * Math.PI / 2) : Math.pow(1 - (u - .32) / .68, 3); s.b = s.a; s.a = from; s.m = 1 - out * .2; s.lift = s.spin = s.spread = 0;
    }
  };
}
