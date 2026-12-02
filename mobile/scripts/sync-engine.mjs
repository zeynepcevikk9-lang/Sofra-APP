// Kök dizindeki Sofra motorunu (tek doğruluk kaynağı) ve taslak tarif içeriğini uygulamaya kopyalar.
// Çalıştır: npm run sync-engine
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const engineOut = join(here, '..', 'src', 'engine');
const contentOut = join(here, '..', 'src', 'content');
mkdirSync(engineOut, { recursive: true });
mkdirSync(contentOut, { recursive: true });

const files = [
  ['SOFRA-ALGORITHM-V1.mjs', 'algorithm.js'],
  ['SOFRA-SAFETY-V1.mjs', 'safety.js'],
  ['SOFRA-FIT-V1.mjs', 'fit.js'],
  ['SOFRA-INGEST-V1.mjs', 'ingest.js'],
];
for (const [src, dst] of files) {
  let code = readFileSync(join(root, src), 'utf8');
  code = code.replace(/'\.\/SOFRA-SAFETY-V1\.mjs'/g, "'./safety.js'");
  const banner = `// OTOMATİK KOPYA: ${src} — elle düzenleme, \`npm run sync-engine\` ile yenile.\n`;
  writeFileSync(join(engineOut, dst), banner + code);
}

// Taslak tarifler: content/recipes-draft-batch*.json → tek dosya.
const batches = readdirSync(join(root, 'content'))
  .filter((name) => /^recipes-draft-batch\d+\.json$/.test(name))
  .sort();
const merged = { status: 'draft_unverified', recipes: [] };
for (const name of batches) {
  merged.recipes.push(...JSON.parse(readFileSync(join(root, 'content', name), 'utf8')).recipes);
}
writeFileSync(join(contentOut, 'recipes-draft.json'), `${JSON.stringify(merged, null, 2)}\n`);

console.log('engine senkronlandı:', files.map((f) => f[1]).join(', '));
console.log(`taslak tarif: ${merged.recipes.length} adet, ${batches.length} dosya`);
