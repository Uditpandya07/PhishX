/* Every call to the PhishX server goes through here. */
import axios from 'axios';
import { API_URL, isConfigured } from '../../config';

export { API_URL, isConfigured };
export const at = p => `${API_URL}/api/v1${p}`;
const go = (method, p, data, o) => isConfigured ? axios({ method, url: at(p), data, ...o }).then(r => r.data) : Promise.reject(new Error('The PhishX server address is not set, so nothing can be loaded.'));
export const api = {
  get: (p, o) => go('get', p, undefined, o), post: (p, data = {}, o) => go('post', p, data, o), put: (p, data, o) => go('put', p, data, o), del: (p, o) => go('delete', p, undefined, o)
};
const unheard = e => !!e && !e.response && (e.code === 'ERR_NETWORK' || e.code === 'ECONNABORTED');
/* A crash on the server reaches the browser without any answer, so both cases count as one. */
export const broke = e => e?.response ? e.response.status >= 500 : unheard(e) && navigator.onLine !== false;
/* The server does not know this login, or not any more. */
export const ranOut = e => { const s = e?.response?.status, d = e?.response?.data?.detail; return typeof d === 'string' && (s === 401 && d === 'Not authenticated' || s === 403 && /^(Could not validate|Invalid token)/.test(d)); };
/* What went wrong, in words a person can use. */
export function why(e, fallback = 'Something went wrong. Please try again.') {
  const d = e?.response?.data?.detail, s = e?.response?.status;
  if (ranOut(e)) return 'Your login ran out. Please log in again.';
  if (Array.isArray(d) && d[0]?.msg) return clean(d[0].msg);
  if (typeof d === 'string' && d) return clean(d);
  if (s === 429) return 'That was a bit fast. Wait a minute and try again.';
  if (s === 401) return 'You are logged out. Log in and try again.';
  if (s >= 500) return 'The server ran into a problem. Please try again in a moment.';
  if (unheard(e)) return navigator.onLine === false ? 'You are offline. Connect to the internet and try again.' : 'The server did not answer. Please try again in a minute.';
  return e?.message && !e.response ? e.message : fallback;
}
const clean = t => { const s = String(t).replace(/^Value error, /, '').trim(); return /[.!?]$/.test(s) ? s : s + '.'; };
/* The server sends its times in UTC, sometimes without saying so. */
export const when = t => { if (!t) return null; const d = new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(t) ? t : t + 'Z'); return isNaN(d) ? null : d; };
export const day = t => { const d = t instanceof Date ? t : when(t); return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
export const dayTime = t => { const d = t instanceof Date ? t : when(t); return d ? `${day(d)}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''; };
