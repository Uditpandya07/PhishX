/* Security stories from Hacker News. Our server collects them, so ad blockers do not get in the way. */
import { api, why } from './api';
import { store } from './store';

const S = store({ list: null, error: '', at: 0 }); let asked = null;
export const useNews = S.use;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'an outside site'; } };
const TAGS = [['AI', /\b(ai|gpt|llm|llms|gemini|claude|openai)\b/], ['Security', /hack|breach|phish|securit|malware|ransom|exploit|vulnerab|\bcve\b|privacy/], ['Crypto', /crypto|bitcoin/], ['Apple', /\b(apple|mac|macos|ios|iphone)\b/], ['Google', /google|android/], ['Microsoft', /microsoft|windows/]];
const tags = t => { const s = t.toLowerCase(), l = TAGS.filter(x => x[1].test(s)).map(x => x[0]); return (l.length ? l : ['Tech']).slice(0, 2); };
/* Only http and https addresses are ever turned into links. */
const row = s => ({ id: String(s.id || s.url), title: s.title, url: s.url, site: host(s.url), points: s.score || s.points || 0, by: s.by || s.author || '', at: new Date((s.time || 0) * 1000), tags: tags(s.title) });
export async function loadNews(force) {
  if (asked) return asked; if (!force && S.get().list && Date.now() - S.get().at < 6e4) return S.get().list;
  asked = api.get('/news/').then(d => { if (d.status !== 'success') throw new Error(d.message || 'The news could not be loaded.'); const list = d.data.filter(s => s && s.title && /^https?:\/\//i.test(s.url || '')).map(row); S.set({ list, error: '', at: Date.now() }); return list; }).catch(e => { S.set({ error: why(e, 'The news could not be loaded.') }); return null; }).finally(() => { asked = null; });
  return asked;
}
