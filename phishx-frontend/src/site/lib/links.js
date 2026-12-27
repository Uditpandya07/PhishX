/* What an address says about itself: who owns it, what it pretends to be and why that matters.
   This only reads the text of a link. The verdict and the risk always come from the PhishX server. */
const BRAND = ['paypal','apple','microsoft','google','amazon','facebook','fb','netflix','zoho','bank','login','verify','secure','account','update','confirm'];
const FREE = ['ucoz.com','000webhostapp.com','blogspot.com','weebly.com','wixsite.com','github.io','herokuapp.com','netlify.app','vercel.app','duckdns.org','ngrok.io'];
const SLD = new Set(['co','com','org','net','gov','edu','ac','info']);
const WORDS = ['login','verify','update','secure','bank','account','auth','cmd','admin','payment'];
const RULE_WORDS = ['login','verify','update','admin','secure','bank','account','auth','payment','wallet','credential'];
const TLD_MODEL = ['.xyz','.top','.tk','.biz','.info','.club','.online','.site'];
const TLD_RULE = ['.xyz','.tk','.pw','.top','.online','.site','.club','.biz','.info','.cc','.ws'];
const SHORT = ['bit.ly','tinyurl','goo.gl','t.co','ow.ly','is.gd','buff.ly'];
const TYPO = ['paypa1','goog1e','g00gle','micros0ft','yaho0','app1e','1nstagram'];
const IP = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;

/* The 22 measurements, in the order the server sends them. */
export const FEATURES = [
  ['Address length','characters'],['Dots',''],['Hyphens',''],['@ signs',''],['Digits',''],['Starts with https',''],
  ['Raw IP address',''],['Randomness of the site name','bits'],['Sensitive words',''],['Path length','characters'],
  ['Cheap domain ending',''],['Folder depth',''],['Query length','characters'],['Link shortener',''],['Double slash in path',''],
  ['Subdomains',''],['Look-alike letters',''],['Share of digits in site name',''],['Unusual port',''],['Tilde',''],
  ['Brand or action word out of place',''],['Free hosting','']
];

const count = (s, c) => s.split(c).length - 1;

// Follows Python's urlparse for http(s) addresses, including its ;params split.
function parse(u) {
  const m = u.match(/^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/s);
  if (!m) return { scheme: '', netloc: '', path: u, query: '' };
  let path = m[3];
  const last = path.lastIndexOf('/'), semi = path.indexOf(';', Math.max(last, 0));
  if (semi > -1) path = path.slice(0, semi);
  return { scheme: m[1], netloc: m[2], path, query: m[4] || '' };
}
export function normalize(raw) {
  const s = raw.trim().toLowerCase();
  return /^https?:\/\//.test(s) ? s : 'https://' + s;
}
function entropy(t) {
  if (!t) return 0;
  const n = {}; let e = 0;
  for (const c of t) n[c] = (n[c] || 0) + 1;
  const len = [...t].length;
  for (const c in n) { const p = n[c] / len; e -= p * Math.log2(p); }
  return e;
}
function splitHost(host) {
  const p = host.split('.').filter(Boolean);
  if (IP.test(host)) return { sub: '', root: host, owner: host };
  if (p.length >= 3 && p[p.length - 1].length === 2 && SLD.has(p[p.length - 2]))
    return { sub: p.slice(0, -3).join('.'), root: p[p.length - 3], owner: p.slice(-3).join('.') };
  if (p.length >= 2) return { sub: p.slice(0, -2).join('.'), root: p[p.length - 2], owner: p.slice(-2).join('.') };
  return { sub: '', root: host, owner: host };
}
export function features(u) {
  const a = parse(u), d = a.netloc || a.path.split('/')[0], host = d.split(':')[0];
  // Python's splitter does not special-case IPs, so neither does this one.
  const parts = host.split('.').filter(Boolean);
  let sub = '', rootLabel = host;
  if (parts.length >= 3 && parts[parts.length - 1].length === 2 && SLD.has(parts[parts.length - 2])) { rootLabel = parts[parts.length - 3]; sub = parts.slice(0, -3).join('.'); }
  else if (parts.length >= 2) { rootLabel = parts[parts.length - 2]; sub = parts.slice(0, -2).join('.'); }
  const dots = d.split('.'), digits = s => (s.match(/\d/g) || []).length;
  const pm = d.match(/:(\d+)$/), port = pm ? +pm[1] : 0;
  return [
    [...u].length, count(u, '.'), count(u, '-'), count(u, '@'), digits(u), u.startsWith('https') ? 1 : 0,
    IP.test(d) ? 1 : 0, entropy(d), WORDS.filter(w => u.includes(w)).length, [...a.path].length,
    TLD_MODEL.some(t => d.endsWith(t)) ? 1 : 0, count(a.path, '/'), [...a.query].length,
    SHORT.some(s => d.includes(s)) ? 1 : 0, a.path.includes('//') ? 1 : 0,
    dots.length > 2 ? dots.length - 2 : 0, d.includes('xn--') ? 1 : 0, d.length ? digits(d) / [...d].length : 0,
    port && port !== 80 && port !== 443 ? 1 : 0, u.includes('~') ? 1 : 0,
    BRAND.some(t => t !== rootLabel && (sub.includes(t) || a.path.includes(t))) ? 1 : 0,
    FREE.some(p => host === p || host.endsWith('.' + p)) ? 1 : 0
  ];
}

