'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { pageOf, ROUTES } from '../rooms';
import { useMe, hadLogin } from '../lib/me';
import { ui } from '../lib/ui';
import { useHere } from './hooks';
import Go from './Go';
import Brand from './Brand';

const NAV = [['/history', 'History'], ['/intel', 'Threat intel'], ['/cyberpulse', 'CyberPulse'], ['/pricing', 'Pricing'], ['/phyloc', 'Phyloc']];
/* The bar lies on two walls at once while a corner passes under it, so it is drawn twice, in two inks. */
export default function Bar() {
  const path = usePathname(), at = pageOf(path), [wall] = useState((ROUTES[path] || ROUTES.lost).room), { ready, user } = useMe(), here = useHere(), known = !!user || (here && !ready && hadLogin()), account = known ? ['/account', 'Account'] : ['/login', 'Log in'];
  const row = twin => { const t = twin ? { tabIndex: -1 } : {}, cur = p => !twin && at === p ? { 'aria-current': 'page' } : twin && at === p ? { 'data-cur': '' } : {};
    return <div className="hd" data-wall={wall} aria-hidden={twin || undefined}>
      <Go to="/" className="logo" aria-label="PhishX, start" {...t}><Brand size={36} /></Go>
      <nav aria-label={twin ? undefined : 'Main'}>{NAV.map(([p, n]) => <Go key={p} to={p} {...t} {...cur(p)}>{n}</Go>)}</nav>
      <div className="end"><Go to={account[0]} className="acc1" {...t} {...cur(account[0])}>{account[1]}</Go><Go to="/scanner" className="go" {...t}>Check a link</Go><button type="button" className="open" onClick={() => ui.set({ menu: true })} aria-haspopup="dialog" {...t}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20M2 12h20M2 19h12" stroke="currentColor" strokeWidth="2.6" /></svg>Menu</button></div>
    </div>; };
  return <header id="hd">{row(false)}{row(true)}</header>;
}
