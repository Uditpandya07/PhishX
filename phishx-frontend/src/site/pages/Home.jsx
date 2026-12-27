'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Room from '../parts/Room';
import Word from '../parts/Word';
import Go from '../parts/Go';
import Scanner from '../parts/Scanner';
import { useOnce, useStage, setMotion } from '../parts/hooks';
import { makeWalk } from '../engine/walk';

import { look } from '../lib/scan';
import { strip } from '../lib/ui';

/* Addresses people may still have from the older site. */
const OLD = { pricing: '/pricing', admin: '/admin', privacy: '/privacy', terms: '/terms', legal: '/privacy', creator: '/creator', api: '/developers', docs: '/docs', documentation: '/docs', vision: '/vision', news: '/cyberpulse', cyberpulse: '/cyberpulse', intel: '/intel', analytics: '/intel', scanner: '/scanner', dashboard: '/scanner', history: '/history', settings: '/account', journey: '/journey', extension: '/extension', security: '/security', phyloc: '/phyloc', login: '/login', signup: '/signup' };
const ELSE = [['/docs', 'The model', '22 measurements and 50 trees, tested on 101,439 links it had never seen.'], ['/history', 'History', 'Every link you checked, as a street of buildings. Export it as a report.'], ['/cyberpulse', 'CyberPulse', 'What security people are reading, refreshed while you are here.'], ['/phyloc', 'Phyloc', 'The same question for email addresses: who is behind this one?'], ['/account/alerts', 'Alerts', 'Each phishing verdict, sent to Slack, Teams or Discord.'], ['/extension', 'Extension', 'Checks pages as you open them. Still being built.']];

export default function Home() {
  const router = useRouter(), view = useOnce(() => makeWalk(true, { face: look })), { still, failed, ready } = useStage(), list = useRef(null), [gone, setGone] = useState(false);
  // The sign to scroll has done its work once you do.
  useEffect(() => { const f = () => { if (scrollY > 24) { setGone(true); removeEventListener('scroll', f); } }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search), clean = () => history.replaceState(history.state, '', '/'), to = OLD[location.hash.slice(1).toLowerCase()];
    if (to) { to === '/phyloc' ? location.replace(to) : router.replace(to, { scroll: false }); return; }
    if (q.get('verified') === 'true') { clean(); strip({ id: 'mail', up: true, text: <><b>Your email is confirmed.</b> Everything is open to you now.</> }); }
    const err = q.get('error'); if (err) { clean(); strip({ id: 'mail', up: true, text: err === 'verification_failed' ? <><b>That link did not work.</b> It may have expired. Please try again.</> : err === 'google_auth_failed' ? <><b>Google did not log you in.</b> Please try again, or use your email and password.</> : <><b>Something went wrong.</b> Please try again.</>, acts: err === 'google_auth_failed' ? [{ name: 'Log in', go: () => router.push('/login', { scroll: false }) }, { name: 'Close' }] : undefined }); }
  }, []);
  // The rows stand with their other side to you, then turn round one after the other.
  useEffect(() => { const e = list.current; if (still || failed || !ready || !e) return; const rows = [...e.children], io = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; io.disconnect(); rows.forEach((a, i) => setTimeout(() => a.classList.remove('turned'), 380 + i * 120)); }, { threshold: .5 }); if (e.getBoundingClientRect().top > innerHeight) { rows.forEach(a => a.classList.add('turned')); io.observe(e); } return () => { io.disconnect(); rows.forEach(a => a.classList.remove('turned')); }; }, [still, failed, ready]);
  return <Room id="/" view={view} bare className="home">
    <div className="track">
      <div className="wall"><Word word="REAL" tint="#fff" h={.47} stage={false} className="hero" /><div className="beat"><h1>Every link has a side you’re meant to see.</h1><p>PhishX walks around to the other one.</p><div className="acts"><Go className="slab" to="/scanner">Check a link</Go><Go className="line" to="/phyloc">Check an email</Go>{still && !failed && <button type="button" className="line" onClick={() => { setMotion(true); view.play(); }}>Turn motion on</button>}</div></div><button type="button" className={'down' + (gone ? ' gone' : '')} aria-label="Scroll down" onClick={() => view.next()}><span>Scroll</span><svg viewBox="0 0 34 50" aria-hidden="true"><path d="M3 3 17 15 31 3" /><path d="M3 18 17 30 31 18" /><path d="M3 33 17 45 31 33" /></svg></button></div>
      <div className="wall ink"><div className="beat"><h2>And a side you’re not.</h2><p className="url"><b className="say">paypal</b>.secure-billing.<b className="own">weebly.com</b>/update</p><p>It says PayPal. It’s a page on weebly.com, which anyone can make for free.</p></div></div>
      <div className="wall ink"><div className="beat high"><h2>So we measure it.</h2><p>PhishX takes 22 measurements of the address itself. These towers are that link, one per measurement.</p></div></div>
      <div className="wall"><div className="beat"><div className="count"><span>46</span><small>of 50</small></div><h2>trees say phishing.</h2><p>Each tree in the model learned from real and fake links. Together they put this one at 87% risk.</p></div></div>
      <div className="labels" aria-hidden="true" />
      <button className="walk" type="button" aria-label="Go to the next side" onClick={() => view.next()}><svg viewBox="-31 -31 62 62" aria-hidden="true"><path d="M-26 27H26" stroke="#1b45f0" strokeWidth="7" /><path d="M27-26V26" stroke="#ff4a26" strokeWidth="7" /><path d="M-26-27H26" stroke="#dfe6f1" strokeWidth="7" /><path d="M-27-26V26" stroke="#0e1021" strokeWidth="7" /><path d="M-30.5-30.5H30.5V30.5H-30.5ZM-23.5-23.5H23.5V23.5H-23.5Z" fill="none" stroke="currentColor" strokeWidth="1" /><path d="M-6-6H6V6H-6Z" fill="currentColor" /><circle className="dot" r="4.5" cy="15" fill="currentColor" /></svg><span>Walk around it</span></button>
    </div>
    <Scanner />
    <section className="wrap more"><h2>What else is in the building</h2><div className="prisms" ref={list}>{ELSE.map(([a, n, d]) => <Go key={a} to={a}><span className="pr"><b>{n}</b><i>{d}</i></span></Go>)}</div></section>
  </Room>;
}
