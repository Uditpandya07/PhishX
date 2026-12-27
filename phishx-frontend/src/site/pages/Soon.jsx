'use client';
import { useEffect, useRef, useState } from 'react';
import { stage } from '../engine/stage';
import { makeSoon } from '../engine/soon';
import { toast } from '../lib/ui';
import { useOnce } from '../parts/hooks';
import { Lede } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';

export function Extension() {
  const view = useOnce(makeSoon);
  return <Room id="/extension" view={view}><div className="wrap"><Lede h="The extension is still being built."><p>It checks every page you open, in the background, so you don’t have to paste anything.</p><div className="acts"><Go className="slab" to="/scanner">Check a link by hand</Go></div></Lede></div>
    <div className="wrap band duo text"><section><h2>What it will do</h2><ul className="has"><li>Check a page as soon as it finishes loading</li><li>Stop you before you type a password on a site it does not know</li><li>Warn with a banner, a notification or a sound, whichever you pick</li><li>Keep your own list of trusted and blocked sites</li></ul></section><section><h2>How strict it will be</h2><ul className="has"><li><b>Aggressive</b> warns from 70% risk</li><li><b>Standard</b> warns from 80%</li><li><b>Strict</b> warns from 90%</li></ul><p>It starts with a 15-day free trial.</p></section></div><div className="band" /></Room>;
}
export function Developers() {
  const view = useOnce(makeSoon);
  return <Room id="/developers" view={view}><div className="wrap"><Lede h="The API is still being built."><p>Your own code will be able to ask PhishX about a link and get the verdict, the risk and the reasons back.</p><div className="acts"><Go className="slab" to="/docs">Read how it decides</Go></div></Lede></div>
    <div className="wrap band duo text"><section><h2>What works today</h2><ul className="has"><li>Alerts: phishing verdicts sent to Slack, Teams or Discord, with <Go to="/account/alerts">Pro</Go></li><li>API keys: made in <Go to="/account/keys">your account</Go> with Pro, ready for the day it opens</li></ul></section><section><h2>What an answer will hold</h2><ul className="has"><li>The verdict: safe, suspicious or phishing</li><li>The risk, from 0 to 100</li><li>The measurements and the reasons</li></ul></section></div><div className="band" /></Room>;
}
export function Security() {
  const view = useOnce(makeSoon);
  return <Room id="/security" view={view}><div className="wrap"><Lede h="This page is still being written."><p>It will show how PhishX protects accounts, checks and keys. The <Go to="/privacy">privacy policy</Go> already says what is stored.</p></Lede></div>
    <div className="wrap band duo text"><section><h2>True today</h2><ul className="has"><li>Everything travels over https</li><li>Your history can only be opened with your account</li><li>API keys are stored as a fingerprint, never as the key itself</li></ul></section><section><h2>Yours to decide</h2><ul className="has"><li>Whether your checks <Go to="/account/data">help train the model</Go></li><li>When to clear your history or delete your account</li></ul></section></div><div className="band" /></Room>;
}

/* ---------- the launch film ---------- */
const PARTS = [[0, 'Why ordinary checks miss things'], [4, 'A link checked live, with the analyst'], [9.5, 'Three layers of proof'], [15, 'Before and after'], [20.5, 'Everywhere it runs'], [25.5, 'Sign-off']];
export function Film() {
  const v = useRef(null), [on, setOn] = useState(-1), [gone, setGone] = useState(false);
  const meta = () => v.current.readyState ? 0 : new Promise((r, no) => { v.current.addEventListener('loadedmetadata', r, { once: true }); setTimeout(no, 15000); });
  async function play(t) { const e = v.current; if (gone) return; e.scrollIntoView({ behavior: stage.still ? 'auto' : 'smooth', block: 'center' }); try { e.play().catch(() => 0); if (t != null) { await meta(); e.currentTime = t; } await e.play(); } catch { if (e.paused) toast('Press play on the film.'); } }
  useEffect(() => { const e = v.current; if (e.error || e.networkState === 3) setGone(true); return () => e.pause(); }, []);
  return <Room id="/film" h={.42} className="filmr"><div className="wrap"><Lede h="PhishX in 30 seconds."><p>The film has no spoken text.</p><div className="acts"><button type="button" className="slab" disabled={gone} onClick={() => play()}>Play the film</button>{!gone && <a className="line" href="/phishx-launch.mp4" download>Download it</a>}</div></Lede></div>
    <div className="wrap band film"><div>{gone && <p className="sample">The film is not on this server right now.</p>}<video ref={v} poster="/launch-poster.png" controls playsInline preload="none" hidden={gone} onTimeUpdate={e => { const t = e.currentTarget.currentTime; let k = -1; if (t > 0) PARTS.forEach((p, i) => { if (t >= p[0]) k = i; }); setOn(k); }}><source src="/phishx-launch.mp4" type="video/mp4" onError={() => setGone(true)} /></video></div>
      <ol>{PARTS.map(([t, n], i) => <li key={t}><button type="button" data-on={i === on ? '' : undefined} disabled={gone} onClick={() => play(t)}><span className="num">0:{String(Math.floor(t)).padStart(2, '0')}</span>{n}</button></li>)}</ol></div><div className="band" /></Room>;
}
