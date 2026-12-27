'use client';
import { useMemo } from 'react';
import { dissect, FEATURES, USUAL } from '../lib/links';

/* Four measurements that change with nearly every address, and how far each scale reaches. */
const SCALES = [[0, 120], [4, 26], [1, 7], [15, 5]];
/* What an address says about itself. It is read here in the browser, letter by letter, and nothing is sent anywhere. */
export default function Reading({ url, teach }) {
  const d = useMemo(() => dissect(url), [url]), two = d.claim !== d.own;
  return <section className="read"><div className="rtop">
    <div role="status">{teach ? <><h2>The owner is the last name before the first slash.</h2><p>Whatever stands in front of it can be made up. This one says PayPal and belongs to weebly.com.</p></>
      : <><h2>{d.number ? 'It has no name, only a number.' : two ? `It says ${d.claim}. It belongs to ${d.own}.` : `It belongs to ${d.own}.`}</h2><p>{d.signs.length ? `What stands out: ${d.signs.slice(0, 3).map((s, i) => i ? s[0].toLowerCase() + s.slice(1) : s).join(', ')}.` : 'Nothing stands out in the address itself.'} Press Check for the verdict.</p></>}</div>
    <p className="url big">{d.runs.map(([t, k], i) => k ? <b key={i} className={k}>{t}</b> : <span key={i}>{t}</span>)}</p></div>
    <ul className="meters">{SCALES.map(([i, max]) => { const at = v => Math.min(100, v / max * 100) + '%', [real, fake] = USUAL[i]; return <li key={i}><p><b className="num">{d.x[i]}</b>{FEATURES[i][0]}</p><i aria-hidden="true"><u style={{ left: at(real) }} /><u className="f" style={{ left: at(fake) }} /><em style={{ transform: `translateX(${at(d.x[i])})` }} /></i><small>Real links {real}, fake links {fake}</small></li>; })}</ul>
  </section>;
}
