import assert from 'node:assert/strict';
import { test } from 'node:test';
import { foldText, kidNotes } from '../index.mjs';
import { RECIPES, recipe } from './helpers.mjs';

const text = (name, age) => kidNotes(recipe(name), age).map((note) => note.text).join(' ');

test('en çok 4 kısa not; 4 yaş üstü daha kısa', () => {
  for (const r of RECIPES) for (const age of ['12-23ay', '2-3yas', '4+']) {
    const notes = kidNotes(r, age);
    assert.ok(notes.length <= (age === '4+' ? 2 : 4), r.title);
    assert.equal(new Set(notes.map((note) => note.text)).size, notes.length, r.title);
    for (const note of notes) {
      assert.ok(['ayir', 'doku', 'dikkat', 'verme'].includes(note.kind));
      assert.ok(note.text.length <= 110 && /\.$/.test(note.text), note.text);
      assert.doesNotMatch(note.text, /güvenli|garanti|alerji/i);
    }
  }
});

test('notlar yalnız tarifte gerçekten olan malzemeden söz eder', () => {
  const claims = [[/mısır/i, /^misir$/], [/nohut/i, /nohut/], [/ceviz/i, /ceviz/], [/çam fıstığı/i, /cam fistigi/], [/kuş üzüm/i, /kus uzumu/], [/havuç/i, /havuc/], [/elma/i, /elma/], [/zeytinin/i, /^zeytin$/], [/balığı/i, /levrek|cipura|hamsi|alabalik|sardalya/], [/somon/i, /somon/], [/tavuğu/i, /tavuk/], [/çilek/i, /cilek/], [/karides/i, /karides/], [/peynir/i, /peynir/], [/bezelye/i, /bezelye/], [/soya/i, /soya/], [/acıyı/i, /pul biber|aci biber/], [/köri/i, /kori/]];
  for (const r of RECIPES) for (const age of ['12-23ay', '2-3yas', '4+']) for (const note of kidNotes(r, age)) for (const [word, ingredient] of claims) {
    if (word.test(note.text)) assert.ok(r.ingredients.some(([, name]) => ingredient.test(foldText(name))), `${r.title}: ${note.text}`);
  }
});

test('önemli riskler atlanmaz', () => {
  for (const age of ['12-23ay', '2-3yas']) {
    assert.match(text('firinda_levrek', age), /kılçık/);
    assert.match(text('firinda_tavuk_kanat', age), /kemi/);
    assert.match(text('havuc_tarator', age), /Cevizi bütün/);
    assert.match(text('ic_pilav', age), /Kuş üzümlerini/);
    assert.match(text('mevsim_salata', age), /Mısır tanelerini/);
    assert.match(text('nohutlu_salata', age), /Nohutları çatalla ez/);
    assert.match(text('kahvalti_tabagi', age), /çekirdeğini/);
    assert.match(text('etli_nohut', age), /Eti lif lif/);
  }
  assert.match(text('sutlac', '12-23ay'), /iki yaşından önce verme/);
  assert.match(text('kirmizi_mercimek_corbasi', '12-23ay'), /Tuzunu eklemeden/);
  assert.doesNotMatch(text('havuc_corbasi', '12-23ay'), /Çiğ havuç|çatalla/);
  assert.match(text('hamsi_tava', '4+'), /kılçığını/);
});
