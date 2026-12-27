'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ui, strip, unstrip } from '../lib/ui';
import { useMe } from '../lib/me';
import { keep } from '../lib/store';
import { stage } from '../engine/stage';

/* A question that waits for an answer. */
function Ask() {
  const { ask } = ui.use(), d = useRef(null);
  useEffect(() => { const e = d.current; if (ask && !e.open) e.showModal(); if (!ask && e.open) e.close(); }, [ask]);
  return <dialog id="ask" ref={d} aria-labelledby="askh" onClose={() => ask && ask.done(null)} onClick={e => { if (e.target === d.current) ask && ask.done(null); }}>{ask && <form key={ask.id} noValidate onInput={e => { const o = e.currentTarget.querySelector('[data-err]'); if (o) o.textContent = ''; }} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (ask.check) { const m = ask.check(f); if (m) { const o = e.currentTarget.querySelector('[data-err]'); if (o) o.textContent = m; return; } } ask.done(f); }}><h2 id="askh">{ask.title}</h2>{ask.text && <p>{ask.text}</p>}{ask.fields}{ask.check && <p className="err" data-err role="alert" />}<div className="acts">{ask.yes && <button className="slab" type="submit">{ask.yes}</button>}<button type="button" className="line" onClick={() => ask.done(null)}>{ask.no || 'Cancel'}</button></div></form>}</dialog>;
}
function Toast() { const { toast } = ui.use(), [text, set] = useState(''); useEffect(() => { if (toast) set(toast.text); }, [toast]); return <div id="toast" role="status" className={toast ? 'on' : ''}>{text}</div>; }
function Strips() {
  const { strips } = ui.use(); return <div id="strips">{strips.map(s => <div key={s.id} className={'strip ' + (s.up ? 'up' : '')} role="region" aria-label={s.label || 'Notice'}><p>{s.text}</p><div className="acts">{(s.acts || [{ name: 'OK' }]).map((a, i) => <button key={a.name} type="button" className={i || !s.acts ? 'line' : 'slab'} onClick={() => { unstrip(s.id); a.go && a.go(); }}>{a.name}</button>)}</div></div>)}</div>;
}

const TOUR = [['.logo', 'Welcome to PhishX', 'Five quick stops and you know your way around.'], ['.go', 'Check a link', 'Paste a link here before you open it. You get a verdict, a risk and the reasons.'], ['.open', 'Every room is in the menu', 'Point at a room and the building turns to it. Pick it and you walk in.'], ['nav a:nth-child(3)', 'CyberPulse', 'What security people are reading right now, refreshed while you are here.'], ['.acc1', 'Your account', 'Your history, alerts, keys and billing live here.']];
export const TOUR_KEY = 'phishx_has_seen_tour_v11';
function Tour() {
  const { tour } = ui.use(), [at, setAt] = useState(null), next = useRef(null), end = () => { keep.set(TOUR_KEY, 'true'); ui.set({ tour: -1 }); };
  useLayoutEffect(() => {
    if (tour < 0) { setAt(null); return; } scrollTo(0, 0); const find = () => { const bar = document.querySelector('.hd'); let e = bar.querySelector(TOUR[tour][0]); if (!e || !e.offsetWidth) e = bar.querySelector('.open'); const r = e.getBoundingClientRect(); setAt({ x: r.left - 7, y: r.top - 5, w: r.width + 14, h: r.height + 10 }); }; find(); addEventListener('resize', find); const esc = e => { if (e.key === 'Escape') end(); }; addEventListener('keydown', esc); next.current && next.current.focus({ preventScroll: true }); return () => { removeEventListener('resize', find); removeEventListener('keydown', esc); };
  }, [tour]);
  useEffect(() => { if (at && next.current) next.current.focus({ preventScroll: true }); }, [at && tour]);
  if (tour < 0 || !at) return null; const [, h, p] = TOUR[tour], last = tour === TOUR.length - 1;
  return <div id="tour"><i style={{ left: at.x, top: at.y, width: at.w, height: at.h }} /><div role="dialog" aria-modal="true" aria-label={h} style={{ left: Math.max(12, Math.min(at.x, innerWidth - 384)), top: at.y + at.h + 16 }}><h3>{h}</h3><p>{p}</p><div className="acts"><button type="button" className="slab" ref={next} onClick={() => last ? end() : ui.set({ tour: tour + 1 })}>{last ? 'Done' : 'Next'}</button>{!last && <button type="button" className="txtb" onClick={end}>Skip</button>}<span>{tour + 1} of {TOUR.length}</span></div></div></div>;
}

/* Asked once: may we count visits? The answer is kept under the same name as on the older site. */
export const CONSENT = 'phishx_cookie_consent';
const grant = ok => { if (window.gtag) window.gtag('consent', 'update', { analytics_storage: ok ? 'granted' : 'denied' }); };
function Moments() {
  const path = usePathname(), { waking } = useMe();
  useEffect(() => {
    if (keep.get(CONSENT)) return; const t = setTimeout(() => strip({ id: 'cookies', label: 'Cookies', text: 'PhishX uses a cookie to keep you logged in, and Google Analytics to count visits. No ads.', acts: [{ name: 'Allow both', go() { keep.set(CONSENT, 'accepted'); grant(true); } }, { name: 'Only the login one', go() { keep.set(CONSENT, 'declined'); grant(false); } }] }), 1500); return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (waking) return strip({ id: 'cold', up: true, label: 'Server', text: <><b>The server is waking up.</b> It sleeps when nobody is using it, so the first answer can take up to a minute.</> }); }, [waking]);
  // The tour is offered on the start page, once the cookie question is out of the way.
  useEffect(() => {
    if (path !== '/' || keep.get(TOUR_KEY)) return; const t = setInterval(() => { const s = ui.get(); if (!keep.get(CONSENT) || s.strips.length || s.menu || s.ask || stage.turn || scrollY > 40) return; clearInterval(t); strip({ id: 'tour', label: 'Tour', text: <><b>First time here?</b> Five quick stops show you around.</>, acts: [{ name: 'Show me', go() { ui.set({ tour: 0 }); } }, { name: 'No thanks', go() { keep.set(TOUR_KEY, 'true'); } }] }); }, 2500); return () => { clearInterval(t); unstrip('tour'); };
  }, [path]);
  return null;
}
export default function Overlays() { return <><Moments /><Strips /><Ask /><Tour /><Toast /></>; }
