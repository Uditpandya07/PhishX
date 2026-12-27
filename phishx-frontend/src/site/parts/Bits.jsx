'use client';
import { useEffect, useRef, useState } from 'react';
import { stage } from '../engine/stage';
import { RULES } from '../lib/me';
import { useStage } from './hooks';
import Go from './Go';

/* The line under the big word: a sentence on the left, what you can do about it on the right. */
export const Lede = ({ h, children }) => <div className="lede"><h1>{h}</h1><div>{children}</div></div>;
/* Pages that are two sides of the same thing. */
export const Sides = ({ list, here, label }) => <nav className="sides" aria-label={label}>{list.map(([id, n]) => <Go key={id} to={id} {...(id === here ? { 'aria-current': 'page' } : {})}>{n}</Go>)}</nav>;
/* A small set of buttons of which one is on. */
export const Pick = ({ list, on, set, label }) => <div className="sides" role="group" aria-label={label}>{list.map(([k, n]) => <button key={k} type="button" aria-pressed={on === k} onClick={() => set(k)}>{n}</button>)}</div>;

export function Field({ id, label, hint, tip, bad, ...p }) {
  return <div className="field"><label htmlFor={id}>{label}{hint}</label><input id={id} name={id} aria-invalid={bad ? true : undefined} aria-describedby={bad ? id + '-b' : undefined} {...p} />{tip && <p className="tip">{tip}</p>}{bad && <p className="err" id={id + '-b'}>{bad}</p>}</div>;
}
/* A password with a way to look at it, and the rules it has to meet. */
export function Pass({ id, label, hint, rules, value, onChange, bad, ...p }) {
  const [seen, see] = useState(false);
  return <div className="field"><label htmlFor={id}>{label}{hint}</label><div className="in2"><input id={id} name={id} type={seen ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} aria-invalid={bad ? true : undefined} aria-describedby={[rules && id + '-r', bad && id + '-b'].filter(Boolean).join(' ') || undefined} {...p} /><button type="button" aria-label={(seen ? 'Hide ' : 'Show ') + label.toLowerCase()} onClick={() => see(!seen)}>{seen ? 'Hide' : 'Show'}</button></div>
    {rules && <ul className="rules" id={id + '-r'}>{RULES.map(([n, ok]) => <li key={n} className={ok(value) ? 'ok' : ''}>{n}{ok(value) && <span className="vh">, done</span>}</li>)}</ul>}{bad && <p className="err" id={id + '-b'}>{bad}</p>}</div>;
}
export const Toggle = ({ id, on, set, name, off, children }) => <label className="tog" htmlFor={id}><span><b>{name}</b>{children}</span><input type="checkbox" role="switch" id={id} checked={on} disabled={off} onChange={e => set(e.target.checked)} /><i aria-hidden="true" /></label>;

/* The side menu of a long page: it follows you while you read. */
export function Doc({ list, className = '', children }) {
  const box = useRef(null), [on, setOn] = useState(0), { turning } = useStage();
  useEffect(() => {
    if (turning) return; const go = () => { const s = box.current ? box.current.querySelectorAll('section') : []; let k = 0; s.forEach((x, i) => { if (x.getBoundingClientRect().top < 140) k = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) k = s.length - 1; setOn(Math.max(0, k)); };
    go(); addEventListener('scroll', go, { passive: true }); return () => removeEventListener('scroll', go);
  }, [turning]);
  const to = i => box.current.querySelectorAll('section')[i].scrollIntoView({ behavior: stage.still ? 'auto' : 'smooth', block: 'start' });
  return <div className={'wrap doc ' + className}><nav aria-label="On this page">{list.map((n, i) => <button key={n} type="button" data-on={i === on ? '' : undefined} onClick={() => to(i)}>{n}</button>)}</nav><div ref={box}>{children}</div></div>;
}
/* How long ago, in words. */
export function ago(t) {
  const m = Math.max(0, (Date.now() - t) / 6e4), n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'} ago`; if (m < 1) return 'just now'; if (m < 60) return n(Math.round(m), 'minute'); const h = m / 60; if (h < 23.5) return n(Math.round(h), 'hour'); const d = h / 24; if (d < 30) return n(Math.max(1, Math.round(d)), 'day'); if (d < 365) return n(Math.round(d / 30.4), 'month'); return n(Math.round(d / 365), 'year');
}
export const nf = n => Number(n || 0).toLocaleString('en-US');
/* Runs something every so often, but not while the tab is in the background. */
export function useEvery(ms, f) { const g = useRef(f); useEffect(() => { g.current = f; }); useEffect(() => { const t = setInterval(() => { if (!document.hidden) g.current(); }, ms); return () => clearInterval(t); }, [ms]); }
/* A line that says a list is on its way, empty or broken. */
export const Wait = ({ children }) => <p className="wait1" role="status">{children}</p>;
export const Oops = ({ text, again }) => <div className="guest" role="alert"><p>{text}</p>{again && <div className="acts"><button type="button" className="line" onClick={again}>Try again</button></div>}</div>;
