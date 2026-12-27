/* One sculpture, seen from every side.
   Two words are cut through the same block: one along the front view, one along the side view. The block is stored as
   thin slabs, and the same slabs later stack up as towers, trees, a skyline or the next page's words.
   Plain WebGL2, no library: 8,000 boxes, one shadow, one mirror image in the floor. */
export function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  const N = 8000, RAD = Math.PI / 180, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), quint = t => t * t * t * (t * (t * 6 - 15) + 10);

  /* ---------- letters to slabs ---------- */
  let narrow = false, serial = 0; const inks = {}, pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  // How far the ink of a letter really reaches above the capitals and below the line, read off the drawn letter itself.
  function ink(ch, face, cap) {
    const key = (narrow ? 'n' : 'w') + ch; if (inks[key]) return inks[key]; const c = pen.canvas, K = 600, w = c.width = K * 2, h = c.height = K * 1.3; pen.font = face(K / cap); pen.fillStyle = '#fff'; pen.fillText(ch, 40, K * 1.15);
    const d = pen.getImageData(0, 0, w, h).data, row = y => { let m = 0; for (let x = 3 + y * w * 4, e = x + w * 4; x < e; x += 4) if (d[x] > m) m = d[x]; return m / 255; }; let a = 0, b = h - 1; while (a < b && row(a) < .02) a++; while (b > a && row(b) < .02) b--;
    const v = [(K * 1.15 - a - 1 + row(a)) / K, (b + row(b) - K * 1.15) / K]; if (document.fonts.check('900 20px Archivo')) inks[key] = v; return v;
  }
  function glyphs(word, rows) {
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), face = px => `900 ${narrow ? 'extra-condensed' : 'expanded'} ${px}px Archivo, "Arial Black", Impact, sans-serif`;
    g.font = face(200); const cap = g.measureText('H').actualBoundingBoxAscent / 200, px = rows / cap, pad = Math.ceil(rows * .025), H = rows + pad * 2, out = []; let x = 0;
    for (const ch of word) {
      g.font = face(200); const q = g.measureText(ch), adv = q.width / 200 * px, m = Math.ceil(rows * .06), w = Math.ceil(adv) + m * 2; c.width = w; c.height = H; g.font = face(px); g.fillStyle = '#fff';
      // Round letters reach a little past flat ones. Here they are fitted between floor and cap height, so both words have exactly the same rows to share.
      const [hi, lo] = ink(ch, face, cap), up = hi > .97 ? hi : 1, dn = Math.max(0, lo), sy = 1 / (up + dn); g.setTransform(1, 0, 0, sy, m, rows + pad - dn * sy * rows); g.fillText(ch, 0, 0);
      const d = g.getImageData(0, 0, w, H).data, R = [];
            // Where an edge crosses a row, to a fraction of a pixel: covered area for steep edges, the halfway point for gentle curves.
      const al = new Float32Array(w + 2), edge = (j, d) => {
        const slope = al[j] - al[j + d]; if (slope < .03) return clamp((al[j] - .5) / Math.max(slope, .001), 0, 1);
        let q = j, m = j + d, sum = 0; while (al[q] < .996 && al[q - d] - al[q] >= .012) q -= d; while (al[m] > 0 && al[m] - al[m + d] >= .012) m += d;
        const thin = al[q] < .996 && al[q - d] < al[q] - .012, notch = al[m] > 0 && al[m + d] > al[m] + .012, top = thin ? 1 : al[q], low = notch ? 0 : al[m]; for (let k = q + d; k !== m + d; k += d) sum += (al[k] - low) / (top - low) * (notch && k === m ? .5 : 1);
        return (q - j) * d + (thin ? al[q] / 2 : .5) + sum;
      };
      for (let r = 0; r < H; r++) { const iv = []; for (let i = 0; i < w; i++) al[i + 1] = d[(r * w + i) * 4 + 3] / 255; for (let i = 1; i <= w; i++) { if (al[i] <= .5) continue; let j = i; while (al[j + 1] > .5) j++; const s = i - .5 - edge(i, -1), e = j - .5 + edge(j, 1); if (e - s > .8) iv.push([(s - m) / rows, (e - m) / rows]); i = j; } R.push(iv); }
      // Soft edges can lose a letter its first or last row or two. Fill them, or the other word's rows there would have nothing to hang on.
      for (let r = 0; r < H; r++) if (r < pad || r >= pad + rows) R[r] = []; const near = Math.ceil(rows * .02); for (const [a, d] of [[pad, 1], [pad + rows - 1, -1]]) { let r = a, k = 0; while (k <= near && !R[r].length) { r += d; k++; } if (k && k <= near) for (; k > 0; k--) R[a + d * (k - 1)] = R[r].map(v => [...v]); }
      R[pad + rows - 1] = R[pad + rows - 1].map(v => tip(v, R[pad + rows - 2]));
      for (let r = pad + 1; r < pad + rows - 1; r++) for (let k = 0; k + 1 < R[r].length; k++) { const G = [R[r][k][1], R[r][k + 1][0]]; if (R[r + 1].some(q => q[0] <= G[0] && q[1] >= G[1])) { const t = tip(G, holes(R[r - 1])); R[r][k][1] = t[0]; R[r][k + 1][0] = t[1]; } }
      out.push({ x, w: adv / rows, rows: R }); x += adv / rows + .035;
    }
    return { letters: out, width: x - .035, H, pad, rows };
  }
  // p: x, y, z, turn. s: width, height, depth, colour code (-1 word, -2 tree, otherwise id * 8 + palette slot).
  // g: how far the upper edges lean (left, right, back, front), so stacked slabs join into one smooth surface.
  const blank = () => ({ id: ++serial, p: new Float32Array(N * 4), s: new Float32Array(N * 4), g: new Float32Array(N * 4), n: 0 });
  // The last row of a curve, carried on to where the curve closes.
  const tip = (v, next) => { const n = (next || []).filter(q => q[1] > v[0] && q[0] < v[1]); if (!n.length) return [...v]; const m = (v[1] - v[0]) * .42, a = clamp((v[0] - n[0][0]) * 1.3, -m, m), b = clamp((n[n.length - 1][1] - v[1]) * 1.3, -m, m); return [v[0] + a, v[1] - b]; };
  const holes = row => (row || []).slice(1).map((v, i) => [row[i][1], v[0]]);
  // Where the edges of one stretch of a letter go in the row above. A sudden jump is a real step and stays one.
  function lean(rows, r, k) {
    const v = rows[r][k], above = r ? rows[r - 1] : [], below = rows[r + 1] || []; if (!above.length) { const t = tip(v, below); return [t[0] - v[0], t[1] - v[1]]; }
    const hit = above.filter(q => q[1] > v[0] && q[0] < v[1]); if (!hit.length) return [0, 0]; const under = below.filter(q => q[1] > v[0] && q[0] < v[1]), covers = (row, h) => row.some(q => q[0] <= h[0] && q[1] >= h[1]), hole = [k ? [rows[r][k - 1][1], v[0]] : null, rows[r][k + 1] ? [v[1], rows[r][k + 1][0]] : null];
    return [hit[0][0] - v[0], hit[hit.length - 1][1] - v[1]].map((d, e) => { const h = hole[e]; if (h && covers(above, h)) { const t = tip(h, holes(below)); return e ? t[0] - h[0] : t[1] - h[1]; } 
      // Near the top of a curve the steps get long, but the next one is long too. A corner is one long step and then none.
      const next = !under.length ? 0 : e ? v[1] - under[under.length - 1][1] : v[0] - under[0][0], open = !below.length || h && covers(below, h) || next * d > 0 && Math.abs(next) > .3 * Math.abs(d); return Math.abs(d) < (open ? 80 : 18) / rows.length ? d : 0; });
  }
  // front reads left to right from +z, side reads left to right from +x.
  function sculpt(front, side, seed = 5, order) {
    const na = front.length, nb = side.length, n = Math.max(na, nb); let rows = clamp(Math.floor(N / (n * 2.1)), 46, 400), st;
    for (let tries = 0; tries < 6; tries++) {
      const A = glyphs(front, rows), B = glyphs(side, rows), box = [], r0 = rng(seed), la = A.letters, lb = B.letters;
      let perm = order; if (!perm) { perm = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r0() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; } }
      const ca = la.map(l => l.rows.map(v => v.map(() => 0))), cb = lb.map(l => l.rows.map(v => v.map(() => 0)));
      const add = (i, j, r, ka, kb) => { const a = la[i].rows[r][ka], b = lb[j].rows[r][kb]; ca[i][r][ka] = cb[j][r][kb] = 1; box.push([la[i].x + (a[0] + a[1]) / 2 - A.width / 2, (rows + A.pad - r - .5) / rows, -(lb[j].x + (b[0] + b[1]) / 2 - B.width / 2), a[1] - a[0], 1.01 / rows, b[1] - b[0], ...lean(la[i].rows, r, ka), ...lean(lb[j].rows, r, kb)]); };
      for (let k = 0; k < n; k++) { const i = k % na, j = perm[k] % nb; for (let r = 0; r < A.H; r++) la[i].rows[r].forEach((_, ka) => lb[j].rows[r].forEach((_, kb) => add(i, j, r, ka, kb))); }
      // Anything one view still misses is hung behind a letter that is already there.
      const donate = (La, Ca, Lb, put) => La.forEach((l, i) => { let keep = -1; for (let r = 0; r < A.H; r++) l.rows[r].forEach((_, k) => { if (Ca[i][r][k]) return; if (keep < 0 || !Lb[keep].rows[r].length) { const ok = Lb.map((q, j) => j).filter(j => Lb[j].rows[r].length); if (!ok.length) return; keep = ok[Math.floor(r0() * ok.length)]; } put(i, keep, r, k); }); });
      donate(la, ca, lb, (i, j, r, k) => add(i, j, r, k, 0)); donate(lb, cb, la, (j, i, r, k) => add(i, j, r, 0, k));
      if (box.length > N) { rows = Math.floor(rows * N / box.length * .97); continue; }
      st = blank(); st.n = box.length; st.wa = A.width; st.wb = B.width;
      for (let q = 0; q < N; q++) { const b = box[q % box.length]; st.p.set([b[0], b[1], b[2], 0], q * 4); st.s.set(q < box.length ? [b[3], b[4], b[5], -1] : [0, 0, 0, -1], q * 4); if (q < box.length) st.g.set([b[6], b[7], -b[9], -b[8]], q * 4); }
      break;
    }
    return st;
  }
  // The same word with its rows pulled far out to both sides: the opening shot.
  function pulled(st) { const o = blank(), r = rng(9); for (let i = 0; i < N; i++) { const y = st.p[i * 4 + 1], d = (Math.sin(y * 37) > 0 ? 1 : -1) * (7 + 7 * r()); o.p.set([st.p[i * 4] + d, y, st.p[i * 4 + 2], 0], i * 4); o.s.set([st.s[i * 4] * 3, st.s[i * 4 + 1], st.s[i * 4 + 2], -1], i * 4); } o.wa = st.wa; o.wb = st.wb; return o; }
  // The same word, bands of rows not pushed home yet: something still being built.
  function loose(st) { const o = blank(), f = Math.min(1, st.wa / 5.2); for (let i = 0; i < N; i++) { const y = st.p[i * 4 + 1], b = Math.floor(y * 13), d = (Math.sin(b * 12.99) * .5 + Math.sin(b * 4.7) * .3) * f; o.p.set([st.p[i * 4] + d, y, st.p[i * 4 + 2] + d * .6, 0], i * 4); o.s.set(st.s.subarray(i * 4, i * 4 + 4), i * 4); o.g.set(st.g.subarray(i * 4, i * 4 + 4), i * 4); } o.wa = st.wa; o.wb = st.wb; return o; }
  // One word whose letters are separate panels, each standing on its own pivot. Seen from the front it covers exactly what the sculpture covers.
  function panels(word, deep = .2) {
    let rows = clamp(Math.floor(N / (word.length * 2.1)), 46, 400), A, n; for (let k = 0; k < 6; k++) { A = glyphs(word, rows); n = A.letters.reduce((s, l) => s + l.rows.reduce((t, r) => t + r.length, 0), 0); if (n <= N) break; rows = Math.floor(rows * N / n * .97); }
    const st = blank(), of = new Uint8Array(N), pivot = [], half = []; let q = 0;
    A.letters.forEach((l, i) => { let a = 9, b = -9; l.rows.forEach(r => r.forEach(v => { a = Math.min(a, v[0]); b = Math.max(b, v[1]); })); const mid = (a + b) / 2, x0 = l.x - A.width / 2; pivot.push(x0 + mid); half.push((b - a) / 2);
      l.rows.forEach((row, r) => row.forEach((v, k) => { if (q >= N) return; st.p.set([x0 + (v[0] + v[1]) / 2, (rows + A.pad - r - .5) / rows, 0, 0], q * 4); st.s.set([v[1] - v[0], 1.01 / rows, deep, -1], q * 4); st.g.set([...lean(l.rows, r, k), 0, 0], q * 4); of[q++] = i; })); });
    for (let i = q; i < N; i++) { const j = i % q; st.p.set(st.p.subarray(j * 4, j * 4 + 4), i * 4); st.s[i * 4 + 3] = -1; of[i] = of[j]; }
    st.wa = A.width; st.wb = 2 * Math.max(...half); st.pivot = pivot; st.half = half; st.of = of; return st;
  }
  // Those panels turned by their own angles. Two copies take turns, so the graphics card always notices the change.
  function pivoted(st, deg) {
    const o = (st.two || (st.two = [0, 1].map(() => ({ ...st, id: ++serial, p: new Float32Array(st.p) }))))[st.k = st.k ? 0 : 1], co = deg.map(d => Math.cos(d * RAD)), si = deg.map(d => Math.sin(d * RAD)); o._i = 0;
    for (let i = 0; i < N; i++) { const l = st.of[i], j = i * 4, d = st.p[j] - st.pivot[l]; o.p[j] = st.pivot[l] + co[l] * d; o.p[j + 2] = -si[l] * d; o.p[j + 3] = deg[l] * RAD; } return o;
  }
  // 22 measurements as 22 towers of tiles, tall for a large value.
  function towers(vals, slot = 4) {
    const st = blank(), gap = .46, tile = .108, h = vals.map(v => .1 + Math.log2(1 + v) * .36), lay = .034, list = []; st.tops = [];
    h.forEach((H, t) => { const cx = (t - 10.5) * gap, n = Math.max(2, Math.round(H / lay)); st.tops.push([cx, n * lay + .1, 0]); for (let k = 0; k < n; k++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) list.push([cx + a * (tile + .012), k * lay + lay * .5, b * (tile + .012), t]); });
    for (let i = 0; i < N; i++) { const f = Math.floor(i / N * list.length), q = list[f], first = !i || f !== Math.floor((i - 1) / N * list.length); st.p.set([q[0], q[1], q[2], 0], i * 4); st.s.set(first ? [tile, lay * .66, tile, q[3] * 8 + slot] : [0, 0, 0, q[3] * 8 + slot], i * 4); } return st;
  }
  // Checked links as a street of buildings: tall is risky, and the risky ones twist.
  function skyline(list, W = 10.4) {
    const st = blank(), n = Math.max(1, list.length), gap = W / Math.max(n, 14), w = gap * .7, per = Math.floor(N / n), L = Math.min(per, 90); st.tops = [];
    for (let i = 0; i < N; i++) st.s[i * 4 + 3] = 3;
    list.forEach((b, t) => { const x = (t - (n - 1) / 2) * gap, H = b.on === false ? .02 : .06 + b.h * 2.5, tw = b.on === false ? 0 : b.twist || 0; st.tops.push([x, H, 0]);
      for (let k = 0; k < per; k++) { const i = t * per + k; if (k >= L) { st.p.set([x, .01, 0, 0], i * 4); continue; } const u = (k + .5) / L, s = w * (1 - (tw ? .26 * u : 0)); st.p.set([x, u * H, 0, (u - .5) * tw + (tw ? .4 : 0)], i * 4); st.s.set([s, H / L * (H > .5 ? .8 : 1.02), s, t * 8 + (b.on === false ? 3 : b.c)], i * 4); } });
    st.gap = gap; st.W = W; return st;
  }
  // 50 trees of stacked, slowly turning plates.
  function forest() {
    const st = blank(), r = rng(21), spots = []; let guard = 0; while (spots.length < 50 && guard++ < 20000) { const a = r() * 6.283, d = Math.sqrt(r()) * 4.3, x = Math.cos(a) * d, z = Math.sin(a) * d; if (spots.every(s => Math.hypot(s[0] - x, s[1] - z) > (guard < 9000 ? .82 : .68))) spots.push([x, z, 1.05 + r() * 1.35, r() * 6]); }
    const per = N / 50, L = per / 4;
    for (let t = 0; t < 50; t++) { const [x, z, H, o] = spots[t] || [0, 0, 1, 0]; for (let k = 0; k < L; k++) for (let q = 0; q < 4; q++) { const i = t * per + k * 4 + q, u = k / (L - 1), trunk = u < .14, w = trunk ? .035 : .3 * H * .62 * Math.pow(1 - (u - .14) / .88, .82) * (.8 + .2 * Math.sin(u * 46)) + .012, a = o + u * 2.6, sx = q & 1 ? .5 : -.5, sz = q & 2 ? .5 : -.5, g = w + (trunk ? 0 : .012); st.p.set([x + (sx * Math.cos(a) + sz * Math.sin(a)) * g, u * H + .01, z + (-sx * Math.sin(a) + sz * Math.cos(a)) * g, a], i * 4); st.s.set([w, H / L * .52, w, -2], i * 4); } }
    return st;
  }

  /* ---------- the state every shader reads ---------- */
  const rnd = new Float32Array(N * 4), tree = new Float32Array(N);
  { const r = rng(3), ord = [...Array(50).keys()]; for (let i = 49; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } for (let i = 0; i < N; i++) { rnd.set([r(), r(), r(), r()], i * 4); tree[i] = ord[Math.floor(i / N * 50)]; } }
  const cc = {}, C = h => cc[h] || (cc[h] = (n => [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255])(parseInt(h.slice(1), 16)));
  // What a slab can be painted with, by number: safe, suspicious, phishing, filtered out, blue, white.
  const PAL = ['#95f841', '#ffb31f', '#ff4a26', '#4a4d68', '#1b45f0', '#ffffff'];
  const L0 = (v => { const n = Math.hypot(...v); return v.map(x => x / n); })([.42, .8, .5]);
  const U = { uM: 0, uLift: 1, uSpin: 1, uSpread: 1, uMir: 1, uTop: 1, uY: [0, 0], uW0: C('#1b45f0'), uW1: C('#ff4a26'), uW2: C('#dfe6f1'), uW3: C('#0e1021'), uFA: C('#ffffff'), uSA: C('#0c0a14'), uFB: C('#ffffff'), uSB: C('#0c0a14'), uQA: C('#ffffff'), uQB: C('#ffffff'), uPal: new Float32Array(PAL.flatMap(C)), uPick: -1, uVote: -1, uFlat: 1, uRef: 1, uL: [...L0], uSun: null, uLM: new Float32Array(16), uE: 4, uRes: [1, 1], uIP: new Float32Array(16), uCam: [0, 0, 0], uDark: .62, viewMatrix: new Float32Array(16), projectionMatrix: new Float32Array(16) };
  // Height of a shape. Its top slabs leave first, so one thing is taken down while the next is stacked up.
  const tall = a => { if (a.h) return a.h; let h = .2; for (let i = 0; i < N; i++) if (a.s[i * 4]) h = Math.max(h, a.p[i * 4 + 1]); return a.h = h; }, ORD = .74, wait = (a, i) => mix(rnd[i * 4], 1 - clamp(a.p[i * 4 + 1] / tall(a), 0, 1), ORD);
  let pair = [null, null], buf = null, prog = null, box = null, quad = null, fbo = null, depthTex = null, lost = false; const SM = 2048;
  const put = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
  function use(a, b) {
    if (pair[0] !== a) { pair[0] = a; U.uTop = tall(a); put(buf.a0, a.p); put(buf.s0, a.s); put(buf.g0, a.g); }
    if (pair[1] !== b) { pair[1] = b; put(buf.a1, b.p); put(buf.s1, b.s); put(buf.g1, b.g); }
  }
  // Where every slab is right now, as a shape of its own. Lets a new move start from the middle of an old one.
  function snap() {
    const o = blank(), [A, B] = pair, m = U.uM, [ya, yb] = U.uY, ca = Math.cos(ya), sa = Math.sin(ya), cb = Math.cos(yb), sb = Math.sin(yb), L = U.uLift, P = U.uSpread, Z = U.uSpin;
    for (let i = 0; i < N; i++) { const j = i * 4, t = quint(clamp(m * 1.7 - wait(A, i) * .7, 0, 1)), k = Math.sin(t * Math.PI), ax = A.p[j], az = A.p[j + 2], bx = B.p[j], bz = B.p[j + 2];
      o.p[j] = mix(ca * ax + sa * az, cb * bx + sb * bz, t) + k * (rnd[j + 1] - .5) * P; o.p[j + 1] = mix(A.p[j + 1], B.p[j + 1], t) + k * L * (.25 + rnd[j + 2]); o.p[j + 2] = mix(ca * az - sa * ax, cb * bz - sb * bx, t) + k * (rnd[j + 3] - .5) * P; o.p[j + 3] = mix(A.p[j + 3] + ya, B.p[j + 3] + yb, t);
      for (let q = 0; q < 3; q++) o.s[j + q] = mix(A.s[j + q], B.s[j + q], t) * (q === 1 ? 1 : 1 - .6 * k * Z); for (let q = 0; q < 4; q++) o.g[j + q] = mix(A.g[j + q], B.g[j + q], t) * (1 - k * Z); o.s[j + 3] = t > .5 ? B.s[j + 3] : A.s[j + 3]; }
    return o;
  }

  /* ---------- shaders ---------- */
  const VERT = `attribute vec4 a0,a1,s0,s1,g0,g1,rnd; attribute float tree; uniform float uM,uLift,uSpin,uSpread,uMir,uTop,uFlat; uniform vec2 uY; varying vec3 vP,vN,vO; varying float vT,vM,vE; varying vec2 vK;
  mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void place(){ float t=clamp(uM*1.7-mix(rnd.x,1.-clamp(a0.y/uTop,0.,1.),.74)*.7,0.,1.); t=t*t*t*(t*(t*6.-15.)+10.); float k=sin(t*3.14159265); vec3 pa=a0.xyz,pb=a1.xyz; pa.xz=R(-uY.x)*pa.xz; pb.xz=R(-uY.y)*pb.xz; vec3 p=mix(pa,pb,t),z=mix(s0.xyz,s1.xyz,t); z.xz*=1.-.6*k*uSpin; z.y*=1.+.4*uFlat*(1.-k); vec3 q=position*z,n=normal; vec4 g=mix(g0,g1,t)*(1.-k*uSpin); if(position.y>0.){q.x+=position.x>0.?g.y:g.x;q.z+=position.z>0.?g.w:g.z;} float h=max(z.y,1e-5); if(abs(n.x)>.5)n.y=n.x>0.?-g.y/h:g.x/h; else if(abs(n.z)>.5)n.y=n.z>0.?-g.w/h:g.z/h; n=normalize(n); if(normal.y>.5)q.xz-=sign(position.xz)*min(vec2(.0009),z.xz*.2); float y=mix(a0.w+uY.x,a1.w+uY.y,t); q.xz=R(-y)*q.xz; n.xz=R(-y)*n.xz;
    float w=k*uSpin*(rnd.y-.5)*.9,v=k*uSpin*(rnd.z-.5)*.9; q.xy=R(w)*q.xy; n.xy=R(w)*n.xy; q.yz=R(v)*q.yz; n.yz=R(v)*n.yz; p+=k*vec3((rnd.y-.5)*uSpread,uLift*(.25+rnd.z),(rnd.w-.5)*uSpread); vP=(p+q)*vec3(1.,uMir,1.); vN=n*vec3(1.,uMir,1.); vO=normal; vT=tree; vE=k*uSpin; vM=smoothstep(.3,.7,t); vK=vec2(s0.w,s1.w); }`;
  const WALL = `uniform vec3 uW0,uW1,uW2,uW3,uCam; uniform vec2 uRes; vec3 wall(vec3 d){ float a=atan(-d.x,-d.z)/1.57079633, e=max(fwidth(a),1e-5); if(e>.5)e=.002; vec3 c=uW0; c=mix(c,uW1,smoothstep(.5-e,.5+e,a)); c=mix(c,uW2,smoothstep(1.5-e,1.5+e,a)); c=mix(c,uW3,smoothstep(-.5+e,-.5-e,a)); c=mix(c,uW2,smoothstep(-1.5+e,-1.5-e,a)); vec2 q=gl_FragCoord.xy/uRes-vec2(.5,.46); q.x*=.8; float l=dot(c,vec3(.3,.59,.11)); return c*(1.05-.42*dot(q,q)*(1.2-l))+(1.-l)*.035*exp(-dot(q,q)*7.); }`;
  // Tops of slabs take the colour of the room, so the two words stay clean and the steps between rows stay quiet.
  const SKIN = `varying vec2 vK; varying float vT,vM,vE; uniform vec3 uFA,uSA,uFB,uSB,uQA,uQB,uPal[6]; uniform float uVote,uPick,uFlat; vec3 skin(float k,vec3 F,vec3 S,vec3 Q,vec3 o,vec3 w){ if(k<-1.5)return mix(vec3(1.),vec3(1.,.2,.09),smoothstep(vT-.4,vT+.4,uVote))*(o.y>.5?1.:.9); if(k<-.5)return mix(o.z>.5?F:(o.x>.5?S:mix(w,F,.16+.6*vE)),Q,uFlat); float id=floor((k+.01)/8.); vec3 p=uPal[int(k-id*8.+.5)]; if(uPick>-.5&&abs(id-uPick)>.5)p=mix(p,w,.66); return p*(o.y>.5?1.:(o.x>.5?.84:.95)); }`;
  const SHADE = `uniform sampler2D tSh; uniform mat4 uLM; uniform float uE; uniform vec3 uSun; float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));} vec2 vog(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return r*vec2(cos(t),sin(t));}
  float shadow(vec3 p,vec3 n){ vec3 s=(uLM*vec4(p+n*(.018+.06*(1.-max(dot(n,uSun),0.))),1.)).xyz*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.; float a=ign(gl_FragCoord.xy)*6.2832,zb=0.,nb=0.,sr=.5/uE,b=.0007; vec2 g=2.*uE*uE*vec2(dot(vec3(uLM[0][0],uLM[1][0],uLM[2][0]),n),dot(vec3(uLM[0][1],uLM[1][1],uLM[2][1]),n))/(max(dot(n,uSun),.2)*39.9); for(int i=0;i<9;i++){vec2 o=vog(i,9.,a)*sr;float d=texture2D(tSh,s.xy+o).r-dot(o,g);if(d<s.z-b*(1.+3.*length(o)/sr)){zb+=d;nb+=1.;}} if(nb<.5)return 1.; float pen=clamp((s.z-zb/nb)*40.*.2/uE,.0009,sr),v=0.; for(int i=0;i<18;i++){vec2 o=vog(i,18.,a)*pen;v+=step(s.z-b*(1.+3.*length(o)/sr),texture2D(tSh,s.xy+o).r-dot(o,g));} return v/18.; }`;
  const HV = '#version 300 es\n#define attribute in\n#define varying out\nprecision highp float;precision highp int;uniform mat4 projectionMatrix,viewMatrix;in vec3 position,normal;\n', HF = '#version 300 es\n#define varying in\n#define texture2D texture\n#define gl_FragColor outColor\nprecision highp float;precision highp int;precision highp sampler2D;out vec4 outColor;\n';
  const GO = 'void main(){place();gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', NAMES = ['position', 'normal', 'a0', 's0', 'g0', 'a1', 's1', 'g1', 'rnd', 'tree'];
  function make(vs, fs) {
    const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, HV + vs], [gl.FRAGMENT_SHADER, HF + fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    NAMES.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const list = []; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i); list.push([u.name.replace('[0]', ''), gl.getUniformLocation(p, u.name), u.type]); } return { p, list };
  }
  function bind(q, own) {
    gl.useProgram(q.p); for (const [n, at, type] of q.list) { const v = own && n in own ? own[n] : U[n]; if (type === gl.FLOAT) gl.uniform1f(at, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v); else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, v); else gl.uniform1i(at, 0); }
  }
  // Everything that lives on the graphics card. Runs again if the browser takes the card away and gives it back.
  function build() {
    prog = {
      body: make(VERT + GO, `varying vec3 vP,vN,vO; uniform vec3 uL; ${WALL} ${SKIN} ${SHADE}
    void main(){ vec3 n=normalize(vN),o=abs(vO),w=wall(normalize(vP-uCam)); float sh=shadow(vP,n),nl=dot(n,uL),lit=sh*smoothstep(-.02,.3,nl),ao=mix(.7,1.,smoothstep(0.,.3,vP.y)); vec3 c=mix(skin(vK.x,uFA,uSA,uQA,o,w),skin(vK.y,uFB,uSB,uQB,o,w),vM); float dark=1.-smoothstep(.04,.4,dot(c,vec3(.3,.59,.11)));
      vec3 s=c*mix(mix(vec3(.5),w*.72+.12,.55),vec3(1.),lit)*ao; s+=dark*w*(.04+.13*lit)*ao; gl_FragColor=vec4(mix(s,c,uFlat),1.); }`),
      mirror: make(VERT + GO, `varying vec3 vP,vN,vO; uniform float uRef; ${WALL} ${SKIN} void main(){ if(vP.y>0.)discard; vec3 o=abs(vO),w=wall(normalize(vP-uCam)),c=mix(skin(vK.x,uFA,uSA,uQA,o,w),skin(vK.y,uFB,uSB,uQB,o,w),vM); gl_FragColor=vec4(mix(w,c,.22*uRef*exp(vP.y*2.4)*(1.-uFlat)),1.); }`),
      depth: make(VERT + GO, 'void main(){gl_FragColor=vec4(1.);}'),
      floor: make('varying vec3 vP;void main(){vP=vec3(position.x*30.,0.,-position.y*30.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', `varying vec3 vP; uniform float uFlat,uDark; ${SHADE} void main(){ float s=(1.-shadow(vP,vec3(0.,1.,0.)))*(1.-smoothstep(5.,11.,length(vP.xz))); gl_FragColor=vec4(mix(vec3(1.),vec3(.3,.3,.42),s*uDark*(1.-uFlat*.9)),1.); }`),
      back: make('varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,1.,1.);}', `varying vec2 q; uniform mat4 uIP; ${WALL} void main(){ vec4 a=uIP*vec4(q,1.,1.),b=uIP*vec4(q,-1.,1.); gl_FragColor=vec4(wall(normalize(a.xyz/a.w-b.xyz/b.w)),1.); }`)
    };
    const at = (i, n, d, each) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, each && i < 8 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); if (each) gl.vertexAttribDivisor(i, 1); return b; };
    const P = [], Q = [], I = []; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const n = [0, 0, 0], u = [0, 0, 0], v = [0, 0, 0], k = P.length / 3; n[a] = s; u[(a + 1) % 3] = s; v[(a + 2) % 3] = 1; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let i = 0; i < 3; i++) { P.push((n[i] + u[i] * x + v[i] * y) / 2); Q.push(n[i]); } } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    box = gl.createVertexArray(); gl.bindVertexArray(box); at(0, 3, new Float32Array(P)); at(1, 3, new Float32Array(Q)); buf = {}; NAMES.slice(2, 8).forEach((n, i) => buf[n] = at(i + 2, 4, N * 16, true)); at(8, 4, rnd, true); at(9, 1, tree, true); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    quad = gl.createVertexArray(); gl.bindVertexArray(quad); at(0, 3, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])); gl.bindVertexArray(null);
    depthTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, depthTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.depthFunc(gl.LEQUAL); pair = [null, null];
  }

  /* ---------- camera ---------- */
  const mul = (o, a, b) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  // View matrix from an eye point to a target, and the way back.
  function look(out, e, t, inv) {
    let z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], n = Math.hypot(...z); z = z.map(v => v / n); let x = [z[2], 0, -z[0]]; n = Math.hypot(...x) || 1; x = x.map(v => v / n); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], d = a => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
    out.set([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]); if (inv) inv.set([...x, 0, ...y, 0, ...z, 0, ...e, 1]); return out;
  }
  let W = 1, H = 1, scale = 1, now = { az: 0, cx: 0, f: 1 }; const cw = new Float32Array(16), ip = new Float32Array(16), sv = new Float32Array(16), sp = new Float32Array(16), V = U.viewMatrix, PM = U.projectionMatrix;
  function resize() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; narrow = innerWidth / innerHeight < .8; const r = Math.min(devicePixelRatio || 1, 1.5) * scale; canvas.width = Math.floor(W * r); canvas.height = Math.floor(H * r); U.uRes = [canvas.width, canvas.height]; }
  // k: screen pixels per unit (a capital letter is one unit tall). cx, cy: where the middle sits on screen. persp 0 is a flat, architectural view.
  function shoot({ az, el, persp, k, cx, cy, ty = .5, tx = 0, tz = 0, ext = 4, sun: ly = 0 }) {
    const fov = mix(.12, 31, persp), tan = Math.tan(fov * RAD / 2), d = H / 2 / k / tan, a = az * RAD, e = el * RAD; now = { az, cx, f: H / 2 / tan };
    const eye = [tx + d * Math.sin(a) * Math.cos(e), ty + d * Math.sin(e), tz + d * Math.cos(a) * Math.cos(e)]; look(V, eye, [tx, ty, tz], cw); U.uCam = eye;
    const near = Math.max(.08, d - 28), far = d + 60, h = 2 * near * tan, w = h * W / H, l = -w / 2 + (W / 2 - cx) * w / W, t = h / 2 - (H / 2 - cy) * h / H, x = 2 * near / w, y = 2 * near / h, A = (2 * l + w) / w, B = (2 * t - h) / h, Q = -(far + near) / (far - near), D = -2 * far * near / (far - near);
    PM.set([x, 0, 0, 0, 0, y, 0, 0, A, B, Q, -1, 0, 0, D, 0]); ip.set([1 / x, 0, 0, 0, 0, 1 / y, 0, 0, 0, 0, 0, 1 / D, A / x, B / y, -1, Q / D]); mul(U.uIP, cw, ip);
    const c = Math.cos(ly * RAD), s = Math.sin(ly * RAD), L = U.uL = U.uSun = [L0[0] * c + L0[2] * s, L0[1], L0[2] * c - L0[0] * s];
    look(sv, [L[0] * 18 + tx, L[1] * 18 + .4, L[2] * 18 + tz], [tx, .4, tz]); const n = .1, f = 40; sp.set([1 / ext, 0, 0, 0, 0, 1 / ext, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); U.uE = ext; mul(U.uLM, sp, sv);
  }
  const SUN = { viewMatrix: sv, projectionMatrix: sp }, MIR = { uMir: -1 }, boxes = () => { gl.bindVertexArray(box); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, N); }, plane = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function render(on = true) {
    if (lost) return; const deep = U.uFlat <= .999; gl.disable(gl.BLEND); gl.depthMask(true); gl.bindTexture(gl.TEXTURE_2D, null);
    if (on && deep) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.clear(gl.DEPTH_BUFFER_BIT); bind(prog.depth, SUN); boxes(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    gl.bindTexture(gl.TEXTURE_2D, depthTex); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(prog.back); plane(); if (!on) return;
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); if (deep) { gl.cullFace(gl.FRONT); bind(prog.mirror, MIR); boxes(); gl.clear(gl.DEPTH_BUFFER_BIT); } gl.cullFace(gl.BACK); bind(prog.body); boxes();
    if (deep) { gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); bind(prog.floor); plane(); gl.depthMask(true); }
  }
  // How far below its middle a standing word reaches on screen, in pixels.
  function reach(s, wa, wb) { const d = H / 2 / s.k / Math.tan(mix(.12, 31, s.persp) * RAD / 2), a = (s.az - s.ya) * RAD, e = s.el * RAD, D = (Math.abs(Math.sin(a)) * wa + Math.abs(Math.cos(a)) * wb) / 2; return (.5 * Math.cos(e) + D * Math.sin(e)) * s.k * d / (d - D * Math.cos(e) + .5 * Math.sin(e)); }
  const seen = (x, y, z) => { const p = [0, 1, 2].map(i => V[i] * x + V[4 + i] * y + V[8 + i] * z + V[12 + i]); return { z: p[2], at: [((PM[0] * p[0] + PM[8] * p[2]) / -p[2] + 1) / 2 * W, (1 - (PM[5] * p[1] + PM[9] * p[2]) / -p[2]) / 2 * H] }; };
  function project(p, yaw = 0) { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return seen(p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s).at; }
  // Which direction the room is seen in at a screen column, and where a corner of the room crosses the top and bottom of the screen.
  const angle = x => now.az - Math.atan((x - now.cx) / now.f) / RAD;
  function edge(b) {
    const r = b * RAD, out = [], e = U.uCam; for (const up of [-4, 4]) { const q = seen(e[0] - Math.sin(r) * 20, e[1] + up, e[2] - Math.cos(r) * 20); if (q.z > -.01) return null; out.push(q.at); }
    const [p, q] = out, m = (q[0] - p[0]) / ((q[1] - p[1]) || 1e-6); return [p[0] - m * p[1], p[0] + m * (H - p[1])];
  }
  const away = e => { e.preventDefault(); lost = true; }, again = () => { build(); lost = false; api.onRestore && api.onRestore(); };
  canvas.addEventListener('webglcontextlost', away); canvas.addEventListener('webglcontextrestored', again);
  build(); resize();
  const api = { U, C, use, snap, sculpt, pulled, loose, panels, pivoted, towers, skyline, forest, shoot, render, project, reach, angle, edge, resize, get f() { return now.f; }, quality(s) { scale = s; resize(); }, get scale() { return scale; } };
  return api;
}
