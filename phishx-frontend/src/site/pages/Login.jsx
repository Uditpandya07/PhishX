'use client';
import { useEffect, useRef, useState } from 'react';
import { stage } from '../engine/stage';
import { makeDoors } from '../engine/doors';
import { logIn, signUp, logOut, useMe, firstName, googleURL, viaGoogle, wanted, strong } from '../lib/me';
import { api, why, broke } from '../lib/api';
import { keep } from '../lib/store';
import { ask, toast } from '../lib/ui';
import { PLANS } from '../lib/pay';
import { HOME } from '../rooms';
import { useHere, useOnce } from '../parts/hooks';
import { Lede, Sides, Field, Pass } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';

const TWO = [['/login', 'Log in'], ['/signup', 'Create an account']], MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/* Asks for the address and has the server send a link. The answer is the same whether or not the account exists. */
export async function forgot(email = '') {
  const f = await ask({ title: 'Set a new password', text: 'We send you a link that works for one hour.', fields: <Field id="fe" label="Email" type="email" autoComplete="email" defaultValue={email} placeholder="name@example.com" />, check: d => MAIL.test((d.get('fe') || '').trim()) ? '' : 'That does not look like an email address.', yes: 'Send the link' });
  if (!f) return; try { await api.post('/auth/forgot-password', { email: f.get('fe').trim() }); toast('If that address has an account, the link is on its way. It may land in spam.'); } catch (e) { toast(why(e, 'The email could not be sent.')); }
}
/* Runs a form's request once at a time and keeps what went wrong next to the button. */
export function useSend() { const [busy, setBusy] = useState(false), [err, setErr] = useState(''); return { busy, err, setErr, async send(f, fallback) { if (busy) return false; setBusy(true); setErr(''); try { await f(); setBusy(false); return true; } catch (e) { setErr(typeof fallback === 'function' ? fallback(e) : why(e, fallback)); setBusy(false); return false; } } }; }
const Err = ({ text }) => text ? <p className="err" role="alert">{text}</p> : null;
const Google = () => <a className="line" href={googleURL()} onClick={viaGoogle}>Continue with Google</a>;
/* Someone who is already in sees that, not another form. */
const already = (id, user, view) => <Room id={id} h={.34} view={view}><div className="wrap"><Lede h={`You are logged in${firstName(user) ? ', ' + firstName(user) : ''}.`}><p>As {user.email}.</p><div className="acts"><Go className="slab" to="/scanner">Check a link</Go><button type="button" className="line" onClick={async () => { await logOut(); toast('You are logged out.'); }}>Log out</button></div></Lede></div><div className="band" /></Room>;

export function Login() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), { busy, err, setErr, send } = useSend(), { user } = useMe(), here = useHere(), going = useRef(false), doors = useOnce(makeDoors), type = (set, was) => v => { if (v.length !== was.length) doors.type(v.length - was.length); set(v); };
  if (here && user && !going.current && !busy) return already('/login', user, doors);
  const go = async e => {
    e.preventDefault(); if (!MAIL.test(email.trim())) { doors.rattle(); return setErr('That does not look like an email address.'); } if (!pw) { doors.rattle(); return setErr('Type your password.'); } going.current = true;
    const ok = await send(async () => { const u = await logIn(email, pw); await doors.pass(); toast(`Welcome back${firstName(u) ? ', ' + firstName(u) : ''}.`); stage.navigate(wanted()); }, x => broke(x) ? 'The server could not log you in. Try again in a minute. If you made your account with Google, use the Google button.' : why(x, 'We could not log you in.')); if (!ok) { going.current = false; doors.rattle(); }
  };
  return <Room id="/login" h={.34} view={doors}><div className="wrap"><Lede h="Welcome back."><Sides list={TWO} here="/login" label="Account" /></Lede></div>
    <div className="wrap two"><form className="form" noValidate onSubmit={go}><Field id="le" label="Email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={e => type(setEmail, email)(e.target.value)} /><Pass id="lp" label="Password" autoComplete="current-password" value={pw} onChange={type(setPw, pw)} hint={<button type="button" className="txtb" onClick={() => forgot(email.trim())}>Forgot it?</button>} /><Err text={err} /><div className="acts"><button className="slab" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button><Google /></div></form>
      <div className="addrbox"><h2>Look up before you type.</h2><p>A fake copy of this page would look the same. The address would not. The real one ends in this name:</p><p className="url"><b className="own">{HOME}</b></p></div></div><div className="band" /></Room>;
}

