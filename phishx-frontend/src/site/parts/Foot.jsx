'use client';
import { useStage, setMotion } from './hooks';
import { useMe, isPro } from '../lib/me';
import Go from './Go';
import Brand from './Brand';
import { older } from '../lib/version';

const LISTS = [['Product', ['/scanner', '/history', '/intel', '/cyberpulse', '/pricing', '/extension', '/developers', '/phyloc']], ['Learn', ['/docs', '/security', '/vision', '/journey', '/creator', '/film']]];
const NAMES = { '/scanner': 'Check a link', '/docs': 'How it decides', '/phyloc': 'Phyloc email check', '/extension': 'Browser extension', '/developers': 'Developer API', '/security': 'Security architecture', '/journey': 'Development journey', '/creator': 'Meet the creator', '/film': 'Launch film', '/history': 'History', '/intel': 'Threat intel', '/cyberpulse': 'CyberPulse', '/pricing': 'Pricing', '/vision': 'Vision' };
export default function Foot() {
  const { still, failed } = useStage(), { user } = useMe();
  const you = user ? [['/account', 'Your account'], ['/account/plan', 'Plan and billing'], ...(isPro(user) || user.is_superuser ? [['/account/keys', 'API keys']] : []), ...(user.is_superuser ? [['/admin', 'Admin']] : []), ['/contact', 'Contact support']] : [['/login', 'Log in'], ['/signup', 'Create an account'], ['/contact', 'Contact support']];
  return <footer>
    <div className="ftop"><p className="big">Every link has another side. Look at it first.</p><Go to="/" aria-label="PhishX, start"><Brand size={54} /></Go></div>
    <div className="cols">
      {LISTS.map(([h, l]) => <div key={h}><h2>{h}</h2><ul>{l.map(p => <li key={p}><Go to={p}>{NAMES[p]}</Go></li>)}</ul></div>)}
      <div><h2>Account</h2><ul>{you.map(([p, n]) => <li key={p}><Go to={p}>{n}</Go></li>)}</ul></div>
      <div><h2>Legal</h2><ul><li><Go to="/privacy">Privacy policy</Go></li><li><Go to="/terms">Terms of service</Go></li></ul></div>
      <div><h2>Elsewhere</h2><ul><li><a href="https://github.com/Uditpandya07" target="_blank" rel="noreferrer">GitHub</a></li><li><a href="https://www.linkedin.com/in/uditpandya07/" target="_blank" rel="noreferrer">LinkedIn</a></li><li><a href="https://www.producthunt.com/products/phishx?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-phishx" target="_blank" rel="noreferrer">Product Hunt</a></li></ul></div>
      <div><h2>This site</h2><ul>{!failed && <li><button type="button" onClick={() => setMotion(still)}>{still ? 'Turn motion on' : 'Turn motion off'}</button></li>}<li><a href="/classic" onClick={older}>View older version</a></li></ul></div>
    </div>
    <p className="end">© 2026 PhishX Platform. URL phishing detection for people and security teams.</p>
  </footer>;
}
