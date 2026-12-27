'use client';
import { useEffect, useRef } from 'react';
import { EXAMPLES } from '../lib/links';
import { useScan, present } from '../lib/scan';
import { stage } from '../engine/stage';
import { useStage } from './hooks';
import Go from './Go';

const STEPS = [['Known sites', '10,467 names'], ['Firm rules', 'Six patterns'], ['The page itself', 'Opened for 1.5 seconds'], ['The model', '22 measurements, 50 trees']], STOP = { known: 1, rule: 2, page: 3, model: 4 };
const NAME = { phishing: 'Phishing', suspicious: 'Suspicious', safe: 'Looks safe' };
/* How far each link had to go before the answer was sure. The link that was just checked runs along with the examples. */
export default function Runs() {
  const { phase, result } = useScan(), { still } = useStage(), box = useRef(null), mine = phase === 'done' && result && !result.example ? [{ name: 'Your link', url: result.url, result, mine: true }] : [];
  useEffect(() => { const e = box.current; if (still || e.getBoundingClientRect().top < innerHeight * .8) return; e.dataset.wait = ''; const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { delete e.dataset.wait; io.disconnect(); } }, { threshold: .35 }); io.observe(e); return () => { io.disconnect(); delete e.dataset.wait; }; }, [still]);
  const open = v => { scrollTo({ top: 0, behavior: stage.still ? 'auto' : 'smooth' }); if (!v.mine) present(v.url, v.result); };
  return <section className="wrap more runs"><h2>How far a link has to go</h2><p>The check stops as soon as one step is sure. These are real results. Pick one to see it from both sides.</p>
    <div className="rgrid" ref={box}><div className="rh" aria-hidden="true"><span />{STEPS.map(([n, t]) => <span key={n}><b>{n}</b>{t}</span>)}<span /></div>
      {[...mine, ...EXAMPLES].map((v, i) => { const r = v.result, n = STOP[r.how]; return <button key={v.mine ? 'mine' : v.url} type="button" onClick={() => open(v)} style={{ '--n': n, '--d': i }} data-v={r.verdict}><span className="who"><b>{v.name}</b><span className="mono">{v.url}</span></span><span className="lane"><i /></span><span className="end"><b className="num">{r.risk}</b><span>{NAME[r.verdict]}<small>{n === 4 ? 'Went all the way to the model' : `Decided by ${n === 1 ? 'the list of known sites' : n === 2 ? 'a firm rule' : 'the page itself'}`}</small></span></span></button>; })}</div>
    <p className="note">The number is the risk out of 100. <Go to="/docs">Read how each step works</Go></p></section>;
}
