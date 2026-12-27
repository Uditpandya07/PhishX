/* The threat feed. It is made up until a live source is connected, and the page says so. */
import { store } from './store';

export const SECTORS = [['Financial services', 42], ['Healthcare and pharma', 28], ['IT and technology', 15], ['Government and defence', 10], ['Critical infrastructure', 5]];
const FROM = [['Russian Federation', 12450], ['China', 9820], ['United States', 7100], ['Iran', 4300], ['North Korea', 3100]];
const hold = v => Math.max(240, Math.min(960, v));
let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const begin = () => { let v = 520; const vol = []; for (let i = 0; i <= 60; i++) { v = hold(v + (rnd() - .48) * 130); vol.push(Math.round(v)); } return { total: 8492104, vol, from: FROM.map(x => x[1]) }; };
const S = store(begin());
export const useSim = S.use, ORIGINS = FROM.map(x => x[0]);
export const tick = () => S.set(s => { const v = Math.round(hold(s.vol[60] + (Math.random() - .5) * 150)); return { total: s.total + Math.round(v / 6), vol: [...s.vol.slice(1), v], from: s.from.map(n => n + Math.floor(Math.random() * 12)) }; });
