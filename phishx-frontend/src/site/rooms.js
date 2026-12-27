/* Every page is a room: a wall colour and one big word. Used by the pages, the menu, the 3D stage and the page titles. */
export const INK = '#0c0a14', WHITE = '#ffffff', LIME = '#95f841';
export const ROOMS = { blue: '#1b45f0', red: '#ff4a26', deep: '#d62a0a', pale: '#dfe6f1', night: '#0e1021', amber: '#ffb31f', green: LIME };
/* deep is the red that white text can be read on. */
export const inkOf = c => c === ROOMS.blue || c === ROOMS.night || c === ROOMS.deep ? WHITE : INK;
export const nameOf = c => Object.keys(ROOMS).find(k => ROOMS[k] === c) || 'blue';
/* The wall a verdict is shown on. */
export const VERDICT = { phishing: ROOMS.red, suspicious: ROOMS.amber, safe: ROOMS.green };

const B = ROOMS.blue, R = ROOMS.red;
/* word: what stands on the stage. mate: the page on the word's other side. next: the room round the corner at the end of the page. page: which menu entry it belongs to. */
export const ROUTES = {
  '/': { name: 'Start', word: 'REAL', room: 'blue', text: 'Every link has a side you’re meant to see. PhishX walks around to the other one.' },
  '/scanner': { name: 'Check a link', word: 'CHECK', room: 'blue', title: 'Check a link', text: 'Paste a link and see who really owns it, how risky it is and why, before you open it.' },
  '/history': { name: 'History', word: 'PAST', room: 'night', title: 'History', text: 'Every link you have checked, as a street of buildings. Search it, filter it and export it as a report.' },
  '/intel': { name: 'Threat intel', word: 'WHO', room: 'pale', tint: B, mate: '/intel/origins', title: 'Threat intel', text: 'Who phishing attacks are aimed at. A simulated feed until a live source is connected.' },
  '/intel/origins': { name: 'Where it comes from', word: 'FROM', room: 'night', mate: '/intel', page: '/intel', title: 'Threat origins', text: 'Where phishing attacks come from. A simulated feed until a live source is connected.' },
  '/cyberpulse': { name: 'CyberPulse', word: 'TOP', room: 'deep', mate: '/cyberpulse/new', title: 'CyberPulse', text: 'What security people are reading: the top security stories from Hacker News.' },
  '/cyberpulse/new': { name: 'CyberPulse, newest', word: 'NEW', room: 'pale', tint: R, mate: '/cyberpulse', page: '/cyberpulse', title: 'CyberPulse, newest first', text: 'The latest security stories from Hacker News.' },
  '/pricing': { name: 'Pricing', word: 'FREE', room: 'blue', mate: '/pricing/pro', title: 'Pricing', text: 'Standard is free. Pro is ₹999 a month, Enterprise ₹4,999 a month.' },
  '/pricing/pro': { name: 'Pro', word: 'PRO', room: 'red', mate: '/pricing/enterprise', page: '/pricing', title: 'Pro plan', text: 'Higher scan limits, the reasons behind each verdict and alerts in Slack and Teams for ₹999 a month.' },
  '/pricing/enterprise': { name: 'Enterprise', word: 'TEAM', room: 'night', mate: '/pricing', page: '/pricing', title: 'Enterprise plan', text: 'For security teams: access controls and your own webhook workflows for ₹4,999 a month.' },
  '/login': { name: 'Log in', word: 'ENTER', room: 'blue', mate: '/signup', title: 'Log in', text: 'Log in to PhishX.' },
  '/signup': { name: 'Create an account', word: 'JOIN', room: 'red', mate: '/login', title: 'Create an account', text: 'Make a free PhishX account to keep checking links and save your history.' },
  '/reset-password': { name: 'New password', word: 'RESET', room: 'blue', mate: '/login', page: '/login', title: 'Choose a new password', hidden: true },
  '/account': { name: 'Account', word: 'YOU', room: 'pale', tint: B, mate: '/account/keys', title: 'Your account', hidden: true },
  '/account/keys': { name: 'API keys', word: 'KEYS', room: 'pale', tint: B, mate: '/account/alerts', page: '/account', title: 'API keys', hidden: true },
  '/account/alerts': { name: 'Alerts', word: 'ALERTS', room: 'pale', tint: B, mate: '/account/data', page: '/account', title: 'Alerts', hidden: true },
  '/account/data': { name: 'Your data', word: 'DATA', room: 'pale', tint: B, mate: '/account/plan', page: '/account', title: 'Your data', hidden: true },
  '/account/plan': { name: 'Plan and billing', word: 'PLAN', room: 'pale', tint: B, mate: '/account', page: '/account', title: 'Plan and billing', hidden: true },
  '/account/delete': { name: 'Delete your account', word: 'SURE?', room: 'red', mate: '/account/data', page: '/account', title: 'Delete your account', hidden: true },
  '/contact': { name: 'Contact support', word: 'ASK', room: 'blue', mate: '/docs', title: 'Contact support', text: 'A wrong verdict, a bill, a question. A person reads it and answers by email.' },
  '/contact/sent': { name: 'Message sent', word: 'SENT', room: 'green', tint: INK, mate: '/contact', page: '/contact', title: 'Message sent', hidden: true },
  '/docs': { name: 'How it decides', word: 'HOW', room: 'pale', tint: R, side: 'WHY', next: '/vision', title: 'How PhishX decides', text: 'From pasting a link to the verdict: the known list, six firm rules, the page itself, 22 measurements and 50 decision trees.' },
  '/vision': { name: 'Vision', word: 'SEE', room: 'night', next: '/journey', title: 'Vision', text: 'Phishing defense for everyday people and security teams.' },
  '/journey': { name: 'Development journey', word: 'NOV', room: 'blue', next: '/creator', title: 'Development journey', text: 'How PhishX was built, month by month.' },
  '/creator': { name: 'Meet the creator', word: 'UDIT', side: 'PANDYA', room: 'red', next: '/pricing', title: 'Meet the creator', text: 'Udit Pandya is the founder and lead developer of PhishX.' },
  '/film': { name: 'Launch film', word: 'PLAY', room: 'night', title: 'Launch film', text: 'PhishX in 30 seconds.' },
  '/extension': { name: 'Browser extension', word: 'SOON', room: 'blue', title: 'Browser extension', text: 'The PhishX browser extension checks every page you open. It is still being built.' },
  '/developers': { name: 'Developer API', word: 'SOON', room: 'pale', tint: R, title: 'Developer API', text: 'Ask PhishX about a link from your own code. The API is still being built.' },
  '/security': { name: 'Security architecture', word: 'SOON', room: 'night', title: 'Security architecture', text: 'How PhishX protects accounts, scans and keys. This page is still being written.' },
  '/privacy': { name: 'Privacy policy', word: 'PRIVACY', room: 'pale', tint: B, mate: '/terms', title: 'Privacy policy', text: 'What PhishX keeps, why, and how to have it removed.' },
  '/terms': { name: 'Terms of service', word: 'TERMS', room: 'pale', tint: INK, mate: '/privacy', title: 'Terms of service', text: 'What you agree to when you use PhishX.' },
  '/admin': { name: 'Admin', word: 'ADMIN', room: 'night', title: 'Admin', hidden: true },
  '/phyloc': { name: 'Phyloc email check', word: 'MAIL', room: 'pale', tint: R, out: true, text: 'Check who is behind an email address. Opens with its own look.' },
  lost: { name: 'Page not found', word: 'LOST', room: 'red', title: 'Page not found', hidden: true }
};
for (const [id, r] of Object.entries(ROUTES)) { r.id = id; r.color = ROOMS[r.room]; r.tint = r.tint || inkOf(r.color); }
export const pageOf = path => { const r = ROUTES[path]; return r ? r.page || r.id : null; };

/* Where PhishX really lives. The log-in page tells people to look for this name. */
export const HOME = 'phishx-app.vercel.app';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://' + HOME).replace(/\/$/, '');
/* Title, description and address of a page, for the browser tab and search engines. */
export function metaOf(id) {
  const r = ROUTES[id], title = `${r.title} · PhishX`, url = SITE_URL + (id === 'lost' ? '' : id);
  return { title, ...(r.text ? { description: r.text } : {}), ...(r.hidden ? { robots: { index: false, follow: true } } : { alternates: { canonical: url }, openGraph: { title, description: r.text, url, siteName: 'PhishX', type: 'website', images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PhishX' }] }, twitter: { card: 'summary_large_image', title, description: r.text, images: ['/og-image.png'] } }) };
}