export function Signup() {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [pw, setPw] = useState(''), [yes, setYes] = useState(false), { busy, err, setErr, send } = useSend(), { user } = useMe(), here = useHere(), going = useRef(false);
  if (here && user && !going.current && !busy) return already('/signup', user);
  const go = async e => {
    e.preventDefault(); if (!name.trim()) return setErr('Tell us your name.'); if (!MAIL.test(email.trim())) return setErr('That does not look like an email address.'); if (!strong(pw)) return setErr('The password does not meet all four rules yet.'); if (!yes) return setErr('Tick the box to agree to the terms first.'); going.current = true;
    const ok = await send(async () => { await signUp(name, email, pw); toast(`Your account is ready${name.trim() ? ', ' + name.trim().split(/\s+/)[0] : ''}.`); stage.navigate(wanted()); }, x => /already exists/.test(x?.response?.data?.detail || '') ? 'This email already has an account. Log in instead, or choose “Forgot it?” there.' : why(x, 'The account could not be created.')); if (!ok) going.current = false;
  };
  return <Room id="/signup" h={.34}><div className="wrap"><Lede h="Make an account."><Sides list={TWO} here="/signup" label="Account" /></Lede></div>
    <div className="wrap two"><form className="form" noValidate onSubmit={go}><Field id="sn" label="Full name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} /><Field id="se" label="Email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} /><Pass id="sp" label="Password" autoComplete="new-password" rules value={pw} onChange={setPw} />
      <label className="check"><input type="checkbox" checked={yes} onChange={e => setYes(e.target.checked)} /><span>I agree to the <Go to="/terms">terms</Go> and the <Go to="/privacy">privacy policy</Go>.</span></label><Err text={err} /><div className="acts"><button className="slab" disabled={busy}>{busy ? 'Creating it' : 'Create account'}</button><Google /></div></form>
      <div className="addrbox"><h2>What you get for free</h2><ul className="has">{PLANS.free.has.map(x => <li key={x}>{x}</li>)}</ul></div></div><div className="band" /></Room>;
}

/* Opened from the link in the email. The secret in that link was moved out of the address bar before the page loaded. */
export function Reset() {
  const [token, setToken] = useState(null), [a, setA] = useState(''), [b, setB] = useState(''), { busy, err, setErr, send } = useSend();
  useEffect(() => { setToken(keep.get('phishx_reset', true) || ''); }, []);
  const go = async e => {
    e.preventDefault(); if (!strong(a)) return setErr('The password does not meet all four rules yet.'); if (a !== b) return setErr('The two passwords are not the same.');
    await send(async () => { await api.post('/auth/reset-password', { token, new_password: a }); keep.drop('phishx_reset', true); toast('Your new password works from now on. Log in with it.'); stage.navigate('/login'); }, x => x?.response?.status === 400 ? 'This link has expired or was already used. Ask for a new one.' : why(x));
  };
  if (token === '') return <Room id="/reset-password" h={.34}><div className="wrap"><Lede h="This page needs the link from our email."><p>Open the newest email from PhishX and use the link in it. It works for one hour.</p><div className="acts"><button type="button" className="slab" onClick={() => forgot()}>Send me a new link</button><Go className="line" to="/login">Log in</Go></div></Lede></div><div className="band" /></Room>;
  return <Room id="/reset-password" h={.34}><div className="wrap"><Lede h="Choose a new password."><p>The old one stops working as soon as you save this one.</p></Lede></div>
    <div className="wrap two"><form className="form" noValidate onSubmit={go}><Pass id="r1" label="New password" autoComplete="new-password" rules value={a} onChange={setA} /><Pass id="r2" label="New password again" autoComplete="new-password" value={b} onChange={setB} />{b && <p className="tip" aria-live="polite">{a === b ? 'Both match.' : 'The two are not the same yet.'}</p>}<Err text={err} /><div className="acts"><button className="slab" disabled={busy || !token}>{busy ? 'Saving' : 'Save password'}</button>{/new one/.test(err) && <button type="button" className="line" onClick={() => forgot()}>Send a new link</button>}</div></form><div /></div><div className="band" /></Room>;
}