/* ---- signals: the reasons, each tied to the part of the address that shows it ---- */
function signals(u) {
  const a = parse(u), d = a.netloc.replace(/^www\./, ''), host = d.split(':')[0], h = splitHost(host), out = [];
  const at = (s, from = 0) => { const i = u.indexOf(s, from); return i < 0 ? null : [i, i + s.length]; };
  const hostAt = u.indexOf('//') + 2, pathAt = hostAt + a.netloc.length;
  const add = (id, name, why, range, hit) => out.push({ id, name, why, range, hit });
  if (IP.test(host)) add('ip', 'Raw IP address', 'Real companies send you to a name. A bare number hides who runs the server.', at(host), host);
  if (d.includes('xn--')) add('puny', 'Look-alike letters', 'The site name uses characters from another alphabet that can pass for ordinary letters.', at('xn--'), 'xn--');
  const ty = TYPO.find(t => d.includes(t));
  if (ty) add('typo', 'Misspelt brand', `“${ty}” swaps a letter for a digit to pass as the real brand.`, at(ty), ty);
  const br = !IP.test(host) && BRAND.find(t => t !== h.root && h.sub.includes(t));
  const brp = BRAND.find(t => t !== h.root && a.path.includes(t));
  if (br) add('brand', `“${br}” is not the owner`, `“${br}” sits in front of the real site name. The site belongs to ${h.owner}.`, at(br, hostAt), br);
  const wd = RULE_WORDS.find(w => d.includes(w) && w !== br);
  if (wd) add('word', `“${wd}” in the site name`, 'Words like this are there to make you feel you are in the right place.', at(wd, hostAt), wd);
  const tl = TLD_RULE.find(t => host.endsWith(t));
  if (tl) add('tld', `Ends in ${tl}`, 'This ending is cheap to register, and throwaway phishing sites use it often.', [hostAt + a.netloc.indexOf(host) + host.length - tl.length, hostAt + a.netloc.indexOf(host) + host.length], tl);
  const nsub = d.split('.').length - 2;
  if (nsub >= 3 && !IP.test(host)) add('subs', `${nsub} subdomains deep`, `Long chains push the real owner, ${h.owner}, out of sight on a phone.`, at(h.sub, hostAt), h.sub);
  const fr = FREE.find(p => host.endsWith('.' + p));
  if (fr) add('free', 'Free hosting', `Anyone can open a page on ${fr} in minutes without proving who they are.`, at(fr, hostAt), fr);
  const sh = SHORT.find(s => d.includes(s));
  if (sh) add('short', 'Shortened link', 'A shortener hides where the link ends up.', at(sh, hostAt), sh);
  if (a.path.includes('//')) add('slash', 'Double slash in the path', 'Often used to bounce you on to a second address.', at('//', pathAt), '//');
  if (u.includes('@')) add('at', '@ in the address', 'Everything before an @ is ignored by the browser, so it can hold a fake site name.', at('@'), '@');
  if (brp && !br) add('path', `“${brp}” in the path`, `The page name says “${brp}”, but the site is ${h.owner}.`, at(brp, pathAt), brp);
  const pt = d.match(/:(\d+)$/);
  if (pt && !['80', '443'].includes(pt[1])) add('port', `Unusual port ${pt[1]}`, 'Public sites rarely ask you to connect this way.', at(':' + pt[1], hostAt), ':' + pt[1]);
  if (u.startsWith('http://')) add('http', 'No https', 'Anything you type on this page travels unprotected.', [0, 7], 'http://');
  return out;
}

