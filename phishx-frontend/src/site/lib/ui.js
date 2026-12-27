/* Messages, questions and notices that can appear over any page. */
import { store } from './store';

export const ui = store({ toast: null, ask: null, strips: [], menu: false, tour: -1 });
let n = 0, timer = 0;
export function toast(text) { const id = ++n; ui.set({ toast: { id, text } }); clearTimeout(timer); timer = setTimeout(() => ui.set(s => s.toast && s.toast.id === id ? { toast: null } : {}), Math.max(3400, text.length * 65)); }
/* Asks something and answers with the filled-in fields, or null when the person says no. */
export const ask = q => new Promise(done => { const old = ui.get().ask; if (old) old.done(null); ui.set({ ask: { ...q, id: ++n, done(v) { ui.set({ ask: null }); done(v); } } }); });
export const strip = s => { ui.set(v => ({ strips: [...v.strips.filter(x => x.id !== s.id), s] })); return () => unstrip(s.id); };
export const unstrip = id => ui.set(v => ({ strips: v.strips.filter(x => x.id !== id) }));
export async function copy(text, said = 'Copied.') { try { await navigator.clipboard.writeText(text); toast(said); return true; } catch { toast('Your browser did not allow copying.'); return false; } }
