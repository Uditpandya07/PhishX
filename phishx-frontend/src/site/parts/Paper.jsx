'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { day } from '../lib/api';
import { defang } from '../lib/links';
import { useMe, tierOf } from '../lib/me';
import { PLANS } from '../lib/pay';
import { printAs } from '../lib/print';
import { Pick } from './Bits';
import Brand from './Brand';

const NAME = { phishing: 'Phishing', suspicious: 'Suspicious', safe: 'Safe' }, MARK = { phishing: 'dia', suspicious: 'half', safe: 'sq' }, two = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

function Sheet({ rows, from, to, what, user, made }) {
  const bad = rows.filter(r => r.verdict === 'phishing').length, ok = rows.filter(r => r.verdict === 'safe').length, tier = PLANS[tierOf(user)].name;
  return <div className="sheet"><div className="shead" data-wall="pale"><Brand size={34} /><p>Report {`PX-${iso(made).replace(/-/g, '')}-${two(made.getHours())}${two(made.getMinutes())}`}</p></div><h2>Scan report</h2>
    <p>{from ? day(from) : rows.length ? day(rows[rows.length - 1].at) : 'The beginning'} to {to ? day(to) : day(made)}{what === 'bad' ? ', phishing only' : what === 'ok' ? ', safe only' : ''}. Prepared {user ? <>for {user.name || user.email}{user.name && <> ({user.email})</>}, {tier} plan, </> : ''}on {day(made)}.</p>
    <div className="sums"><p><b>{rows.length}</b> {rows.length === 1 ? 'link' : 'links'} checked</p><p><b>{bad}</b> phishing</p><p><b>{ok}</b> looked safe</p><p><b>{rows.length ? Math.round(bad / rows.length * 100) : 0}%</b> of them dangerous</p></div>
    <table className="stack"><thead><tr><th>Link</th><th>Checked</th><th className="num">Risk</th><th>Verdict</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td className="mono">{defang(r.url)}</td><td className="nob">{day(r.at)}</td><td className="num">{r.risk}%</td><td className="nob"><i className={'mk ' + MARK[r.verdict]} />{NAME[r.verdict]}</td></tr>)}</tbody></table>
    {!rows.length && <p className="none">No check matches these dates.</p>}
    <p className="note">Links are written so they cannot be clicked by accident. A verdict is an estimate, not a promise.</p></div>;
}

/* The report: choose what goes in, look at it, then save it as a PDF from the print window. */
export default function Paper({ list, days, close }) {
  const { user } = useMe(), d = useRef(null), [made] = useState(() => new Date()), back = n => { const x = new Date(); x.setDate(x.getDate() - n); return iso(x); }, [from, setFrom] = useState(() => days ? back(days) : ''), [to, setTo] = useState(''), [what, setWhat] = useState('all'), [err, setErr] = useState('');
  useEffect(() => { d.current.showModal(); }, []);
  const a = from ? new Date(from + 'T00:00:00') : null, b = to ? new Date(to + 'T23:59:59.999') : null, rows = list.filter(r => (!a || r.at >= a) && (!b || r.at <= b) && (what === 'all' || (what === 'bad' ? r.verdict === 'phishing' : r.verdict === 'safe')));
  const pre = n => { setFrom(n ? back(n) : ''); setTo(''); setErr(''); }, on = !to && (!from ? 0 : from === back(7) ? 7 : from === back(30) ? 30 : -1), sheet = <Sheet rows={rows} from={a} to={b} what={what} user={user} made={made} />;
  const save = () => { if (a && b && a > b) return setErr('The first date is after the last one.'); if (!rows.length) return setErr('No check matches these dates. Choose a longer period.'); setErr(''); printAs(`PhishX report ${iso(made)}`); };
  return <><dialog id="paper" ref={d} aria-label="Export report" onClose={close} onClick={e => { if (e.target === d.current) d.current.close(); }}>
    <div className="ptop"><Pick label="Period" on={on === false ? -1 : on} set={pre} list={[[7, 'Last 7 days'], [30, 'Last 30 days'], [0, 'All time']]} /><div className="dates"><label>From <input type="date" value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setErr(''); }} /></label><label>to <input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setErr(''); }} /></label></div><Pick label="Which links" on={what} set={k => { setWhat(k); setErr(''); }} list={[['all', 'All links'], ['bad', 'Phishing only'], ['ok', 'Safe only']]} /></div>
    {sheet}
    <div className="pend"><button type="button" className="slab" onClick={save}>Save as PDF</button><button type="button" className="line" onClick={() => d.current.close()}>Close</button>{err ? <p className="err" role="alert">{err}</p> : <p className="note">The print window opens. Choose “Save as PDF” there.</p>}</div>
  </dialog>{createPortal(<div id="print" aria-hidden="true">{sheet}</div>, document.body)}</>;
}
