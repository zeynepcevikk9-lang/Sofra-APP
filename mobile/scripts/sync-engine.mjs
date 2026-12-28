// Kökteki motoru (engine/) ve tarifleri (content/) uygulamaya kopyalar. Tek doğruluk kaynağı kök dizindir.
// Çalıştır: npm run sync-engine          Denetle: npm run sync-engine -- --check
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildRecipe } from '../../engine/index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const src = join(here, '..', 'src');
const check = process.argv.includes('--check');
const stale = [];

function put(path, text) {
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8').replace(/\r\n/g, '\n') !== text) stale.push(path);
    return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Besin tablosu uygulamaya gitmez: besin değerleri aşağıda tarif başına hesaplanıp yazılır.
const NOT_IN_APP = new Set(['index.mjs', 'nutrition.mjs', 'recipe-source.mjs', 'catalog.mjs']);
const modules = readdirSync(join(root, 'engine')).filter((name) => name.endsWith('.mjs') && !NOT_IN_APP.has(name)).sort();
for (const name of modules) {
  const code = read(join(root, 'engine', name)).replace(/(from\s+['"]\.\/[\w-]+)\.mjs(['"])/g, '$1.js$2');
  put(join(src, 'engine', name.replace('.mjs', '.js')), `// OTOMATİK KOPYA: engine/${name}. Elle düzenleme; \`npm run sync-engine\` ile yenile.\n${code}`);
}
put(join(src, 'engine', 'index.js'), `// OTOMATİK: \`npm run sync-engine\`\n${modules.map((name) => `export * from './${name.replace('.mjs', '.js')}';`).join('\n')}\n`);
put(join(src, 'engine', 'index.d.ts'), `// OTOMATİK KOPYA: engine/index.d.mts\n${read(join(root, 'engine', 'index.d.mts')).replace(/^.*buildRecipe.*\n/m, '')}`);

const batches = readdirSync(join(root, 'content')).filter((name) => /^recipes-draft-batch\d+\.json$/.test(name)).sort();
const recipes = batches.flatMap((name) => JSON.parse(read(join(root, 'content', name))).recipes.map(buildRecipe));
put(join(src, 'content', 'recipes.json'), `${JSON.stringify(recipes)}\n`);

if (stale.length) {
  console.error(`SYNC_STALE: ${stale.join(', ')}\nÇöz: npm run sync-engine`);
  process.exit(1);
}
console.log(`SYNC_OK modül=${modules.length} tarif=${recipes.length} kalorili=${recipes.filter((r) => r.nutrition).length}`);
