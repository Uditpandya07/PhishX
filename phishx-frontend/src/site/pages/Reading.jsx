'use client';
import { useMemo, useState } from 'react';
import { stage } from '../engine/stage';
import { makeWalker, inkClass } from '../engine/walker';
import { JOURNEY, VISION } from '../lib/story';
import { PRIVACY, TERMS } from '../lib/legal';
import { EXAMPLES, FEATURES, USUAL, YESNO, features, normalize, valid, value, telling } from '../lib/links';
import { api, why } from '../lib/api';
import { useMe, wants } from '../lib/me';
import { copy } from '../lib/ui';
import { useHere, useOnce } from '../parts/hooks';
import { Lede, Sides, Doc } from '../parts/Bits';
import Room from '../parts/Room';
import Word from '../parts/Word';
import Go from '../parts/Go';
import { useSend } from './Login';

/* ---------- how it decides ---------- */
const DOC = ['What happens to a link', 'The 22 measurements', 'Reading the score', 'How often it is right', 'Alerts by webhook', 'What comes next'];
const Hundred = ({ n }) => <div className="hundred" aria-hidden="true">{Array.from({ length: 100 }, (_, i) => <i key={i} className={i < n ? 'y' : ''} />)}</div>;
const NOTE = `{
  "text": "PhishX Alert: A high-risk phishing URL was detected!\\n\\nURL: http://192.168.4.21/bank/login\\nRisk Score: 99.0%\\nAI Explanation: ..."
}`;
/* The boxes that look more like a fake link than a real one, at most four of them. */
function odd(x) { const far = i => { const m = USUAL[i]; if (!m) return false; const [r, f] = m; return YESNO.has(i) ? !!x[i] && f > r : f > r + .4 && x[i] >= f; }; return new Set(telling(x).filter(far).slice(0, 4)); }
export function Docs() {
  const [url, setUrl] = useState('paypal.secure-billing.weebly.com/update'), ok = valid(url), x = useMemo(() => ok ? features(normalize(url)) : null, [url, ok]), hot = useMemo(() => x ? odd(x) : new Set(), [x]), [ex, setEx] = useState(0), e = EXAMPLES[ex].result;
  return <Room id="/docs" h={.4}><div className="wrap"><Lede h="How PhishX decides."><p>From the moment you paste a link to the word on the wall.</p></Lede></div><Doc list={DOC}>
    <section><h2>{DOC[0]}</h2><ol className="path"><li><b>Is it a known site?</b> 10,467 names are on a list. If the link is one of them, the check stops here.</li><li><b>Does it break a firm rule?</b> Six patterns settle it alone: a bare IP address, a misspelled brand, look-alike letters, a cheap ending with a word like “login”, three or more subdomains with such a word, or a double slash in the path.</li><li><b>What does the page do?</b> PhishX opens the page for up to 1.5 seconds. It looks for password boxes and for a brand name in the title that does not match the site.</li><li><b>What do the trees say?</b> 22 measurements go into 50 decision trees. Their average is the risk score.</li><li><b>Who else knows it?</b> VirusTotal and the domain’s registration date add outside evidence, and Gemini writes the explanation.</li></ol></section>
    <section><h2>{DOC[1]}</h2><p>All of them come from the address itself, so they work even when the page is offline. Type any address and watch them change. The red boxes look more like fake links than real ones.</p><div className="field"><label htmlFor="dl">An address to measure</label><input id="dl" className="mono" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={2048} value={url} onChange={v => setUrl(v.target.value)} /></div><div className="m22">{FEATURES.map((f, i) => <div key={f[0]} className={hot.has(i) ? 'hot' : ''}><b className="num">{x ? value(x, i) : '–'}</b><span>{f[0]}</span></div>)}</div><p className="note gap">Nothing you type here is sent anywhere. For a verdict, use the <Go to="/scanner">scanner</Go>.</p></section>
    <section><h2>{DOC[2]}</h2><div className="scale" aria-hidden="true"><i style={{ width: '40%' }}><b>Safe</b>0 to 39</i><i style={{ width: '30%' }}><b>Suspicious</b>40 to 69</i><i style={{ width: '30%' }}><b>Phishing</b>70 to 100</i><span style={{ left: e.risk + '%' }} /></div><p aria-live="polite">{EXAMPLES[ex].name}: {e.risk} of 100. {e.say}</p><div className="txt exs">{EXAMPLES.map((v, i) => <button key={v.name} type="button" aria-pressed={i === ex} onClick={() => setEx(i)}>{v.name}</button>)}</div><p>Safe means nothing stood out. It is not a promise. If you did not expect the link, go to the site yourself.</p></section>
    <section><h2>{DOC[3]}</h2><p>The model was tested on 101,439 links it had never seen.</p><div className="twin"><div><Hundred n={75} /><p><b>75 of 100</b> links it calls phishing really are. The other 25 are false alarms.</p></div><div><Hundred n={76} /><p><b>76 of 100</b> phishing links are caught. The other 24 slip through, which is why the other checks exist.</p></div></div><p className="note">Precision 0.754, recall 0.764, F1 0.759, PR-AUC 0.861. An answer from the model takes about 23 ms.</p></section>
    <section><h2>{DOC[4]}</h2><p>When a link is phishing, PhishX sends one JSON message to the address you set in <Go to="/account/alerts">Alerts</Go>. Slack, Teams and Discord addresses are accepted, over https only. Alerts come with Pro.</p><div className="codebox"><button type="button" className="txtb" onClick={() => copy(NOTE)}>Copy</button><pre className="code">{NOTE}</pre></div></section>
    <section><h2>{DOC[5]}</h2><p>The <Go to="/developers">developer API</Go> is still being built. Its documentation will appear here once the endpoints are final.</p><p className="note">Version 2.0.0, build 2026.07.05. Runs on FastAPI, a random forest, React 19 and Neon Postgres.</p></section>
  </Doc></Room>;
}

