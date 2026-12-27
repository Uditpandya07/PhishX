'use client';
import { useEffect, useState } from 'react';
import { stage } from '../engine/stage';
import { useMe, patch, logOut, isPro, tierOf, strong, wants } from '../lib/me';
import { usePast, wipe } from '../lib/past';
import { api, why, broke } from '../lib/api';
import { keep } from '../lib/store';
import { ask, copy, toast } from '../lib/ui';
import { PLANS } from '../lib/pay';
import { useHere } from '../parts/hooks';
import { Lede, Field, Pass, Toggle } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';
import { forgot, useSend } from './Login';

const TABS = [['/account', 'Profile'], ['/account/keys', 'API keys'], ['/account/alerts', 'Alerts'], ['/account/data', 'Your data'], ['/account/plan', 'Plan']];
const Err = ({ text }) => text ? <p className="err" role="alert">{text}</p> : null;
const Locked = ({ what }) => <p className="locked"><b>{what} come with Pro.</b> <Go to="/pricing/pro">See Pro</Go></p>;
/* What stands on a page nobody may see yet. Not a component of its own: the room stays the same while its text changes, so the word does not move. */
export const gate = (id, size, title, children) => <Room id={id} h={size}><div className="wrap"><Lede h={title}>{children}</Lede></div><div className="band" /></Room>;

