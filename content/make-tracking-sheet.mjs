// Taslak tarifler için doğrulama takip tablosu üretir: content/dogrulama-takip.csv
// Çalıştır: node content/make-tracking-sheet.mjs
// Risk sınıfı yalnızca ÖNCELİK içindir; "güvenli" kanıtı değildir.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here).filter((f) => /^recipes-draft-batch\d+\.json$/.test(f)).sort();
const norm = (s) => String(s).toLocaleLowerCase('tr-TR');

const HIGH = /tavuk|hindi|kıyma|karides|balık|somon|alabalık|sardalya|hamsi|ton |çipura|levrek|ahtapot|midye/;
const MID_MEAT = /dana|kuzu|et /;
const MID_PROC = /kızart|maya|hamur|yufka/;
const PACKAGED = /tarhana|salça|konserve|ton balığı|soya sosu|kaşar|yufka|lavaş|tortilla|köri|krema|kabartma tozu|nişasta|pirinç unu|kakao|vanilya|salep|nar ekşisi|galeta|erişte|şehriye|makarna|spagetti|penne|lazanya/;

function risk(r) {
  const ing = r.ingredients.map(([, n]) => norm(n)).join(' | ');
  const steps = norm(r.instructions.join(' '));
  if (HIGH.test(ing)) return 'yüksek';
  if (MID_MEAT.test(ing) || MID_PROC.test(steps) || MID_PROC.test(ing) || r.safety.allergens.includes('egg')) return 'orta';
  return 'düşük';
}
const packaged = (r) => [...new Set(r.ingredients.map(([, n]) => norm(n)).filter((n) => PACKAGED.test(n)))];

const rows = [];
for (const f of files) {
  for (const r of JSON.parse(readFileSync(join(here, f), 'utf8')).recipes) {
    rows.push({
      id: r.id,
      baslik: r.title,
      dosya: f.replace('recipes-draft-', '').replace('.json', ''),
      risk: risk(r),
      alerjenler: r.safety.allergens.join('+') || '-',
      paketli_urunler: packaged(r).join('; ') || '-',
      sure_taslak_dk: r.mins,
    });
  }
}

const cols = ['id', 'baslik', 'dosya', 'risk', 'alerjenler', 'paketli_urunler', 'sure_taslak_dk',
  'durum', 'pisiren', 'tarih', 'sure_gercek_dk', 'olcu_duzeltme', 'etiket_kontrol', 'alerjen_dogrulandi', 'besin_hesaplandi', 'fotograf', 'notlar'];
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const lines = [cols.join(',')];
for (const row of rows) lines.push(cols.map((c) => esc(c === 'durum' ? 'taslak' : row[c] ?? '')).join(','));
writeFileSync(join(here, 'dogrulama-takip.csv'), `﻿${lines.join('\r\n')}\r\n`);

// Özet
const count = (fn) => rows.filter(fn).length;
const out = {
  toplam: rows.length,
  risk: { yüksek: count((r) => r.risk === 'yüksek'), orta: count((r) => r.risk === 'orta'), düşük: count((r) => r.risk === 'düşük') },
  paketliUrunlu: count((r) => r.paketli_urunler !== '-'),
  alerjenBeyaniOlmayan: count((r) => r.alerjenler === '-'),
};
const keys = ['milk', 'egg', 'gluten', 'nuts', 'fish', 'shellfish', 'soy', 'peanut'];
out.alerjenSiz = Object.fromEntries(keys.map((k) => [k, count((r) => !r.alerjenler.split('+').includes(k))]));
console.log(JSON.stringify(out, null, 2));
