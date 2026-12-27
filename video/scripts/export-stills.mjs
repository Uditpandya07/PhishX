import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('..', 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const stills = [
  { frame: 150, file: '01-hook-problem-stack.png' },
  { frame: 460, file: '02-live-url-ai-action.png' },
  { frame: 740, file: '03-bento-architecture-proof.png' },
  { frame: 1080, file: '04-before-after-comparison.png' },
  { frame: 1380, file: '05-ecosystem-phyloc-portal.png' },
  { frame: 1680, file: '06-brand-lockup-cta.png' },
];

for (const s of stills) {
  const outPath = path.join(outDir, s.file);
  console.log(`Exporting frame ${s.frame} -> ${outPath}`);
  execSync(`npx remotion still PhishXLaunch "${outPath}" --frame=${s.frame}`, {
    stdio: 'inherit',
  });
}
console.log('All 6 keyframe stills exported.');
