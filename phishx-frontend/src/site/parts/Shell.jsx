'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { stage } from '../engine/stage';
import { begin, firstName, fromGoogle, googleFailed, useMe, wanted } from '../lib/me';
import { load, reset } from '../lib/past';
import { recall, unlock } from '../lib/scan';
import { toast } from '../lib/ui';
import { settle } from '../lib/version';
import Bar from './Bar';
import Menu from './Menu';
import Overlays from './Overlays';

/* Everything that stays while pages change: the 3D stage, the bar, the menu and the notices. */
export default function Shell({ children }) {
  const canvas = useRef(null), router = useRouter(), { user, ready } = useMe(), id = user && (user.id || user.email);
  useEffect(() => { stage.navigate = to => router.push(to, { scroll: false }); }, [router]);
  useEffect(() => {
    settle(); recall(); stage.start(canvas.current);
    begin().then(u => { if (googleFailed()) toast('Google did not log you in. Please try again, or use your email and password.'); if (!fromGoogle() || !u) return; toast(`Welcome back${firstName(u) ? ', ' + firstName(u) : ''}.`); stage.navigate(wanted()); });
  }, []);
  useEffect(() => { if (!ready) return; if (id) { reset(); unlock(); } else load(); }, [id, ready]);
  return <>
    <a className="skip" href="#content">Skip to the page</a>
    <canvas id="c" ref={canvas} aria-hidden="true" />
    <Bar />
    <div id="view">{children}</div>
    <div id="ghosts" />
    <Menu />
    <Overlays />
  </>;
}
