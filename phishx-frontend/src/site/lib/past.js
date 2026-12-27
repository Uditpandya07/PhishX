/* The links someone has checked. With an account they come from the server; without one they last as long as the tab. */
import { api, when, why } from './api';
import { store, keep } from './store';
import { meNow, onLeave } from './me';
import { explain, ownerOf } from './links';

const S = store({ list: null, error: '', loading: false }); let guest = [], asked = null;
export const usePast = S.use, pastNow = S.get, LIMIT = 500;
const row = r => { const e = explain(r.url, r); return { id: String(r.id), url: r.url, owner: ownerOf(r.url), verdict: e.verdict, risk: e.risk, at: when(r.timestamp) || new Date(), result: e }; };
const hiddenBefore = () => +(keep.get('history_clear_timestamp', true) || 0);

export async function load() {
  if (!meNow().user) { S.set({ list: guest, error: '', loading: false }); return guest; }
  if (asked) return asked; S.set({ loading: true, error: '' });
  asked = api.get('/scans/history?limit=' + LIMIT).then(d => { const from = hiddenBefore(), list = (Array.isArray(d) ? d : []).filter(r => r && r.url).map(row).filter(r => +r.at > from); S.set({ list, loading: false }); return list; }).catch(e => { S.set(s => ({ list: s.list, loading: false, error: why(e, 'Your history could not be loaded.') })); return null; }).finally(() => { asked = null; });
  return asked;
}
/* A new check. Guests keep it on this page only. */
export function add(url, result) { const r = { id: result.id || 'now-' + Date.now(), url, owner: result.owner, verdict: result.verdict, risk: result.risk, at: new Date(), result }; if (meNow().user) { S.set(s => ({ list: s.list ? [r, ...s.list.filter(x => x.id !== r.id)] : s.list })); setTimeout(load, 400); } else { guest = [r, ...guest]; S.set({ list: guest }); } }
export async function remove(id) { if (meNow().user && !id.startsWith('now-')) await api.del('/scans/' + id); guest = guest.filter(r => r.id !== id); S.set(s => ({ list: (s.list || []).filter(r => r.id !== id) })); }
/* Deletes everything on the server, for good. */
export async function wipe() { await api.del('/scans/me'); keep.drop('history_clear_timestamp', true); guest = []; S.set({ list: [] }); }
export const reset = () => S.set({ list: null, error: '' });
onLeave(() => { guest = []; S.set({ list: null, error: '', loading: false }); });
