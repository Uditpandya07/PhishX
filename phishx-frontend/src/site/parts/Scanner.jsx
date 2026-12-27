'use client';
import { useEffect, useRef, useState } from 'react';
import { useScan, setUrl, preview, check, cancel, clear, present, face, report, say, forgetChat, stepOf, STEPS, isGuest } from '../lib/scan';
import { useMe, isPro, wants } from '../lib/me';
import { EXAMPLES, FEATURES, USUAL, YESNO, value, defang, cut, telling, valid } from '../lib/links';
import { copy, toast } from '../lib/ui';
import { why } from '../lib/api';
import Go from './Go';
import { Mark } from './Brand';
import Reading from './Reading';
import { useHere } from './hooks';

const Ticks = ({ n, ...p }) => <div className="votes" aria-hidden="true" {...p}>{Array.from({ length: 50 }, (_, i) => <i key={i} className={i < n ? 'y' : ''} />)}</div>;
/* The address, with its real owner marked. */
export const Address = ({ url }) => <p className="url">{cut(url).map(([t, own], i) => own ? <b key={i} className="own">{t}</b> : <span key={i}>{t}</span>)}</p>;

function Loader({ progress, slow }) {
  const p = Math.min(100, Math.round(progress));
  return <div className="load"><div className="lrow"><span className="tile" data-wall="blue" style={{ '--p': p + '%' }} aria-hidden="true"><Mark /><Mark /></span><p className="vtitle num" role="progressbar" aria-label="Checking the link" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>{p}%</p></div>
    <Ticks n={Math.round(p / 2)} /><p className="vrisk" role="status">{STEPS[stepOf(progress)]}</p>
    {slow && <p className="vsay">The server sleeps when nobody is using it. Waking it up can take up to a minute.</p>}
    <div className="acts2"><button type="button" onClick={cancel}>Stop</button></div></div>;
}
/* The explanation the server wrote: short lines, some of them a list. */
function Prose({ text }) {
  const out = [], bold = t => t.split(/(\*\*[^*]+\*\*|https?:\/\/\S+)/).map((s, i) => /^\*\*/.test(s) ? <b key={i}>{s.slice(2, -2)}</b> : /^https:\/\/phishx-app\.vercel\.app\/legal/.test(s) ? <Go key={i} to="/privacy">Privacy policy</Go> : s);
  text.split(/\n+/).map(s => s.trim()).filter(Boolean).forEach(s => { const li = /^[-•*]\s+/.test(s) && !/^\*\*/.test(s); if (li) { const l = out[out.length - 1]; if (Array.isArray(l)) l.push(s.replace(/^[-•*]\s+/, '')); else out.push([s.replace(/^[-•*]\s+/, '')]); } else out.push(s.replace(/^#+\s*/, '')); });
  return <div className="prose">{out.map((b, i) => Array.isArray(b) ? <ul key={i}>{b.map((t, j) => <li key={j}>{bold(t)}</li>)}</ul> : <p key={i}>{bold(b)}</p>)}</div>;
}
function Report({ r }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), { sent } = useScan(), bad = r.risk >= 70; if (sent) return <p className="note">Reported. Thank you, that helps the model learn.</p>;
  return open ? <form className="report" onSubmit={async e => { e.preventDefault(); setBusy(true); try { await report(new FormData(e.currentTarget).get('c')); toast('Report sent. Thank you.'); } catch (x) { toast(why(x, 'The report could not be sent.')); } setBusy(false); }}><label htmlFor="rep">{bad ? 'You are reporting a false alarm.' : 'You are reporting a missed threat.'} Anything we should know?</label><textarea id="rep" name="c" rows={3} maxLength={500} placeholder="Optional" autoFocus /><div className="acts"><button className="slab" disabled={busy}>{busy ? 'Sending' : 'Send report'}</button><button type="button" className="line" onClick={() => setOpen(false)}>Cancel</button></div></form>
    : <button type="button" onClick={() => setOpen(true)}>{bad ? 'This one is safe, actually' : 'This one is phishing'}</button>;
}
/* This link next to the average real link and the average fake one. */
function Measured({ r, pro }) {
  if (!r.x) return <section className="meas"><h3>Why the model was not asked</h3><p>{r.how === 'known' ? `${r.owner} is on the list of known sites, so the check stopped there.` : r.how === 'page' ? 'What the page itself shows was enough to decide.' : 'One firm rule settles this link on its own. PhishX answers right away and saves the model for harder ones.'}</p></section>;
  const order = telling(r.x), show = pro ? order : order.slice(0, 3), avg = (i, k) => USUAL[i] ? (YESNO.has(i) ? USUAL[i][k] + '%' : USUAL[i][k]) : '–';
  return <section className="meas"><h3>What was measured</h3><table><thead><tr><th>Measurement</th><th className="num">This link</th><th className="num">Real links</th><th className="num">Fake links</th></tr></thead><tbody>{show.map(i => <tr key={i}><td>{FEATURES[i][0]}</td><td className="num"><b>{value(r.x, i)}</b></td><td className="num">{avg(i, 0)}</td><td className="num">{avg(i, 1)}</td></tr>)}</tbody></table>
    <p className="note">Averages from 60,000 links the model learned from. A percentage says how many of them have it.</p>{!pro && <p className="lock"><b>19 more with Pro.</b> <Go to="/pricing/pro">See Pro</Go></p>}</section>;
}
function Insight({ r, pro }) {
  if (!pro) return <section className="meas"><h3>Deeper checks</h3><p className="lock">The age of the domain, its randomness and the raw flags come with Pro. <Go to="/pricing/pro">See Pro</Go></p></section>;
  return <section className="meas"><h3>Deeper checks</h3><dl className="facts"><div><dt>Age of the domain</dt><dd>{r.age || 'Unknown'}</dd></div><div><dt>Randomness of the name</dt><dd className="num">{typeof r.entropy === 'number' ? r.entropy.toFixed(2) : '–'}</dd></div><div><dt>Flags raised</dt><dd>{r.flags && r.flags.length ? r.flags.map(f => f === 'Heuristic Lexical Check Pass' ? 'None' : f).join(', ') : 'None'}</dd></div></dl></section>;
}
function Talk({ r }) {
  const { chat, thinking } = useScan(), [q, setQ] = useState(''), box = useRef(null), bad = r.verdict !== 'safe';
  useEffect(() => { const e = box.current; if (e) e.scrollTop = e.scrollHeight; }, [chat, thinking]);
  return <section className="talk"><div className="thead"><h3>Ask about this link</h3>{chat.length > 0 && <button type="button" className="txtb" onClick={forgetChat}>Clear</button>}</div>
    <div className="lines" ref={box} aria-live="polite">{chat.map((m, i) => m.role === 'user' ? <p key={i} className="me">{m.content} <small>{m.at}</small></p> : <div key={i} className={'ai' + (m.bad ? ' bad' : '')}><Prose text={m.content} />{!m.bad && <button type="button" className="txtb" onClick={() => copy(m.content, 'Answer copied.')}>Copy</button>}</div>)}{thinking && <p className="ai wait">Thinking<i>.</i><i>.</i><i>.</i></p>}</div>
    {!chat.length && <div className="txt">{(bad ? ['Why is this flagged?', 'What’s the risk?', 'Am I safe to ignore this?'] : ['Why does it look safe?', 'Could it still be dangerous?']).map(t => <button key={t} type="button" onClick={() => say(t)}>{t}</button>)}</div>}
    <form className="askf" onSubmit={e => { e.preventDefault(); if (q.trim()) { say(q); setQ(''); } }}><label className="vh" htmlFor="q1">Your question</label><input id="q1" className="q1" value={q} onChange={e => setQ(e.target.value)} maxLength={500} autoComplete="off" placeholder="Type a question" /><button disabled={thinking}>Ask</button></form><p className="note">Answers are automatic and can be wrong.{q.length > 380 ? ` ${500 - q.length} characters left.` : ''}</p></section>;
}
function Result({ r, side }) {
  const { user } = useMe(), pro = isPro(user), known = r.how === 'known', example = r.example;
  return <><div className="out"><div><p className="vtitle">{r.title}</p><Ticks n={Math.round(r.risk / 2)} /><p className="vrisk">Risk {r.risk} of 100{known ? ', on the known list' : r.how === 'rule' ? ', decided by one rule' : ''}</p><p className="vsay">{r.say}</p></div>
    <div><ul className="why">{r.verdict === 'safe' ? <li><b>{r.claim === r.owner ? 'Same from both sides' : 'The owner'}</b>{r.claim === r.owner ? `The name you see and the site you reach are both ${r.owner}.` : `The site you reach belongs to ${r.owner}.`}</li> : r.reasons.map((x, i) => <li key={i}><b>{x.name}</b>{x.why}</li>)}</ul></div></div>
    <div className="after2"><div className="whole"><Address url={r.url} /><p className="note">The marked part is who really owns the address.</p></div>
      <div className="acts2"><button type="button" onClick={() => copy(defang(r.url), 'Copied. It can be pasted anywhere without becoming clickable.')}>Copy a safe version</button>{user && !example && <Report r={r} />}<button type="button" onClick={() => { clear(); const i = document.querySelector('.room.live .surl'); i && i.focus(); }}>Check another</button></div>
      {example ? <p className="note exa">This is an example we checked earlier. Paste your own link above to check it.</p> : isGuest() && <div className="guest"><p><b>That was your one free check.</b> Make a free account to keep going and save your history.</p><div className="acts"><Go className="slab" to="/signup">Create an account</Go><Go className="line" to="/login">Log in</Go></div></div>}
      {r.text && <section className="deep one"><h3>The explanation</h3><Prose text={r.text} /></section>}
      <div className="deep"><div className="stack2"><Measured r={r} pro={pro || !!example} />{!example && <Insight r={r} pro={pro} />}</div><Talk r={r} /></div></div></>;
}
/* The address without its first part, short enough for one line. */
const brief = u => { const t = u.trim().replace(/^[a-z]+:\/\//i, '').replace(/\/$/, ''); return t.length > 34 ? t.slice(0, 33) + '…' : t; };
/* What was typed, once the typing pauses. */
function usePause(v, ms) { const [calm, set] = useState(v); useEffect(() => { const t = setTimeout(() => set(v), v ? ms : 0); return () => clearTimeout(t); }, [v, ms]); return calm; }
async function paste(field) { try { const t = (await navigator.clipboard.readText()).trim(); if (t) setUrl(t.slice(0, 2048)); else toast('There is nothing to paste yet. Copy a link first.'); } catch { toast('Your browser keeps the clipboard closed. Press and hold in the field, or use Ctrl and V.'); } field && field.focus(); }
export default function Scanner({ head: H = 'h2', full }) {
  const s = useScan(), { user, ready } = useMe(), busy = s.phase === 'busy', done = s.phase === 'done' && s.result, input = useRef(null), bad = useRef(null), here = useHere(), [show, setShow] = useState(null), [over, setOver] = useState(false), calm = usePause(s.url, 260), idle = s.phase === 'idle', typed = idle && !s.limit && valid(calm) ? calm : '';
  useEffect(() => { if (idle) preview(typed); }, [idle, typed]);
  useEffect(() => { if (s.bad && input.current) input.current.focus(); }, [s.bad]);
  const again = u => { setUrl(u); check(u); };
  return <section className="scan" aria-label="Link scanner" data-state={s.phase} data-over={over ? '' : undefined} onDragOver={e => { if (busy || ![...e.dataTransfer.types].some(t => /^text\//.test(t))) return; e.preventDefault(); setOver(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }} onDrop={e => { setOver(false); if (busy) return; const t = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')).trim().split(/\s+/)[0]; if (!t) return; e.preventDefault(); setUrl(t.slice(0, 2048)); input.current.focus(); }}>
    <div className="spot" />
    <div className="wrap"><H className="vh">Check a link</H>
      <div className="sides" role="group" aria-label="Which side to look at" hidden={!done}><button type="button" aria-pressed={!s.face} onClick={() => face(0)}>What it shows</button><button type="button" aria-pressed={!!s.face} onClick={() => face(1)}>What it is</button></div>
      <form className="sform" noValidate onSubmit={e => { e.preventDefault(); if (!busy) { document.activeElement && document.activeElement.blur(); check(s.url); } }}><label className="vh" htmlFor="surl">Link to check</label><input id="surl" className="surl" ref={input} type="text" inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={2048} placeholder="Paste a link" value={s.url} readOnly={busy} aria-invalid={!!s.bad} aria-describedby={s.bad ? 'surle' : undefined} onChange={e => setUrl(e.target.value)} />{s.url && !busy && <button type="button" className="swipe" aria-label="Clear the link" onClick={() => { clear(); input.current.focus(); }}>Clear</button>}{!s.url && !busy && here && navigator.clipboard && navigator.clipboard.readText && <button type="button" className="swipe" onClick={() => paste(input.current)}>Paste</button>}<button type="submit" disabled={busy}>{busy ? 'Checking' : 'Check'}</button></form>
      {s.bad && <p className="err" id="surle" role="alert" ref={bad}>{s.bad}</p>}
      <div className="samples txt" hidden={busy}><span>Examples:</span>{EXAMPLES.map(e => <button key={e.url} type="button" aria-pressed={!!done && s.result.url === e.url} onPointerEnter={() => setShow(e.url)} onPointerLeave={() => setShow(null)} onFocus={() => setShow(e.url)} onBlur={() => setShow(null)} onClick={() => present(e.url, e.result)}>{e.name}</button>)}</div>
      {s.recent.length > 0 && <div className="samples txt" hidden={busy}><span>Your last checks:</span>{s.recent.map(u => <button key={u} type="button" title={u} onClick={() => again(u)}>{brief(u)}</button>)}</div>}
      <div className="panel">
        {busy && <Loader progress={s.progress} slow={s.slow} />}
        {done && <Result r={s.result} />}
        {s.phase === 'failed' && s.out && <div className="guest" role="alert"><p><b>Your login ran out.</b> Log in again to check this link and save the answer.</p><div className="acts"><Go className="slab" to="/login" onClick={() => wants('/scanner')}>Log in</Go></div></div>}
        {s.phase === 'failed' && !s.out && <div className="guest" role="alert"><p><b>That check didn’t finish.</b> {s.error}</p><div className="acts"><button type="button" className="slab" onClick={() => again(s.url)}>Try again</button></div></div>}
        {s.phase === 'idle' && (s.limit ? <div className="guest" role="alert"><p><b>You’ve used your free check.</b> Guests get one. With a free account you can keep checking, and your history is saved.</p><div className="acts"><Go className="slab" to="/signup">Create an account</Go><Go className="line" to="/login">Log in</Go></div></div>
          : typed || full ? <><Reading url={typed || show || EXAMPLES[0].url} teach={!typed && !show} />{ready && !user && <p className="note first">The first check is free, no account needed.</p>}</> : <p className="lead">You get a verdict, a risk out of 100 and the reasons in plain words.{ready && !user ? ' The first check is free, no account needed.' : ''}</p>)}
      </div>
    </div>
  </section>;
}
