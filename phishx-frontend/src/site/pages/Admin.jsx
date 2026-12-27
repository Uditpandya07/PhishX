'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, why, dayTime } from '../lib/api';
import { useMe, wants } from '../lib/me';
import { useHealth, round, CHECKS } from '../lib/health';
import { ask, toast } from '../lib/ui';
import { defang } from '../lib/links';
import { useHere } from '../parts/hooks';
import { Lede, ago, nf, useEvery } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';
import { gate } from './Account';

const get = p => api.get(p).then(v => ({ v }), e => ({ e: why(e, 'This list could not be loaded.') }));
/* A list from the server: on its way, broken, empty or there. */
function List({ got, head, row, none, h }) {
  const [n, setN] = useState(10), l = got && got.v; return <section className="wrap band"><h2>{h}{l && l.length > 0 && <span className="cnt num">{nf(l.length)}</span>}</h2>
    {!got ? <p className="wait1" role="status">Fetching the list.</p> : got.e ? <p className="err">{got.e}</p> : !l.length ? <p className="after">{none}</p> : <><table className="stack"><thead><tr>{head.map(x => <th key={x}>{x}</th>)}</tr></thead><tbody>{l.slice(0, n).map(row)}</tbody></table>{l.length > n && <div className="acts"><button type="button" className="line" onClick={() => setN(n + 20)}>Show {Math.min(20, l.length - n)} more</button></div>}</>}</section>;
}
const When = ({ t }) => { const d = t && new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z'); return <td title={dayTime(t)}>{d && !isNaN(d) ? ago(d) : 'Unknown'}</td>; };
/* The last seven days, also those without a single check. The server counts in UTC. */
const week = l => Array.from({ length: 7 }, (_, i) => { const date = new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10), d = l.find(x => x.date === date); return { date, count: d ? d.count : 0 }; });
const NAME = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
const TICKET = { open: 'Open', pending: 'Open', resolved: 'Answered', closed: 'Closed' };

function Desk() {
  const [d, setD] = useState({}), { state, busy, log, at } = useHealth(), load = useCallback(async () => { await Promise.all([['stats', '/admin/stats'], ['feedback', '/feedback/'], ['gone', '/admin/deleted-accounts'], ['tickets', '/contact/admin/queries']].map(async ([k, p]) => { const r = await get(p); setD(o => r.e && o[k] && o[k].v ? o : { ...o, [k]: r }); })); }, []);
  useEffect(() => { load(); round(); }, [load]); useEvery(6e4, () => { round(); load(); });
  const s = d.stats && d.stats.v, days = s ? week(s.scans_over_time || []) : [], most = Math.max(1, ...days.map(x => x.count)), bad = CHECKS.filter(c => state[c[0]] && state[c[0]].ok === false).length, title = !at ? 'Trying every door.' : bad ? `${bad} of ${CHECKS.length} checks failed.` : 'Everything is running.';
  const fix = async () => { if (!await ask({ title: 'Repair the database?', text: 'This adds missing tables and columns and leaves the data alone. People can keep checking links while it runs.', yes: 'Repair it' })) return; try { await api.post('/admin/repair-db'); toast('The database is repaired.'); round(); } catch (e) { toast(why(e, 'The repair failed. Look at the server log.')); } };
  return <><div className="wrap"><Lede h={title}><p role="status">{busy ? 'Checking all services.' : at ? `Last checked at ${at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. It repeats every minute.` : ''}</p><div className="acts"><button type="button" className="slab" disabled={busy} onClick={round}>{busy ? 'Checking' : 'Run diagnostics'}</button><button type="button" className="line" onClick={fix}>Repair database</button></div></Lede></div>
    <div className="wrap"><ul className="checks">{CHECKS.map(([id, n]) => { const c = state[id]; return <li key={id} className={c && c.ok === false ? 'bad' : ''}><i className={'mk ' + (c && c.ok ? 'sq' : c && c.ok === false ? 'dia' : '')} />{n}<span>{c ? c.note : 'Waiting'}</span></li>; })}</ul>
      {log.length > 0 && <div className="log"><h3>What went wrong</h3><ul>{log.map((l, i) => <li key={i}><span className="num">{l.at.toLocaleTimeString('en-GB')}</span> <b>{l.name}</b> {l.why}</li>)}</ul></div>}</div>
    <div className="wrap band duo"><section className="nums">{d.stats && d.stats.e ? <p className="err">{d.stats.e}</p> : [['total_users', 'people'], ['total_scans', 'links checked'], ['total_threats', 'phishing found'], ['total_feedback', 'reports from people']].map(([k, n]) => <div key={k}><p className="fig num">{s ? nf(s[k]) : '–'}</p><p>{n}</p></div>)}</section>
      <section><h2>Links checked per day, last week</h2>{!s ? <p className="wait1" role="status">Fetching the numbers.</p> : <><div className="cols14 seven">{days.map(x => <div key={x.date} title={`${x.date}: ${x.count}`}><b className="num">{x.count}</b><i style={{ height: 2 + x.count / most * 150 + 'px' }} /><span>{NAME(x.date)}</span></div>)}</div><p className="note">{nf(days.reduce((a, x) => a + x.count, 0))} in total. Days are counted in UTC.</p></>}</section></div>
    <List h="Reports from people" got={d.feedback} none="Nobody has reported a verdict yet." head={['Type', 'Link', 'From', 'Comment', 'When']} row={r => <tr key={r.id}><td>{r.feedback_type === 'false_positive' ? 'False alarm' : 'Missed threat'}</td><td className="mono">{r.scan ? defang(r.scan.url) : 'Deleted check'}</td><td>{r.user ? r.user.email : 'Guest'}</td><td>{r.comment || 'No comment'}</td><When t={r.timestamp} /></tr>} />
    <List h="Support messages" got={d.tickets} none="No messages." head={['Status', 'From', 'Message', 'When']} row={r => <tr key={r.id}><td>{TICKET[r.status] || r.status}</td><td>{r.user_email}</td><td className="msg">{r.query_text}</td><When t={r.timestamp} /></tr>} />
    <List h="Accounts people deleted" got={d.gone} none="Nobody has deleted an account." head={['Email', 'When', 'Reason']} row={(r, i) => <tr key={r.id || i}><td>{r.user_email}</td><When t={r.deleted_at} /><td>{r.reason || 'No reason given'}</td></tr>} /><div className="band" /></>;
}
export default function Admin() {
  const { user, ready } = useMe(), here = useHere(), no = (title, children) => gate('/admin', .3, title, children); if (!here || !ready) return no('Opening the admin room.', <p role="status">One moment.</p>);
  if (!user) return no('Log in as an admin.', <div className="acts"><Go className="slab" to="/login" onClick={() => wants('/admin')}>Log in</Go></div>);
  if (!user.is_superuser) return no('Only admins can open this room.', <div className="acts"><Go className="slab" to="/">Go to the start</Go></div>);
  return <Room id="/admin" h={.3}><Desk /></Room>;
}
