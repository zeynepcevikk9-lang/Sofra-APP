import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as engine from '../index.mjs';
import { DRAFTS, RECIPES, recipe } from './helpers.mjs';

const ROLES = ['ana', 'corba', 'yan', 'salata', 'kahvalti', 'tatli', 'icecek'];
const BASES = ['et', 'kiyma', 'tavuk', 'balik', 'bakliyat', 'sebze', 'hamur', 'yumurta', 'diger'];

test('200 tarifin tamamı sözleşmeye uygun kuruluyor', () => {
  assert.ok(RECIPES.length >= 200);
  assert.equal(new Set(RECIPES.map((r) => r.id)).size, RECIPES.length);
  for (const r of RECIPES) {
    assert.ok(ROLES.includes(r.role) && BASES.includes(r.base), r.title);
    assert.equal(r.draft, true, `${r.title} doğrulanmadan taslaktan çıkmamalı`);
    assert.equal(r.safety.verified, false);
    if (r.nutrition) assert.deepEqual(Object.keys(r.nutrition).sort(), ['carbs_g', 'fat_g', 'fiber_g', 'kcal', 'protein_g']);
    for (const [, name] of r.ingredients) assert.ok(engine.findIngredient(name), `sözlükte yok: ${name} (${r.title})`);
  }
  for (const role of ROLES) assert.ok(RECIPES.some((r) => r.role === role), role);
});

test('görevler yemeğin gerçek yerine göre', () => {
  const expected = {
    icecek: 'limonata ayran meyveli_smoothie zencefilli_limonlu_cay salep visne_kompostosu nane_limon',
    salata: 'coban_salata cacik haydari acili_ezme kuru_fasulye_piyazi kisir havuc_tarator semizotu_salatasi mevsim_salata yogurtlu_patates_salatasi',
    yan: 'sehriyeli_pilav bulgur_pilavi patates_puresi ic_pilav kuskus_pilavi firinda_patates_dilimleri',
    ana: 'tavuklu_pilav tonbalikli_salata tavuklu_salata tonbalikli_pilav peynirli_borek ispanakli_gozleme mucedderi kuru_fasulye ev_manti',
    corba: 'yayla_corbasi tarhana_corbasi ezogelin_corbasi',
    kahvalti: 'menemen kahvalti_tabagi pankek peynirli_pogaca',
    tatli: 'sutlac suzme_yogurtlu_meyve firinda_elma',
  };
  for (const [role, names] of Object.entries(expected)) for (const name of names.split(' ')) assert.equal(recipe(name).role, role, name);
  const bases = { kiymali_makarna: 'kiyma', etli_nohut: 'et', tonbalikli_salata: 'balik', karidesli_makarna: 'balik', hindi_sote: 'tavuk', nohutlu_ispanak: 'bakliyat', domates_soslu_makarna: 'hamur', menemen: 'yumurta', zeytinyagli_pirasa: 'sebze' };
  for (const [name, base] of Object.entries(bases)) assert.equal(recipe(name).base, base, name);
});

test('miktarı çözülemeyen ya da kaynaksız malzeme kaloriyi boş bırakır', () => {
  const sample = DRAFTS.find((draft) => draft.id === 'recipe_izgara_kofte');
  assert.ok(engine.buildRecipe(sample).nutrition);
  assert.equal(engine.buildRecipe({ ...sample, ingredients: [...sample.ingredients, ['biraz', 'maydanoz']] }).nutrition, null);
  assert.equal(engine.buildRecipe({ ...sample, ingredients: [...sample.ingredients, ['1 adet', 'ejder meyvesi']] }).nutrition, null);
});

test('uygulamaya giden modüller sade: node yok, geriye bakış yok, ad çakışması yok', async () => {
  const dir = new URL('../', import.meta.url);
  const skip = new Set(['index.mjs', 'nutrition.mjs', 'recipe-source.mjs', 'catalog.mjs']);
  const owner = new Map();
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.mjs') && !skip.has(name))) {
    const code = readFileSync(new URL(file, dir), 'utf8');
    assert.doesNotMatch(code, /from 'node:|\(\?<[=!]|\\p\{|\\b/, file);
    for (const [, from] of code.matchAll(/from '\.\/([\w./-]+)'/g)) assert.ok(!skip.has(from) && !from.includes('/'), `${file} → ${from}`);
    for (const name of Object.keys(await import(new URL(file, dir)))) {
      assert.ok(!owner.has(name), `${name}: ${file} ve ${owner.get(name)}`);
      owner.set(name, file);
    }
  }
});

test('sözleşmedeki her değer dışa aktarılıyor', () => {
  const contract = readFileSync(new URL('../index.d.mts', import.meta.url), 'utf8');
  for (const [, name] of contract.matchAll(/^export (?:function|const) (\w+)/gm)) assert.ok(name in engine, name);
});
