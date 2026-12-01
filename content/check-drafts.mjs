// Taslak tarif dosyalarını (content/recipes-draft-batch*.json) doğrular.
// Çalıştır: node content/check-drafts.mjs
// Kontroller: benzersiz id, yapı, geçerli alerjen anahtarları ve malzeme → alerjen çapraz kontrolü.
// Bu kontrol yazarın beyanındaki unutulmuş alerjenleri yakalar; "güvenli" kanıtı DEĞİLDİR.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog } from '../SOFRA-ALGORITHM-V1.mjs';
import { SAFETY_KEYS } from '../SOFRA-SAFETY-V1.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here).filter((f) => /^recipes-draft-batch\d+\.json$/.test(f)).sort();

// Malzeme anahtar sözcüğü → gerekli alerjen. Sözcük, malzeme adında geçiyorsa beyan zorunlu.
const HINTS = [
  [/yumurta/, 'egg'],
  [/süt|yoğurt|peynir|kaşar|tereyağı|krema|kefir|kaymak|labne|salep/, 'milk'],
  [/\bun\b|ekmek|makarna|bulgur|şehriye|galeta|yufka|irmik|tarhana|noodle|yulaf|hamur|kuskus|erişte|lavaş|tortilla|lazanya|spagetti|penne|kadayıf|mantı|pide|arpa|buğday|çavdar|bisküvi/, 'gluten'],
  [/ceviz|fındık|badem|antep fıstığı|çam fıstığı|kaju|kestane/, 'nuts'],
  [/yer fıstığı|fıstık ezmesi/, 'peanut'],
  [/balık|somon|levrek|hamsi|ton |çipura|sardalya|alabalık|palamut|istavrit|uskumru|lüfer|mezgit/, 'fish'],
  [/karides|midye|kalamar|yengeç|ahtapot|ıstakoz/, 'shellfish'],
  [/soya/, 'soy'],
];
const norm = (s) => s.toLocaleLowerCase('tr-TR');

const ids = new Set(catalog.map((r) => r.id));
let count = 0;
const problems = [];

for (const file of files) {
  const data = JSON.parse(readFileSync(join(here, file), 'utf8'));
  for (const r of data.recipes) {
    count += 1;
    const at = `${file}:${r.id}`;
    if (ids.has(r.id)) problems.push(`${at} id tekrarlı`);
    ids.add(r.id);
    for (const k of ['title', 'emoji']) if (!r[k]) problems.push(`${at} ${k} yok`);
    for (const k of ['mins', 'servings']) if (!(Number.isInteger(r[k]) && r[k] > 0)) problems.push(`${at} ${k} geçersiz`);
    if (!Array.isArray(r.tags) || !r.tags.length) problems.push(`${at} etiket yok`);
    if (r.fit && !Array.isArray(r.fitGoals)) problems.push(`${at} fit ama fitGoals yok`);
    if (!r.ingredients?.length || !r.ingredients.every((i) => Array.isArray(i) && i.length === 2 && i[0] && i[1])) problems.push(`${at} malzeme biçimi hatalı`);
    if (!(r.instructions?.length >= 3)) problems.push(`${at} adım sayısı az`);
    const declared = r.safety?.allergens;
    if (!Array.isArray(declared)) { problems.push(`${at} safety.allergens yok`); continue; }
    for (const a of declared) if (!SAFETY_KEYS.includes(a)) problems.push(`${at} geçersiz alerjen: ${a}`);
    const text = r.ingredients.map(([, name]) => norm(name)).join(' | ');
    for (const [re, key] of HINTS) {
      if (re.test(text) && !declared.includes(key)) problems.push(`${at} malzemede ${key} ipucu var ama beyan edilmemiş`);
    }
  }
}

assert.equal(problems.length, 0, `\n${problems.join('\n')}`);
console.log(`DRAFT_CHECK_OK files=${files.length} recipes=${count}`);
