'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ROUTES, inkOf } from '../rooms';
import { stage, openMenu, pointMenu, closeMenu, setWord } from '../engine/stage';
import { ui, toast } from '../lib/ui';
import { useMe, logOut, isPro } from '../lib/me';
import { older } from '../lib/version';
import { useStage, setMotion } from './hooks';
import Go from './Go';
import Brand from './Brand';

const MAIN = [['/scanner', 'Check a link'], ['/history', 'History'], ['/intel', 'Threat intel'], ['/cyberpulse', 'CyberPulse'], ['/docs', 'How it decides'], ['/pricing', 'Pricing'], ['/extension', 'Browser extension'], ['/phyloc', 'Phyloc email check']];
/* The colour of the door in front of each name. The dark rooms get a lighter shade, so they can be seen on the dark panel. */
const door = id => ROUTES[id].room === 'night' ? '#3d4482' : ROUTES[id].color, doorInk = id => ROUTES[id].room === 'night' ? '#fff' : inkOf(ROUTES[id].color);

/* The directory of the building. Point at a room and the building in the window turns to it. */
export default function Menu() {
  const { menu } = ui.use(), path = usePathname(), router = useRouter(), { user } = useMe(), { still, failed } = useStage(), dlg = useRef(null), win = useRef(null), shut = useRef(null), [on, setOn] = useState(null), wide = useRef(false);
  const here = ROUTES[path] ? path : 'lost', show = on || here, r = ROUTES[show];
  const point = id => { if (!ROUTES[id]) return; setOn(id); if (wide.current && !stage.failed) pointMenu(id); };
  const close = () => ui.set({ menu: false });
  useEffect(() => {
    const d = dlg.current; if (!menu) { if (d.open) d.close(); return; }
    wide.current = innerWidth > 900 && innerWidth / innerHeight > 1.05; setOn(null); d.showModal(); shut.current.focus({ preventScroll: true }); document.body.classList.add('menu'); const off = wide.current && stage.S ? openMenu(win.current, close) : null;
    // The page behind stays where it is.
    const hold = e => { const box = e.target.closest('.mp'); if (!box || box.scrollHeight <= box.clientHeight) e.preventDefault(); }, keep = { passive: false }; d.addEventListener('wheel', hold, keep); d.addEventListener('touchmove', hold, keep);
    return () => { d.removeEventListener('wheel', hold, keep); d.removeEventListener('touchmove', hold, keep); document.body.classList.remove('menu'); off && off(); closeMenu(); if (d.open) d.close(); };
  }, [menu]);
  useEffect(() => { close(); }, [path]);
  useEffect(() => { if (menu && failed && win.current) setWord(win.current, r.word, r.tint); }, [menu, failed, show]);
  // On a phone the menu gets out of the way at once, so the turn to the next room can be seen.
  const pick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (!wide.current || !stage.S || e.currentTarget.getAttribute('href') === path) close(); };
  const small = (p, n) => <li key={p}><Go to={p} onClick={pick} onPointerEnter={() => point(p)} onFocus={() => point(p)} {...(path === p ? { 'aria-current': 'page' } : {})}>{n}</Go></li>;
  const ink = inkOf(r.color);
  return <dialog id="menu" ref={dlg} aria-label="Menu" onClose={close} onClick={e => { if (e.target === dlg.current) close(); }}>
    <div className="mp">
      <div className="mtop"><Go to="/" onClick={pick} aria-label="PhishX, start" onPointerEnter={() => point('/')}><Brand size={34} /></Go></div>
      <nav aria-label="Rooms"><ul className="big8">{MAIN.map(([p, n], i) => <li key={p}><Go to={p} onClick={pick} onPointerEnter={() => point(p)} onFocus={() => point(p)} data-on={show === p ? '' : undefined} {...(path === p ? { 'aria-current': 'page' } : {})} style={{ '--c': door(p), '--i': doorInk(p), '--n': i }}><b>{n}</b>{path === p && <span>You are here</span>}</Go></li>)}</ul></nav>
      <div className="m4">
        <div><h2>PhishX</h2><ul>{[['/vision', 'Vision'], ['/journey', 'Development journey'], ['/creator', 'Meet the creator'], ['/film', 'Launch film'], ['/developers', 'Developer API']].map(x => small(...x))}</ul></div>
        <div><h2>You</h2><ul>{user ? <>{small('/account', 'Your account')}{small('/account/alerts', 'Alerts')}{small('/account/plan', 'Plan and billing')}{(isPro(user) || user.is_superuser) && small('/account/keys', 'API keys')}{user.is_superuser && small('/admin', 'Admin')}<li><button type="button" onClick={async () => { close(); await logOut(); toast('You are logged out.'); if (path.startsWith('/account') || path === '/admin') router.push('/', { scroll: false }); }}>Log out</button></li></> : <>{small('/login', 'Log in')}{small('/signup', 'Create an account')}</>}</ul></div>
        <div><h2>Help</h2><ul>{[['/contact', 'Contact support'], ['/security', 'Security architecture'], ['/privacy', 'Privacy policy'], ['/terms', 'Terms of service']].map(x => small(...x))}</ul></div>
        <div><h2>This site</h2><ul>{!failed && <li><button type="button" onClick={() => { setMotion(still); }}>{still ? 'Turn motion on' : 'Turn motion off'}</button></li>}<li><button type="button" onClick={() => { close(); if (path !== '/') router.push('/', { scroll: false }); setTimeout(() => ui.set({ tour: 0 }), path === '/' ? 700 : 2000); }}>Take the tour</button></li><li><a href="/classic" onClick={older}>View older version</a></li></ul></div>
      </div>
    </div>
    <div className="mw" style={{ color: ink, ...(failed ? { background: r.color } : {}) }}>
      <div className="mstage" ref={win} data-h=".4" />
      <p><b>{r.name}</b>{r.text && <span>{r.text}</span>}</p>
    </div>
    <button type="button" className="mx" ref={shut} onClick={close} style={{ '--wi': ink }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="2.6" /></svg>Close</button>
  </dialog>;
}
