/* The admin's round through the building: fourteen doors, each tried for real. */
import { api, at, API_URL, why } from './api';
import { store, keep } from './store';
import axios from 'axios';

export const CHECKS = [['api', 'API gateway'], ['db', 'Database'], ['scanner', 'Scan history'], ['auth', 'Sign-in'], ['latency', 'Response time'], ['storage', 'Browser storage'], ['cors', 'Allowed origins'], ['oauth', 'Google sign-in'], ['logic', 'Account data'], ['contact', 'Support inbox'], ['news', 'CyberPulse feed'], ['razorpay', 'Razorpay'], ['ai', 'Gemini analyst'], ['phyloc', 'Phyloc']];
const S = store({ state: {}, busy: false, log: [], at: null });
export const useHealth = S.use;
const T = { timeout: 5000 };
export async function round() {
  if (S.get().busy) return; const put = (id, ok, note) => S.set(s => ({ state: { ...s.state, [id]: { ok, note } } })), fail = (id, e, note) => { put(id, false, note); S.set(s => ({ log: [...s.log, { at: new Date(), name: CHECKS.find(c => c[0] === id)[1], why: typeof e === 'string' ? e : why(e) }] })); };
  S.set({ busy: true, log: [], state: Object.fromEntries(CHECKS.map(c => [c[0], { ok: null, note: 'Checking' }])) });
  const tries = [
    async () => { try { await axios.get(API_URL + '/', T); put('api', true, 'Answering'); } catch (e) { fail('api', e, 'No answer'); } },
    async () => { try { const t = performance.now(); await api.get('/admin/stats', T); put('latency', true, Math.round(performance.now() - t) + ' ms'); } catch (e) { fail('latency', e, 'Too slow'); } try { const d = await api.get('/admin/health', T); if (d.database === 'connected') put('db', true, 'Connected'); else fail('db', String(d.database || 'It did not answer as expected.'), 'Not connected'); } catch (e) { fail('db', e, 'Not connected'); } },
    async () => { try { await api.get('/scans/history', T); put('scanner', true, 'Ready'); } catch (e) { fail('scanner', e, 'Not ready'); } },
    async () => { let u; try { u = await api.get('/users/me', T); put('auth', true, 'Working'); } catch (e) { fail('auth', e, 'Not working'); return fail('logic', e, 'Not read'); } if (typeof u.ai_training_enabled === 'boolean') put('logic', true, 'Complete'); else fail('logic', 'A setting is missing from the account data.', 'Incomplete'); },
    async () => { keep.set('phishx_try', 'yes', true); const ok = keep.get('phishx_try', true) === 'yes'; keep.drop('phishx_try', true); if (ok) put('storage', true, 'Writable'); else fail('storage', 'The browser did not keep a test value.', 'Blocked'); },
    async () => { try { const r = await fetch(at('/auth/google/login'), { redirect: 'manual' }); if (r.type !== 'opaqueredirect' && r.status && r.status < 300) throw new Error('The answer was not a redirect to Google.'); put('cors', true, 'Accepted'); put('oauth', true, 'Answering'); } catch (e) { fail('cors', e.message, 'Refused'); fail('oauth', e.message, 'No answer'); } },
    async () => { try { await api.get('/contact/admin/queries', T); put('contact', true, 'Open'); } catch (e) { fail('contact', e, 'Not loading'); } },
    async () => { try { await api.get('/news/', { timeout: 15000 }); put('news', true, 'Fresh'); } catch (e) { fail('news', e, 'Not loading'); } },
    async () => { try { const d = await api.get('/admin/razorpay-health', T); if (d.status !== 'healthy') throw new Error(d.message || 'Razorpay did not confirm the keys.'); put('razorpay', true, d.latency_ms + ' ms'); } catch (e) { fail('razorpay', e, 'Not connected'); } },
    async () => { try { const d = await api.get('/admin/ai-health', { timeout: 15000 }); if (d.status !== 'healthy') throw new Error(d.message || 'Gemini did not answer.'); put('ai', true, d.latency_ms + ' ms'); } catch (e) { fail('ai', e, 'Not connected'); } },
    async () => { try { await api.get('/phyloc/health', T); put('phyloc', true, 'Working'); } catch (e) { fail('phyloc', e, 'Not working'); } }
  ];
  await Promise.all(tries.map(f => f())); S.set({ busy: false, at: new Date() });
}