function Profile({ user }) {
  const [name, setName] = useState(user.name || ''), [email, setEmail] = useState(user.email || ''), one = useSend(), two = useSend(), [old, setOld] = useState(''), [a, setA] = useState(''), [b, setB] = useState('');
  const save = async e => { e.preventDefault(); if (!name.trim() || !email.trim()) return one.setErr('Name and email cannot be empty.'); await one.send(async () => { patch(await api.put('/users/me', { name: name.trim(), email: email.trim() })); toast('Profile saved.'); }, x => broke(x) ? 'It could not be saved. Another account may already use this email.' : why(x)); };
  const change = async e => { e.preventDefault(); if (!strong(a)) return two.setErr('The new password does not meet all four rules yet.'); if (a !== b) return two.setErr('The two new passwords are not the same.'); if (await two.send(async () => { await api.put('/users/me', { ...(old ? { old_password: old } : {}), password: a }); toast('Your password is changed.'); }, 'The password could not be changed.')) { setOld(''); setA(''); setB(''); } };
  return <><form className="form" noValidate onSubmit={save}><h2>Profile</h2><Field id="pn" label="Name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} /><Field id="pe" label="Email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /><Err text={one.err} /><div className="acts"><button className="slab" disabled={one.busy}>{one.busy ? 'Saving' : 'Save profile'}</button></div></form>
    <form className="form" noValidate onSubmit={change}><h2>Password</h2><input type="email" autoComplete="username" value={user.email || ''} readOnly hidden /><Pass id="p0" label="Current password" autoComplete="current-password" value={old} onChange={setOld} hint={<button type="button" className="txtb" onClick={() => forgot(user.email)}>Forgot it?</button>} /><p className="note tight">Only ever used Google to log in? Leave this one empty.</p><Pass id="p1" label="New password" autoComplete="new-password" rules value={a} onChange={setA} /><Pass id="p2" label="New password again" autoComplete="new-password" value={b} onChange={setB} />{b && <p className="tip" aria-live="polite">{a === b ? 'Both match.' : 'The two are not the same yet.'}</p>}<Err text={two.err} /><div className="acts"><button className="slab" disabled={two.busy}>{two.busy ? 'Saving' : 'Change password'}</button></div></form></>;
}
function Keys({ user }) {
  const [key, setKey] = useState(''), { busy, err, send } = useSend(), may = isPro(user) || user.is_superuser;
  const make = async () => { if (!await ask({ title: key ? 'Make another key?' : 'Make a new key?', text: 'If you already have one, it stops working right away.', yes: 'Make the key' })) return; await send(async () => { const r = await api.post('/users/api-keys'); setKey(r.key_value); toast('Your key is ready. Copy it now.'); }, 'The key could not be made.'); };
  return <section className="form"><h2>API keys</h2>{!may && <Locked what="API keys" />}<p>A key lets your own code ask PhishX about a link. Treat it like a password. The public API is <Go to="/developers">still being built</Go>.</p>
    {key && <div className="field"><label htmlFor="kv">Your new key</label><div className="in2"><input id="kv" className="mono" readOnly value={key} onFocus={e => e.target.select()} /><button type="button" onClick={() => copy(key, 'Key copied.')}>Copy</button></div><p className="tip"><b>You see it only this once.</b> If you lose it, make a new one.</p></div>}<Err text={err} />
    <div className="acts"><button type="button" className="slab" disabled={!may || busy} onClick={make}>{busy ? 'Making it' : key ? 'Make another key' : 'Make a key'}</button></div></section>;
}
function Alerts({ user }) {
  const pro = isPro(user), [hook, setHook] = useState(user.slack_webhook_url || ''), [mail, setMail] = useState(false), { busy, err, setErr, send } = useSend(), mark = 'phishx_alert_mail_' + (user.id || '');
  useEffect(() => { setMail(keep.get(mark) === 'on'); }, [mark]);
  const save = async e => {
    e.preventDefault(); const url = hook.trim(); if (url && !/^https:\/\//.test(url)) return setErr('The webhook has to start with https://');
    await send(async () => { patch(await api.put('/users/me', { slack_webhook_url: url })); await api.post('/users/alerts', { email: mail, webhook_url: url }).catch(x => { if (x?.response?.status !== 403) throw x; }); keep.set(mark, mail ? 'on' : 'off'); toast(url ? 'Saved. Phishing verdicts go to your webhook from now on.' : 'Saved. No webhook is set.'); }, 'Your alerts could not be saved.');
  };
  return <><form className="form" noValidate onSubmit={save}><h2>Alerts</h2>{!pro && <Locked what="Alerts" />}<Field id="aw" label="Slack, Teams or Discord webhook" type="url" className="mono" autoComplete="off" spellCheck={false} disabled={!pro} value={hook} onChange={e => setHook(e.target.value)} placeholder="https://hooks.slack.com/services/…" tip="PhishX posts there when one of your checks turns out to be phishing. Leave it empty to switch it off." />
      <Toggle id="am" on={mail} set={setMail} off={!pro} name="Email me">We save your choice. Sending these emails is still being built.</Toggle><Err text={err} /><div className="acts"><button className="slab" disabled={!pro || busy}>{busy ? 'Saving' : 'Save alerts'}</button></div></form>
    <section><h2>What arrives</h2><pre className="code">{'PhishX Alert: A high-risk phishing URL was detected!\n\nURL: paypal.secure-billing.weebly.com/update\nRisk Score: 87.0%\nAI Explanation: The site belongs to weebly.com, not to PayPal.'}</pre></section></>;
}
function Data({ user }) {
  const { list } = usePast(), n = list ? list.length : 0, [train, setTrain] = useState(user.ai_training_enabled !== false), [busy, setBusy] = useState(false);
  const flip = async on => { setTrain(on); try { patch(await api.put('/users/me', { ai_training_enabled: on })); toast(on ? 'Thank you. Your checks help from now on.' : 'Your checks are no longer used for training.'); } catch (e) { setTrain(!on); toast(why(e, 'That could not be saved.')); } };
  const clear = async () => { if (!await ask({ title: 'Clear your whole history?', text: `${n === 1 ? 'Your one check goes' : `All ${n} checks go`}, and they do not come back.`, yes: 'Clear it' })) return; setBusy(true); try { await wipe(); toast('Your history is empty now.'); } catch (e) { toast(why(e, 'It could not be cleared.')); } setBusy(false); };
  return <section className="form wide"><h2>Your data</h2><Toggle id="at" on={train} set={flip} name="Help train the model">Shares patterns from your checks with your name removed.</Toggle>
    <div className="act1"><div><b>Clear your history</b><p>{n ? `Removes ${n === 1 ? 'your one check' : `all ${n} checks`}. Reports you already saved stay with you.` : 'There is nothing in it right now.'}</p></div><button type="button" className="line" disabled={!n || busy} onClick={clear}>{busy ? 'Clearing' : 'Clear it'}</button></div>
    {!user.is_superuser && <div className="act1"><div><b>Delete your account</b><p>Removes your account, history and keys.</p></div><Go className="line" to="/account/delete">Delete</Go></div>}</section>;
}
const say = s => ({ active: 'Active', authenticated: 'Confirmed, first payment to come', created: 'Waiting for the first payment', pending: 'A payment did not go through yet', halted: 'Stopped, payments failed', cancelled: 'Cancelled', completed: 'Finished', expired: 'Expired', paused: 'Paused' })[s] || (s ? s[0].toUpperCase() + s.slice(1) : 'Unknown');
function Plan({ user }) {
  const t = tierOf(user), p = PLANS[t], [sub, setSub] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const get = () => { setErr(''); api.get('/payments/subscription').then(setSub).catch(e => setErr(why(e, 'Your billing details could not be loaded.'))); }; useEffect(() => { if (t !== 'free') get(); }, [t]);
  if (t === 'free') return <section className="form wide"><h2>Standard, free</h2><p>You can check links and keep your history. Pro adds all 22 measurements, the deeper checks, alerts and higher limits for ₹999 a month.</p><div className="acts"><Go className="slab" to="/pricing/pro">See Pro</Go><Go className="line" to="/pricing/enterprise">See Enterprise</Go></div></section>;
  const cancel = async () => { if (!await ask({ title: `Cancel ${p.name}?`, text: 'The subscription ends now and your account goes back to Standard right away. Your history stays.', yes: `Cancel ${p.name}`, no: 'Keep it' })) return; setBusy(true); try { await api.post('/payments/cancel-subscription'); patch({ subscription_tier: 'free' }); toast('Cancelled. You are on Standard now.'); } catch (e) { toast(why(e, 'It could not be cancelled. Please write to support.')); } setBusy(false); }, has = sub && sub.has_subscription, next = has && sub.next_billing_date && !/N\/A|Error/i.test(sub.next_billing_date);
  return <section className="form wide"><h2>{p.name}, {p.price} a month</h2>{err ? <Err text={err} /> : !sub ? <p className="wait1" role="status">Asking Razorpay for the details.</p> : has ? <dl className="facts"><div><dt>Status</dt><dd>{say(sub.status)}</dd></div>{next && <div><dt>Next payment</dt><dd>{sub.next_billing_date}</dd></div>}<div><dt>How often</dt><dd>Monthly</dd></div>{user.razorpay_customer_id && <div><dt>Razorpay customer</dt><dd className="mono">{user.razorpay_customer_id}</dd></div>}<div><dt>Subscription</dt><dd className="mono">{sub.subscription_id}</dd></div></dl> : <p>This plan was given to your account directly, so there is nothing to pay or cancel.</p>}
    <div className="acts">{t === 'pro' && <Go className="slab" to="/pricing/enterprise">Move to Enterprise</Go>}{has && <button type="button" className="line" disabled={busy} onClick={cancel}>{busy ? 'Cancelling' : `Cancel ${p.name}`}</button>}</div></section>;
}
const BODY = { '/account': Profile, '/account/keys': Keys, '/account/alerts': Alerts, '/account/data': Data, '/account/plan': Plan };

export default function Account({ id }) {
  const { user, ready } = useMe(), here = useHere(), Body = BODY[id], t = TABS.find(x => x[0] === id)[1];
  if (!here || !ready) return gate(id, .2, 'Opening your account.', <p role="status">One moment.</p>);
  if (!user) return gate(id, .2, 'Log in to see your account.', <div className="acts"><Go className="slab" to="/login" onClick={() => wants(id)}>Log in</Go><Go className="line" to="/signup" onClick={() => wants(id)}>Create an account</Go></div>);
  return <Room id={id} h={.2}><h1 className="vh">{t}</h1><div className="wrap acc"><nav aria-label="Account">{TABS.map(([p, n]) => <Go key={p} to={p} {...(p === id ? { 'aria-current': 'page' } : {})}>{n}</Go>)}<div className="who"><p><b>{user.name || 'Your account'}</b>{user.email}</p><button type="button" className="txtb" onClick={async () => { await logOut(); toast('You are logged out.'); stage.navigate('/'); }}>Log out</button></div></nav><div className="panes"><Body key={user.id || user.email} user={user} /></div></div><div className="band" /></Room>;
}

export function Leave() {
  const { user, ready } = useMe(), here = useHere(), { list } = usePast(), n = list ? list.length : 0, [word, setWord] = useState(''), { busy, err, setErr, send } = useSend(), id = '/account/delete';
  if (!here || !ready || busy) return gate(id, .34, busy ? 'Deleting your account.' : 'Opening your account.', <p role="status">One moment.</p>);
  if (!user) return gate(id, .34, 'Log in to delete your account.', <div className="acts"><Go className="slab" to="/login" onClick={() => wants(id)}>Log in</Go></div>);
  if (user.is_superuser) return gate(id, .34, 'Admins can’t be deleted here.', <><p>Another admin has to take the role away first.</p><div className="acts"><Go className="line" to="/account/data">Back</Go></div></>);
  const go = async e => { e.preventDefault(); if (word.trim() !== 'DELETE') return setErr('Type DELETE in the box first, in capital letters.'); await send(async () => { await api.del('/users/me'); await logOut(true); toast('Your account is gone. Goodbye.'); stage.navigate('/'); }, x => broke(x) ? 'The server could not delete your account. Please write to support, and we do it for you.' : why(x)); };
  return <Room id={id} h={.34}><div className="wrap"><Lede h="This deletes everything."><p>Your account, {n ? `${n === 1 ? 'your one check' : `all ${n} checks`} and ` : ''}your keys. Nobody can bring them back, not even us.</p></Lede></div>
    <div className="wrap two"><form className="form" noValidate onSubmit={go}><Field id="dc" label="Type DELETE to go on" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={word} onChange={e => setWord(e.target.value)} />{isPro(user) && <p className="note tight">You have a paid plan. Cancel it under <Go to="/account/plan">Plan</Go> first, so that Razorpay stops charging you.</p>}<Err text={err} /><div className="acts"><Go className="slab" to="/account/data">Keep my account</Go><button className="line">Delete it for good</button></div></form><div /></div><div className="band" /></Room>;
}
