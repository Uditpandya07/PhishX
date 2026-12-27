/* Checking a link: sends it to the server, follows its progress and hands the answer to the page and the 3D stage. */
import { api, API_URL, isConfigured, why } from './api';
import { store, keep } from './store';
import { meNow, begin, hadLogin, onLeave, recent, refresh } from './me';
import { add, load } from './past';
import { valid, explain, frontOf, features, normalize } from './links';
import { stage } from '../engine/stage';
import { scanner } from '../engine/walk';

const NONE = { phase: 'idle', result: null, progress: 0, slow: false, error: '', out: false, bad: '', limit: false, face: 1, sent: '', chat: [], thinking: false };
const S = store({ url: '', recent: [], ...NONE });
export const useScan = S.use, scanNow = S.get, setUrl = url => S.set({ url, bad: '' });
let ticket = 0, sock = null, clock = 0;
export const STEPS = ['Sending your link', 'Reading the address', 'Opening the page', 'Asking 50 trees and outside sources', 'Writing down the reasons'];
export const stepOf = p => p < 11 ? 0 : p < 32 ? 1 : p < 58 ? 2 : p < 82 ? 3 : 4;

export function recall() { try { const l = JSON.parse(keep.get('phishx_recent_scans') || '[]'); if (Array.isArray(l)) S.set({ recent: l.filter(x => typeof x === 'string').slice(0, 5) }); } catch { /* old or broken list */ } }
function remember(url) { const recent = [url, ...S.get().recent.filter(u => u !== url)].slice(0, 5); keep.set('phishx_recent_scans', JSON.stringify(recent)); S.set({ recent }); }
const used = () => parseInt(keep.get('freeScansUsed') || '0', 10) || 0;
export const isGuest = () => { const m = meNow(); return m.ready && !m.user && !(m.waking && hadLogin()); };
export const spent = () => isGuest() && used() >= 1;
const stop = () => { clearInterval(clock); if (sock) { const s = sock; sock = null; s.onclose = s.onerror = s.onmessage = null; try { s.close(); } catch { /* already closed */ } } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* The server answers over a live connection. If that breaks, someone with an account can still find the answer in their history. */
function listen(task, on) {
  return new Promise((done, fail) => {
    let over = false; const end = f => { if (!over) { over = true; clearTimeout(limit); f(); } }, limit = setTimeout(() => end(() => fail(new Error('lost'))), 90000);
    let ws; try { ws = sock = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/api/v1/ws/scans/${task}`); } catch { return end(() => fail(new Error('lost'))); }
    ws.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch { return; } if (d.progress) on(d.progress); if (d.status === 'COMPLETED') end(() => done(d.result || {})); else if (d.status === 'FAILED') end(() => fail(new Error(d.error || 'The check failed.'))); };
    ws.onerror = ws.onclose = () => end(() => fail(new Error('lost')));
  });
}
async function dig(url, since) { if (!meNow().user) return null; for (let i = 0; i < 6; i++) { try { const l = await api.get('/scans/history?limit=5'), r = l.find(x => x.url === url && new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(x.timestamp) ? x.timestamp : x.timestamp + 'Z') > since); if (r) return { ...r, features: r.features_json || {} }; } catch { /* try again */ } await sleep(2500); } return null; }

/* Nothing has been checked yet: the word on the wall follows what is being typed. */
export const preview = url => scanner.say(url ? frontOf(url) : 'CHECK');

export async function check(raw) {
  const url = (raw || '').trim(), s = S.get(); if (s.phase === 'busy') return;
  if (!valid(url)) { S.set({ url: raw || '', bad: url ? 'That does not look like a web address. Try something like example.com/login' : 'Paste a link first.', limit: false }); return; }
  if (!meNow().ready) await Promise.race([begin(), sleep(3000)]);
  // Without this, a check made after the login ran out would work, but not be saved.
  if (meNow().user && !recent()) { const mine = ++ticket; S.set({ ...NONE, url, phase: 'busy', progress: 1 }); try { await refresh(); } catch { if (!meNow().user) { S.set({ ...NONE, url, phase: 'failed', out: true }); return; } } if (mine !== ticket) return; S.set({ ...NONE, url }); }
  if (spent()) { S.set({ ...NONE, url, limit: true }); scanner.reset(); return; }
  if (!isConfigured) { S.set({ ...NONE, url, phase: 'failed', error: 'The PhishX server address is not set, so links cannot be checked right now.' }); return; }
  const my = ++ticket, t0 = Date.now(), up = p => { if (my !== ticket) return; S.set(v => p > v.progress ? { progress: p } : {}); scanner.progress(S.get().progress); };
  stop(); S.set({ ...NONE, url, phase: 'busy', progress: 1 }); scanner.begin(frontOf(url), features(normalize(url)));
  clock = setInterval(() => { const p = S.get().progress; if (p < 90) up(p + Math.max(.2, (90 - p) / 40)); if (Date.now() - t0 > 6500 && !S.get().slow) S.set({ slow: true }); }, 100);
  try {
    const r = await api.post('/scans/predict', { url }, { timeout: 120000 }); if (my !== ticket) return;
    let res = r.status === 'COMPLETED' && r.result ? r.result : null;
    if (!res) { try { res = await listen(r.task_id, up); } catch (e) { if (my !== ticket) return; if (e.message !== 'lost') throw e; res = await dig(url, new Date(t0 - 5000)); if (!res) throw new Error('The connection dropped before the answer came back. Please try again.'); } }
    if (my !== ticket) return; if (res.error) throw new Error(String(res.error));
    // A quick answer still gets a moment on screen, so the loader never just flashes by.
    const left = 1100 - (Date.now() - t0); if (left > 0) await sleep(left); if (my !== ticket) return;
    stop(); S.set({ progress: 100 }); const result = explain(url, res), ok = await scanner.finish(result); if (my !== ticket || !ok) return;
    if (isGuest()) keep.set('freeScansUsed', String(used() + 1)); remember(url); S.set({ phase: 'done', result, face: 1 }); add(url, result);
  } catch (e) { if (my !== ticket) return; stop(); scanner.fail(); S.set({ phase: 'failed', progress: 0, error: why(e, 'The check did not finish. Please try again.') }); }
}
export function cancel() { ticket++; stop(); scanner.cancel(); S.set({ ...NONE }); }
export function clear() { ticket++; stop(); scanner.reset(); S.set({ ...NONE, url: '' }); }
/* Shows a finished result: one of the examples, or a link from the history. First its front, then the camera walks round. */
export function present(url, result) { const my = ++ticket; stop(); S.set({ ...NONE, url, phase: 'done', result, face: 0 }); scanner.show(result, 0); setTimeout(() => { if (my === ticket) { S.set({ face: 1 }); scanner.turn(1); } }, 420); }
/* The same, but at rest on what the link really is. For links picked from the history. */
export function showIn(url, result) { ticket++; stop(); S.set({ ...NONE, url, phase: 'done', result, face: 1 }); scanner.show(result, 1); }
/* Walks to the scanner first and does something there once the page stands still. */
export function visit(then) { stage.navigate('/scanner'); const t0 = Date.now(), wait = () => { const c = stage.cur; if (c && c.id === '/scanner' && c.live && !stage.turn || Date.now() - t0 > 8000) then(); else setTimeout(wait, 60); }; setTimeout(wait, 60); }
export function face(k) { S.set({ face: k }); scanner.turn(k); }

/* Tells us a verdict is wrong. Only with an account, because the report belongs to a saved check. */
export async function report(comment) {
  const s = S.get(), r = s.result; if (!r) return; let id = r.id; if (!id) { const l = await api.get('/scans/history?limit=5'), m = l.find(x => x.url === s.url.trim()); id = m && m.id; }
  if (!id) throw new Error('This check is not in your history, so it cannot be reported. Check the link again first.');
  await api.post('/feedback/', { scan_id: id, feedback_type: r.risk >= 70 ? 'false_positive' : 'false_negative', comment: comment.trim() || 'Submitted via Quick Action' }); S.set({ sent: 'done' });
}
const hour = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export async function say(text) {
  const msg = text.trim().slice(0, 500), s = S.get(); if (!msg || s.thinking || !s.result) return; const past = s.chat.filter(m => !m.bad).slice(-20).map(m => ({ role: m.role, content: m.content.slice(0, 2000) })), my = ticket;
  S.set(v => ({ chat: [...v.chat, { role: 'user', content: msg, at: hour() }], thinking: true })); let m;
  try { const r = await api.post('/chat/message', { message: msg, url: s.result.url.slice(0, 2048), risk_score: s.result.risk, features: { triggered_flags: (s.result.flags || []).slice(0, 20) }, history: past }); m = { role: 'model', content: r.reply || 'There was no answer this time. Please ask again.' }; } catch (e) { m = { role: 'model', content: why(e, 'The assistant could not be reached.'), bad: true }; }
  if (my === ticket) S.set(v => ({ chat: [...v.chat, { ...m, at: hour() }], thinking: false }));
}
export const forgetChat = () => S.set({ chat: [] });
/* On a shared computer the next person must not see what was checked before. */
onLeave(() => { clear(); keep.drop('phishx_recent_scans'); S.set({ recent: [] }); });
/* Logging in: the result stays, the "one free check" notice goes. */
export const unlock = () => { S.set({ limit: false }); load(); };
/* The word was turned by hand. */
export const look = k => S.set({ face: k });
