/* Who is logged in. The server keeps the session in a cookie; the token is a second way in for browsers that block it. */
import axios from 'axios';
import { finishGoogle, startGoogle } from '../../googleLogin';
import { api, isConfigured, ranOut } from './api';
import { store, keep } from './store';
import { toast } from './ui';

const S = store({ ready: false, user: null, waking: false }); let first = null, google = null;
export const useMe = S.use, meNow = S.get;
export const tierOf = u => { const t = String((u && u.subscription_tier) || 'free').toLowerCase(); return ['pro', 'enterprise'].includes(t) ? t : 'free'; };
export const isPro = u => tierOf(u) !== 'free';
export const hadLogin = () => !!(keep.get('token', true) || keep.get('phishx_token'));
const token = t => { if (t) { keep.set('token', t, true); keep.set('phishx_token', t); } };
const forget = () => { keep.drop('token', true); keep.drop('phishx_token'); };
const outside = new Set(); export const onLeave = f => { outside.add(f); return () => outside.delete(f); };

let seen = 0;
export async function refresh() { const user = await api.get('/users/me'); seen = Date.now(); S.set({ ready: true, user, waking: false }); return user; }
/* A login lasts half an hour on the server. When it has run out, the site says so once instead of failing here and there. */
export const recent = () => Date.now() - seen < 24e4;
axios.interceptors.response.use(r => r, e => { if (ranOut(e) && S.get().user) { logOut(true); toast('Your login ran out. Please log in again.'); } return Promise.reject(e); });
/* Runs once per visit. Pages do not wait longer than three seconds for it. */
export function begin() {
  if (first) return first; if (!isConfigured) { S.set({ ready: true }); return first = Promise.resolve(null); }
  const late = setTimeout(() => { if (!S.get().ready) S.set({ ready: true, waking: true }); }, 3000);
  return first = finishGoogle().then(r => { google = r; return refresh(); }).catch(e => { const s = e?.response?.status; if (s === 401 || s === 403) forget(); S.set({ ready: true, user: null, waking: !e?.response }); return null; }).finally(() => clearTimeout(late));
}
export async function logIn(email, password) {
  const r = await api.post('/auth/login', new URLSearchParams({ username: email.trim(), password }), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }); token(r.access_token);
  try { return await refresh(); } catch { const user = r.user || { email }; S.set({ ready: true, user, waking: false }); return user; }
}
export async function signUp(name, email, password) { await api.post('/auth/register', { email: email.trim(), password, name: name.trim() }); return logIn(email, password); }
export async function logOut(quiet) { if (!quiet) { try { await api.post('/auth/logout'); } catch { /* the token goes either way */ } } forget(); keep.drop('history_clear_timestamp', true); outside.forEach(f => f()); S.set({ ready: true, user: null }); }
export const firstName = u => ((u && u.name) || '').trim().split(/\s+/)[0];
export const patch = user => S.set(s => ({ user: { ...s.user, ...user } }));
/* Google sends people back to the start page. The note says that they were on their way in. */
export { googleURL } from '../../googleLogin';
export const viaGoogle = e => { keep.set('phishx_google', '1', true); startGoogle(e); };
/* Google said yes, yet nobody is logged in. */
export const googleFailed = () => google === false && !S.get().user;
/* Where someone wanted to go before they had to log in. */
export const wants = path => keep.set('phishx_next', path, true);
export function wanted() { const p = keep.get('phishx_next', true); keep.drop('phishx_next', true); keep.drop('phishx_google', true); return p && /^\/[a-z]/.test(p) ? p : '/scanner'; }
export const fromGoogle = () => { const yes = !!keep.get('phishx_google', true); keep.drop('phishx_google', true); return yes; };
/* The account rules of the server, so a form can show them while you type. */
export const RULES = [['8 characters or more', p => p.length >= 8], ['A number', p => /\d/.test(p)], ['A capital letter', p => /[A-Z]/.test(p)], ['A symbol such as ! or #', p => /[!@#$%^&*(),.?":{}|<>]/.test(p)]];
export const strong = p => RULES.every(r => r[1](p));