function segments(u) {
  const a = parse(u), hostAt = u.indexOf('//') + 2, h = splitHost(a.netloc.split(':')[0].replace(/^www\./, ''));
  const segs = []; let pos = hostAt;
  const put = (text, kind) => { if (text) segs.push({ text, kind, from: pos, to: pos + text.length }); pos += text.length; };
  const lead = a.netloc.lastIndexOf(h.owner);
  let sub = a.netloc.slice(0, Math.max(0, lead));
  if (sub) {
    const bits = sub.split('.').filter(Boolean), keep = bits.length > 3 ? [bits.slice(0, bits.length - 2).join('.')].concat(bits.slice(-2)) : bits;
    keep.forEach(b => put(b + '.', 'sub'));
  }
  put(a.netloc.slice(Math.max(0, lead)), 'owner');
  const tail = u.slice(pos), q = tail.search(/[?#]/), p = q < 0 ? tail : tail.slice(0, q);
  const ps = p.split(/(?=\/)/).filter(s => s && s !== '/');
  if (ps.length > 2) { put(ps.slice(0, -1).join(''), 'path'); put(ps[ps.length - 1], 'path'); }
  else ps.forEach(s => put(s, 'path'));
  if (p === '/' ) pos += 1;
  if (q >= 0 && tail.length - q > 1) put(tail.slice(q), 'query');
  return segs;
}

const VALID = /^(https?:\/\/)?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/;
export const valid = s => VALID.test(s.trim());
const band = r => r >= 70 ? 'phishing' : r >= 40 ? 'suspicious' : 'safe';

export const defang = u => u.replace(/http/gi, 'hxxp').replace(/\./g, '[.]');
export const ownerOf = raw => { const a = parse(normalize(raw)); return splitHost(a.netloc.replace(/^www\./, '').split(':')[0]).owner || raw; };

/* Averages for 30,000 real and 30,000 fake links from the training data. For yes or no questions: how many in 100 say yes. */
export const YESNO = new Set([5, 6, 10, 13, 14, 16, 18, 19, 20, 21]);
export const USUAL = [[53.8, 71.2], [1.8, 2.8], [1.3, .6], [0, 0], [3.1, 8.8], null, [0, 3.5], [3.31, 3.41], [0, .3], [27, 25], [.4, 4.9], [2.3, 2.6], [2.9, 17.4], [6.2, 3.9], [0, .5], [.4, .8], [0, .1], [.01, .07], [0, 1.7], [1.8, 1.4], [.6, 19.2], [1.9, .3]];
export const value = (x, i) => { const v = x[i]; return v == null ? '–' : YESNO.has(i) ? (v ? 'yes' : 'no') : Number.isInteger(v) ? String(v) : (+v).toFixed(2); };

/* The one firm rule that settled a link, found the way the server does. */
function ruleOf(u) {
  const a = parse(u), d = a.netloc.replace(/^www\./, ''), word = RULE_WORDS.some(w => d.includes(w));
  return IP.test(d.split(':')[0]) ? 'it is a raw IP address' : TYPO.some(t => d.includes(t)) ? 'a misspelt brand' : d.includes('xn--') ? 'look-alike letters' : TLD_RULE.some(t => d.endsWith(t)) && word ? 'a cheap ending together with a sensitive word' : d.split('.').length - 2 >= 3 && word ? 'a long chain of subdomains with a sensitive word' : a.path.includes('//') ? 'a double slash in the path' : 'a firm rule';
}
const FIX = { paypa1: 'paypal', goog1e: 'google', g00gle: 'google', micros0ft: 'microsoft', yaho0: 'yahoo', app1e: 'apple', '1nstagram': 'instagram' };
/* Turns what the server found into plain words, and into the two sides of the sculpture. */
export function explain(raw, res = {}) {
  const url = normalize(raw), own = ownerOf(raw), f = res.features || res.features_json || {}, risk = Math.max(0, Math.min(100, Math.round(Number(res.risk_score) || 0))), said = String(res.prediction || '').toLowerCase(), verdict = ['phishing', 'suspicious', 'safe'].includes(said) ? said : band(risk);
  const known = !!(f.top_10k_whitelist || f.system_page_whitelist || f.is_creator_domain), rule = !!f.semantic_rule_trigger, found = signals(url).map(s => ({ name: s.name, why: s.why, id: s.id, hit: s.hit })), x = Array.isArray(f.extracted_features) ? f.extracted_features : null;
  const brand = known ? null : found.find(s => s.id === 'typo') || found.find(s => s.id === 'brand') || found.find(s => s.id === 'path'), claim = brand ? FIX[brand.hit] || brand.hit : own;
  const say = known ? (f.is_creator_domain || f.system_page_whitelist ? 'This is one of our own sites.' : `${own} is on the list of 10,467 known sites, so no further checks were needed.`)
    : f.ml_error || f.graph_unavailable ? 'The model could not finish, so treat this link with care.'
    : rule ? `Don’t open it. One rule was enough to decide: ${ruleOf(url)}.`
    : f.live_analysis_trigger ? 'Don’t open it. We opened the page, and what it shows does not match who owns the address.'
    : verdict === 'phishing' ? `Don’t open it. The site belongs to ${own}, whatever the rest of the link says.`
    : verdict === 'suspicious' ? `The model is split. Don’t type a password on ${own} unless you already trust it.` : `Nothing in this link stands out. The site belongs to ${own}.`;
  const reasons = verdict === 'safe' ? [] : [...(f.live_analysis_trigger ? [{ name: 'The page itself', why: 'It asks for a password, or uses a brand name that does not match the address.' }] : []), ...found].slice(0, 3);
  if (verdict !== 'safe' && !reasons.length) reasons.push({ name: 'Its overall shape', why: 'No single thing gives it away, but links built like this one were mostly fakes in the training data.' });
  const O = own.toUpperCase(), faces = claim !== own ? [claim.toUpperCase(), O] : verdict === 'safe' ? [O, O] : [O, verdict === 'phishing' ? 'FAKE' : 'UNSURE'];
  return { id: res.id || null, url: raw.trim(), full: url, owner: own, claim, risk, verdict, how: known ? 'known' : rule ? 'rule' : f.live_analysis_trigger ? 'page' : 'model', say, reasons, faces, x, title: { phishing: 'Phishing', suspicious: 'Suspicious', safe: 'Looks safe' }[verdict], text: f.ai_explanation || res.ai_explanation || '', entropy: f.entropy, flags: Array.isArray(f.triggered_flags) ? f.triggered_flags : null, age: res.whois_data ? res.whois_data.age : null };
}
/* What a link pretends to be, before the server has answered. */
export const frontOf = raw => { const r = explain(raw, { prediction: 'phishing' }); return r.faces[0]; };

/* Five examples, scored once by the real model, so looking at them costs nobody their free check.
   Names ending in .example can never be registered, so nobody can hide behind our "Looks safe". */
const EX = [['Fake billing page', 'paypal.secure-billing.weebly.com/update/account-7741', 'Phishing', 87, {}], ['Raw IP address', 'http://192.168.4.21/bank/login', 'Phishing', 99, { semantic_rule_trigger: true }], ['Hard to call', 'https://myflat.example/rooms/214', 'Suspicious', 55, {}], ['A small bakery', 'https://bakery.example/menu', 'Safe', 25, {}], ['GitHub', 'github.com/login', 'Safe', 0, { top_10k_whitelist: true }]];
export const EXAMPLES = EX.map(([name, url, prediction, risk_score, f]) => ({ name, url, result: { ...explain(url, { prediction, risk_score, features: { ...f, ...(f.semantic_rule_trigger || f.top_10k_whitelist ? {} : { extracted_features: features(normalize(url)) }) } }), example: true } }));
/* The link the start page tells its story with: 46 of the 50 trees call it phishing. */
export const STORY = { url: EX[0][1], x: features(normalize(EX[0][1])), yes: 46, risk: 87 };
/* The address in runs, with the part that names its owner marked. */
export function cut(raw) { const u = normalize(raw), own = segments(u).find(s => s.kind === 'owner'); return own ? [[u.slice(0, own.from), 0], [u.slice(own.from, own.to), 1], [u.slice(own.to), 0]].filter(x => x[0]) : [[u, 0]]; }
/* The same, with the name it drops marked too, and what stands out in the text. No verdict: that takes a check. */
export function dissect(raw) {
  const u = normalize(raw), own = ownerOf(raw), found = signals(u), o = segments(u).find(s => s.kind === 'owner'), b = found.find(s => s.id === 'typo') || found.find(s => s.id === 'brand') || found.find(s => s.id === 'path'), marks = [], runs = []; let at = 0;
  if (o) marks.push([o.from, o.to, 'own']); if (b && b.range && (!o || b.range[1] <= o.from || b.range[0] >= o.to)) marks.push([...b.range, 'say']);
  marks.sort((x, y) => x[0] - y[0]).forEach(([p, q, k]) => { if (p > at) runs.push([u.slice(at, p), '']); runs.push([u.slice(p, q), k]); at = q; }); if (at < u.length) runs.push([u.slice(at), '']);
  return { own, claim: b ? FIX[b.hit] || b.hit : own, number: IP.test(own), runs, signs: found.map(s => s.name), x: features(u) };
}
/* The measurements in the order that tells most about this link: furthest from what honest links look like comes first. */
export function telling(x) {
  const far = i => { const m = USUAL[i]; if (!m) return -1; const [r, f] = m, v = x[i]; if (YESNO.has(i)) return v ? (f - r) / (f + r + 4) : -.2; if (Math.abs(f - r) < .15) return -.1; return Math.max(-1, Math.min(1.4, (v - r) / (f - r))) * Math.abs(f - r) / (f + r + 1); };
  return x.map((_, i) => i).sort((a, b) => far(b) - far(a));
}
