/* The older PhishX site stays available. A cookie remembers, until the browser closes, that someone chose it. */
const NAME = 'phishx_version';
export function older(e) { if (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); } document.cookie = `${NAME}=classic; path=/; SameSite=Lax`; location.href = '/'; }
export function newer(e) { if (e) e.preventDefault(); document.cookie = `${NAME}=; path=/; max-age=0; SameSite=Lax`; location.href = '/'; }
export const settle = () => { if (document.cookie.includes(NAME + '=')) document.cookie = `${NAME}=; path=/; max-age=0; SameSite=Lax`; };
export const onOlder = () => document.cookie.includes(NAME + '=classic') || location.pathname.startsWith('/classic');
