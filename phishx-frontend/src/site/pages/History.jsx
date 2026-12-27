'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { makeStreet } from '../engine/street';
import { stage } from '../engine/stage';
import { usePast, load, remove, LIMIT } from '../lib/past';
import { useMe } from '../lib/me';
import { visit, showIn, check } from '../lib/scan';
import { defang } from '../lib/links';
import { ask, copy, toast } from '../lib/ui';
import { why, broke, dayTime } from '../lib/api';
import { useOnce, useHere } from '../parts/hooks';
import { ago, Pick, Oops, Wait } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';
import Paper from '../parts/Paper';

export const MARK = { phishing: ['Phishing', 'dia'], suspicious: ['Suspicious', 'half'], safe: ['Safe', 'sq'] };
/* The street a visitor without checks sees. It is an example and the page says so. */
const EXAMPLE = [22, 0, 41, 9, 88, 17, 0, 74, 12, 31, 0, 96, 24, 8, 58, 19, 0, 83, 27, 14, 99, 6, 38, 0, 71, 21, 11, 92, 18, 87].map((risk, i) => ({ id: 'x' + i, risk, verdict: risk >= 70 ? 'phishing' : risk >= 40 ? 'suspicious' : 'safe' }));

function Row({ r, open, toggle, point }) {
  const bare = r.url.replace(/^https?:\/\//i, ''), m = MARK[r.verdict];
  async function drop() {
    if (!await ask({ title: 'Delete this check?', text: `${r.owner} leaves your history for good.`, yes: 'Delete it' })) return;
    try { await remove(r.id); toast('Deleted.'); } catch (e) { toast(broke(e) ? 'The server could not delete this check. If you reported it, it has to stay for now.' : why(e, 'It could not be deleted.')); }
  }
  return <><tr data-id={r.id} className={open ? 'op' : undefined} onPointerEnter={() => point(r.id)} onPointerLeave={() => point(null)}>
    <td><button type="button" data-row="" aria-expanded={open} onClick={toggle}><b>{r.owner}</b><span>{bare}</span></button></td>
    <td data-l="Checked"><span title={dayTime(r.at)}>{ago(r.at)}</span></td><td className="num" data-l="Risk">{r.risk}%</td><td data-l="Verdict"><i className={'mk ' + m[1]} />{m[0]}</td>
    <td><button type="button" className="txtb" aria-label={`Delete ${r.owner}`} onClick={drop}>Delete</button></td></tr>
    {open && <tr className="more1"><td colSpan={5}><p>{r.result.say}</p>{r.result.reasons.length > 0 && <ul>{r.result.reasons.map((x, i) => <li key={i}><b>{x.name}</b>{x.why}</li>)}</ul>}
      <div className="acts"><button type="button" className="line" onClick={() => { showIn(r.url, r.result); stage.navigate('/scanner'); }}>See the full result</button><button type="button" className="line" onClick={() => visit(() => check(r.url))}>Check it again</button><button type="button" className="line" onClick={() => copy(defang(r.url), 'Copied. It can be pasted anywhere without becoming clickable.')}>Copy a safe version</button></div><p className="note">Checked on {dayTime(r.at)}.</p></td></tr>}</>;
}

export default function History() {
  const view = useOnce(makeStreet), { list, error, loading } = usePast(), { ready, user } = useMe(), here = useHere(), known = here && ready, all = (here && list) || [], demo = known && !user && !all.length;
  const [q, setQ] = useState(''), [v, setV] = useState('all'), [days, setDays] = useState(0), [n, setN] = useState(8), [open, setOpen] = useState(null), [pick, setPick] = useState(-1), [paper, setPaper] = useState(false), jump = useRef(null);
  const rows = useMemo(() => all.filter(r => (v === 'all' || r.verdict === v) && (!days || Date.now() - r.at < days * 864e5) && (!q.trim() || r.url.toLowerCase().includes(q.trim().toLowerCase()))), [list, here, v, days, q]);
  const street = useMemo(() => demo ? EXAMPLE : all.slice(0, 40).reverse(), [demo, list, here]), at = !demo && street[pick];
  useEffect(() => { view.set(street, new Set((demo ? street : rows).map(r => r.id))); }, [street, rows, demo]);
  useEffect(() => { view.point(demo ? -1 : pick); stage.dirty(); }, [pick, demo]);
  useEffect(() => { view.listen(setPick, id => { const i = all.findIndex(r => r.id === id); if (i < 0) return; setQ(''); setV('all'); setDays(0); setN(m => Math.max(m, i + 1)); setOpen(id); jump.current = id; }); });
  useEffect(() => { if (!jump.current) return; const e = document.querySelector(`tr[data-id="${CSS.escape(jump.current)}"]`); if (!e) return; jump.current = null; e.scrollIntoView({ block: 'center', behavior: stage.still ? 'auto' : 'smooth' }); });
  const first = f => x => { f(x); setN(8); }, bad = all.filter(r => r.verdict === 'phishing').length, some = all.length > 0;
  const title = demo ? 'Log in to keep a history.' : !known || (!some && (loading || (!list && !error))) ? 'Fetching your history.' : !some ? (error ? 'Your history did not load.' : 'Nothing checked yet.') : `${all.length >= LIMIT ? `Your last ${LIMIT} checks` : all.length === 1 ? '1 link checked' : `${all.length} links checked`}, ${bad ? bad + ' of them phishing' : 'none of them phishing'}.`;
  return <Room id="/history" view={view} bare>
    <div className="sky"><div className="flag" hidden={!at}>{at && <><b>{at.owner}</b>{MARK[at.verdict][0]}, {at.risk}%</>}</div></div>
    <div className="wrap hist"><div className="lede"><h1>{title}</h1><div><p>{demo ? 'Guests get one check and nothing is saved. With a free account every link you check becomes a building in a street like this one. This street is an example.' : some ? 'Each building is one link, oldest on the left. Taller means riskier, and phishing links twist. Point at one to see it, or pick it to open it below.' : known && !error && list ? 'Every link you check becomes a building here. Taller means riskier.' : ''}</p>
      {demo && <div className="acts"><Go className="slab" to="/signup">Create an account</Go><Go className="line" to="/login">Log in</Go></div>}{!demo && !some && known && list && !loading && <div className="acts"><Go className="slab" to="/scanner">Check your first link</Go></div>}</div></div>
      {!known && <Wait>One moment.</Wait>}
      {error && <Oops text={error} again={load} />}
      {some && <>
        {!user && <p className="sample gu">You are not logged in, so this list only lasts until you close the tab. <Go to="/signup">Create an account</Go> to keep it.</p>}
        <div className="tools"><div className="field"><label htmlFor="hq">Find a link</label><input id="hq" type="search" autoComplete="off" spellCheck={false} placeholder="Part of an address" value={q} onChange={e => first(setQ)(e.target.value)} /></div>
          <Pick label="Verdict" on={v} set={first(setV)} list={[['all', 'All'], ['phishing', 'Phishing'], ['suspicious', 'Suspicious'], ['safe', 'Safe']]} /><Pick label="Period" on={days} set={first(setDays)} list={[[7, '7 days'], [30, '30 days'], [0, 'All time']]} /><button type="button" className="line" onClick={() => setPaper(true)}>Export report</button></div>
        <table className="rows"><thead><tr><th>Link</th><th>Checked</th><th className="num">Risk</th><th>Verdict</th><th><span className="vh">Delete</span></th></tr></thead><tbody>
          {rows.slice(0, n).map(r => <Row key={r.id} r={r} open={open === r.id} toggle={() => setOpen(open === r.id ? null : r.id)} point={id => setPick(id ? street.findIndex(x => x.id === id) : -1)} />)}
          {!rows.length && <tr><td colSpan={5} className="none">No link matches. Try another word or period.</td></tr>}</tbody></table>
        {rows.length > n && <div className="acts"><button type="button" className="line" onClick={() => setN(n + 8)}>Show {Math.min(8, rows.length - n)} more</button></div>}</>}
    </div><div className="band" />
    {paper && <Paper list={all} days={days} close={() => setPaper(false)} />}
  </Room>;
}
