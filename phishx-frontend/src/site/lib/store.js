/* A small shared value that React pages can follow. */
import { useSyncExternalStore } from 'react';

export function store(first) {
  let v = first; const subs = new Set(), sub = f => { subs.add(f); return () => subs.delete(f); };
  return { get: () => v, set(p) { v = { ...v, ...(typeof p === 'function' ? p(v) : p) }; subs.forEach(f => f()); }, use: () => useSyncExternalStore(sub, () => v, () => first) };
}
/* Browser storage that never throws, also in private windows. */
export const keep = {
  get(k, session) { try { return (session ? sessionStorage : localStorage).getItem(k); } catch { return null; } },
  set(k, v, session) { try { (session ? sessionStorage : localStorage).setItem(k, v); } catch { /* full or blocked */ } },
  drop(k, session) { try { (session ? sessionStorage : localStorage).removeItem(k); } catch { /* blocked */ } }
};
