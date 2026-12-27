'use client';
import { useEffect, useRef, useState } from 'react';
import { SECTORS, ORIGINS, useSim, tick } from '../lib/sim';
import { Lede, Sides, nf, useEvery } from '../parts/Bits';
import Room from '../parts/Room';

const SIDES = [['/intel', 'Who gets hit'], ['/intel/origins', 'Where it comes from']];
const H = 270, L = 44, R = 16, T = 34, B = 30, when = i => i === 60 ? 'now' : `${Math.floor((60 - i) / 6)}:${String((60 - i) % 6 * 10).padStart(2, '0')} ago`;

/* One line over the last ten minutes. Point at it, or use the arrow keys, to read a value. */
function Volume({ vol }) {
  const box = useRef(null), [w, setW] = useState(0), [at, setAt] = useState(null);
  useEffect(() => { const o = new ResizeObserver(() => setW(box.current ? box.current.clientWidth : 0)); o.observe(box.current); return () => o.disconnect(); }, []);
  const x = i => L + i / 60 * (w - L - R), y = v => T + (1 - v / 1000) * (H - T - B), i = at == null ? 60 : at, tx = Math.max(L + 46, Math.min(w - 52, x(i))), over = Math.min(...vol.map((v, j) => Math.abs(x(j) - tx) < 58 ? y(v) : H));
  const move = e => { const r = box.current.getBoundingClientRect(); setAt(Math.max(0, Math.min(60, Math.round((e.clientX - r.left - L) / (r.width - L - R) * 60)))); };
  return <><div className="chart" ref={box} tabIndex={0} role="img" aria-label={`Simulated attempts per second over the last ten minutes. ${when(i)}: ${vol[i]}.`} style={{ height: H }} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={e => { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); setAt(Math.max(0, Math.min(60, i + (e.key === 'ArrowLeft' ? -1 : 1)))); }}>
    {w > 0 && <svg width={w} height={H} aria-hidden="true">{[0, 500, 1000].map(q => <g key={q}><line x1={L} x2={w - R} y1={y(q)} y2={y(q)} className="grid" /><text x={L - 8} y={y(q) + 5} textAnchor="end">{nf(q)}</text></g>)}<text x={L} y={H - 6}>10 min ago</text><text x={w - R} y={H - 6} textAnchor="end">now</text>{at != null && <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} className="cross" />}<path d={'M' + vol.map((v, j) => `${x(j).toFixed(1)} ${y(v).toFixed(1)}`).join('L')} /><circle cx={x(i)} cy={y(vol[i])} r="6" /><text x={tx} y={Math.max(15, over - 13)} textAnchor="middle" className="val">{vol[i]}, {when(i)}</text></svg>}</div>
    <details><summary>Show as a table</summary><table><thead><tr><th>When</th><th className="num">Per second</th></tr></thead><tbody>{[60, 54, 48, 42, 36, 30, 24, 18, 12, 6, 0].map(j => <tr key={j}><td>{j === 60 ? 'Now' : (60 - j) / 6 + ' min ago'}</td><td className="num">{vol[j]}</td></tr>)}</tbody></table></details></>;
}
export default function Intel({ origins }) {
  const s = useSim(), id = origins ? '/intel/origins' : '/intel', rows = origins ? ORIGINS.map((n, i) => [n, s.from[i]]) : SECTORS; useEvery(2000, tick);
  return <Room id={id} h={.4}>
    <div className="wrap"><Lede h={origins ? 'Where the attacks come from.' : 'Who the attacks are aimed at.'}><p className="sample"><b>Simulated feed.</b> These numbers are made up until a live source is connected.</p><Sides list={SIDES} here={id} label="Threat intel" /></Lede></div>
    <div className="wrap band duo"><section><p className="fig num">{nf(s.total)}</p><p>attempts blocked, simulated</p><p className="lvl"><b>Elevated</b><span className="steps" aria-hidden="true"><i className="y" /><i className="y" /><i className="y" /><i /><i /></span></p><p>Alert level, 3 of 5</p></section><section><h2>Attempts per second, last 10 minutes</h2><Volume vol={s.vol} /></section></div>
    <section className="wrap band"><h2>{origins ? 'Top origins' : 'Targeted sectors'}</h2><ol className="rank">{rows.map(([n, v]) => <li key={n}><b>{n}</b><span className="num">{origins ? nf(v) : v + '%'}</span><i style={{ width: v / rows[0][1] * 100 + '%' }} /></li>)}</ol><p className="note">{origins ? 'Simulated attempts in the last hour. The country a server stands in is not always where the attacker is.' : 'Share of simulated attempts, by sector.'}</p></section><div className="band" />
  </Room>;
}