/* ---------- privacy and terms ---------- */
export function Legal({ terms }) {
  const list = terms ? TERMS : PRIVACY, id = terms ? '/terms' : '/privacy';
  return <Room id={id} h={.3}><div className="wrap"><Lede h={terms ? 'Terms of service.' : 'Privacy policy.'}><p>{terms ? 'What you agree to when you use PhishX.' : 'What PhishX keeps, why, and how to have it removed.'}</p><p>In force since 23 April 2026. PhishX is run by Udit Pandya.</p><Sides list={[['/privacy', 'Privacy'], ['/terms', 'Terms']]} here={id} label="Legal" /></Lede></div>
    <Doc className="law" list={list.map(s => s[0])}>{list.map(([h, ...ps]) => <section key={h}><h2>{h}</h2>{ps.map((p, i) => <p key={i}>{p}</p>)}</section>)}<div className="acts"><Go className="line" to="/contact">Contact support</Go></div></Doc><div className="band" /></Room>;
}

/* ---------- pages you walk through: a new word at every corner ---------- */
function Steps({ id, steps, index }) {
  const view = useOnce(() => makeWalker(steps));
  return <Room id={id} view={view} bare><div className="track walkt"><div className="pin"><Word word={steps[0].word} tint={steps[0].tint} h={.46} />{steps.map((s, i) => { const H = i ? 'h2' : 'h1'; return <article key={s.word} className={'wall' + inkClass(s.room)}><div className="beat"><H>{s.h}</H><p>{s.p}</p>{s.date && <p className="date">{s.date}</p>}</div></article>; })}{index && <nav className="idx" aria-label={index}>{steps.map((s, i) => <button key={s.word} type="button" data-k={i} aria-label={s.date}>{s.word}</button>)}</nav>}</div></div></Room>;
}
export const Vision = () => <Steps id="/vision" steps={VISION} />;
export const Journey = () => <Steps id="/journey" steps={JOURNEY} index="Months" />;

