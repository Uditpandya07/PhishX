'use client';
import { useState } from 'react';
import { PLANS, GRID, upgrade } from '../lib/pay';
import { useMe, tierOf } from '../lib/me';
import { useHere } from '../parts/hooks';
import { Sides } from '../parts/Bits';
import Room from '../parts/Room';
import Go from '../parts/Go';

const ORDER = ['free', 'pro', 'enterprise'], BUTTON = { free: 'Create a free account', pro: 'Upgrade to Pro', enterprise: 'Upgrade to Enterprise' };
export default function Pricing({ plan }) {
  const p = PLANS[plan], { user } = useMe(), here = useHere(), [busy, setBusy] = useState(false), mine = here && user ? ORDER.indexOf(tierOf(user)) : -1, me = ORDER.indexOf(plan);
  const act = mine === me ? <><span className="line on">This is your plan</span>{me > 0 && <Go className="txtb pl" to="/account/plan">Billing details</Go>}</> : mine > me ? <><p className="inc">{PLANS[ORDER[mine]].name} already includes this.</p><Go className="line" to="/account/plan">Your plan</Go></> : me === 0 ? <Go className="slab" to="/signup">{BUTTON.free}</Go> : <button type="button" className="slab" disabled={busy} onClick={() => upgrade(plan, setBusy)}>{busy ? 'Opening Razorpay' : BUTTON[plan]}</button>;
  return <Room id={p.path} h={.4}>
    <div className="wrap plan1"><div><h1>{p.name}</h1><p className="fig">{p.price}<small>a month</small></p><p>{p.say}</p><div className="acts">{act}</div><Sides list={ORDER.map(k => [PLANS[k].path, PLANS[k].name])} here={p.path} label="Plans" /></div><div><ul className="has">{p.has.map(x => <li key={x}>{x}</li>)}</ul></div></div>
    <section className="wrap band"><h2>All three, side by side</h2><table className="cmp"><thead><tr><th><span className="vh">What you get</span></th>{ORDER.map(k => <th key={k} className={k === plan ? 'me' : ''}><Go to={PLANS[k].path}>{PLANS[k].name}</Go><span>{PLANS[k].price}</span></th>)}</tr></thead><tbody>{GRID.map(([n, ...v]) => <tr key={n}><td>{n}</td>{v.map((x, i) => <td key={i} className={ORDER[i] === plan ? 'me' : ''}>{x === 1 ? <><i className="yes" /><span className="vh">Yes</span></> : x === 0 ? <span className="vh">No</span> : x}</td>)}</tr>)}</tbody></table><p className="note">Payments run through Razorpay. You can cancel in <Go to="/account/plan">your account</Go>.</p></section><div className="band" />
  </Room>;
}
