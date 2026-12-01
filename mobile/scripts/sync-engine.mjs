// Kök dizindeki Sofra motorunu (tek doğruluk kaynağı) uygulamaya kopyalar.
// Çalıştır: npm run sync-engine
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const out = join(here, '..', 'src', 'engine');
mkdirSync(out, { recursive: true });

const files = [
  ['SOFRA-ALGORITHM-V1.mjs', 'algorithm.js'],
  ['SOFRA-SAFETY-V1.mjs', 'safety.js'],
  ['SOFRA-FIT-V1.mjs', 'fit.js'],
];
for (const [src, dst] of files) {
  let code = readFileSync(join(root, src), 'utf8');
  code = code.replace(/'\.\/SOFRA-SAFETY-V1\.mjs'/g, "'./safety.js'");
  const banner = `// OTOMATİK KOPYA: ${src} — elle düzenleme, \`npm run sync-engine\` ile yenile.\n`;
  writeFileSync(join(out, dst), banner + code);
}
// Taslak tarif içeriği (kökteki content/) — uygulamaya JSON olarak kopyalanır.
import { copyFileSync } from 'node:fs';
mkdirSync(join(here, '..', 'src', 'content'), { recursive: true });
copyFileSync(join(root, 'content', 'recipes-draft-batch1.json'), join(here, '..', 'src', 'content', 'recipes-draft-batch1.json'));
console.log('engine senkronlandı:', files.map((f) => f[1]).join(', '));