/* ---------- the creator ---------- */
export function Creator() {
  return <Room id="/creator" h={.4}><div className="wrap"><Lede h="Udit Pandya builds PhishX."><p>Founder and lead developer, B.Tech CSE. Full-stack developer and security researcher.</p></Lede></div>
    <div className="wrap band duo text"><section><h2>The work</h2><p>PhishX was a chance to bring machine learning and clear web design together: a backend that scales, a random forest that reads addresses, and an interface that explains what it found.</p><p>Keeping the backend in step, measuring links in real time and tuning the model were the hard parts, and the rewarding ones.</p></section><section><h2>The aim</h2><p>Security tools should be clear, open to everyone and reliable. PhishX gives people plain risk signals, so they can judge a suspicious link with better context.</p><p>The model keeps changing as the web and the tricks on it change.</p></section></div>
    <div className="wrap band links">{[['https://github.com/Uditpandya07', 'GitHub'], ['https://www.linkedin.com/in/uditpandya07/', 'LinkedIn'], ['https://uditpandya.vercel.app/', 'Portfolio'], ['https://uditpandya.vercel.app/#contact', 'Get in touch'], ['https://phishtra.amplify.app/', 'Phishtra, the other project']].map(([u, n]) => <a key={u} href={u} target="_blank" rel="noreferrer">{n}</a>)}</div></Room>;
}

/* ---------- contact ---------- */
export function Contact() {
  const [text, setText] = useState(''), { busy, err, setErr, send } = useSend(), { user, ready } = useMe(), here = useHere(), guest = here && ready && !user;
  const go = async e => { e.preventDefault(); if (!text.trim()) return setErr('Write a few words first.'); await send(async () => { await api.post('/contact/submit', { query_text: text.trim() }); stage.navigate('/contact/sent'); }, x => why(x, 'Your message could not be sent. Please try again.')); };
  return <Room id="/contact" h={.36}><div className="wrap"><Lede h="Tell us what happened."><p>A wrong verdict, a bill, a question. A person reads it and answers by email.</p></Lede></div>
    <div className="wrap two">{guest ? <div><h2>Log in first.</h2><p className="after">Then we know where to send the answer.</p><div className="acts"><Go className="slab" to="/login" onClick={() => wants('/contact')}>Log in</Go><Go className="line" to="/signup" onClick={() => wants('/contact')}>Create an account</Go></div></div>
      : <form className="form" noValidate onSubmit={go}><div className="field"><label htmlFor="cm">Your message <span className="num">{text.length} of 1,000</span></label><textarea id="cm" rows={7} maxLength={1000} value={text} onChange={e => setText(e.target.value)} /></div>{user && <p className="note tight">The answer goes to {user.email}.</p>}{err && <p className="err" role="alert">{err}</p>}<div className="acts"><button className="slab" disabled={busy}>{busy ? 'Sending' : 'Send'}</button></div></form>}
      <div className="addrbox"><h2>Faster than writing</h2><ul className="has"><li>A verdict looks wrong? Use the report button under it in the <Go to="/scanner">scanner</Go>.</li><li>Alerts not arriving? Check the webhook in <Go to="/account/alerts">Alerts</Go>.</li><li>Want to leave? You can do that in <Go to="/account/data">Your data</Go>.</li></ul></div></div><div className="band" /></Room>;
}
export const Sent = () => <Room id="/contact/sent" h={.36}><div className="wrap"><Lede h="Got it. We’ll answer by email."><p>Your message is with us.</p><div className="acts"><Go className="slab" to="/">Back to the start</Go><Go className="line" to="/contact">Write another</Go></div></Lede></div><div className="band" /></Room>;

const asTyped = () => { try { return decodeURI(location.pathname).slice(0, 60); } catch { return location.pathname.slice(0, 60); } };
export function Lost() {
  const here = useHere();
  return <Room id="lost" h={.42}><div className="wrap"><Lede h="There is no room here."><p>{here ? <>The address <span className="mono">{asTyped()}</span> leads nowhere.</> : 'This address leads nowhere.'} It may be old or mistyped.</p><div className="acts"><Go className="slab" to="/">Go to the start</Go><Go className="line" to="/contact">Tell us about it</Go></div></Lede></div><div className="band" /></Room>;
}
