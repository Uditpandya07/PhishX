import { WORDS } from '../words';

/* The page's big word, already in the right size before any script runs. The 3D stage takes over from it. */
export default function Word({ word, tint, h = .42, stage = true, className = '' }) {
  const t = WORDS[word], one = (i, cls) => { const [w, l, r] = t[i], cap = WORDS.cap[i], W = (w - l - r) * 100; return <svg className={'word ' + cls} viewBox={`0 0 ${W.toFixed(2)} 100`} preserveAspectRatio="xMinYMin meet" aria-hidden="true"><text x={(-l * 100).toFixed(2)} y="100" style={{ font: `900 ${(100 / cap).toFixed(2)}px Archivo,"Arial Black",sans-serif`, fontStretch: i ? '62.5%' : '125%', letterSpacing: '3.5px', fill: tint }}>{word}</text></svg>; };
  const ratio = i => t ? (t[i][0] - t[i][1] - t[i][2]).toFixed(4) : 3;
  return <div className={'stage ' + className} {...(stage ? { 'data-stage': '' } : {})} data-h={h} style={{ '--w0': ratio(0), '--w1': ratio(1), '--h': h * 100 + 'vh' }}>{t && one(0, 'wide')}{t && one(1, 'thin')}</div>;
}
