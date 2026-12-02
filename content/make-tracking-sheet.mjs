// Taslak tarifler için doğrulama takip tablosu üretir: content/dogrulama-takip.csv
// Çalıştır: node content/make-tracking-sheet.mjs
// Tablo yeniden üretilirse, daha önce girilmiş kullanıcı sütunları (durum, pisiren, tarih…) id'ye göre KORUNUR.
// Risk sınıfı yalnızca ÖNCELİK içindir; "güvenli" kanıtı değildir.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// Pilot listesi
const pilotFile = join(here, 'pilot', 'pilot-1.json');
const pilotIds = new Set(existsSync(pilotFile) ? Object.values(JSON.parse(readFileSync(pilotFile, 'utf8')).sessions).flat() : []);

const rows = [];
for (const f of files) {
  for (const r of JSON.parse(readFileSync(join(here, f), 'utf8')).recipes) {
    rows.push({
      id: r.id,
      baslik: r.title,
      dosya: f.replace('recipes-draft-', '').replace('.json', ''),
      pilot: pilotIds.has(r.id) ? 'P1' : '',
      risk: risk(r),
      alerjenler: r.safety.allergens.join('+') || '-',
      paketli_urunler: packaged(r).join('; ') || '-',
      sure_taslak_dk: r.mins,
    });
  }
}

const AUTO = ['id', 'baslik', 'dosya', 'pilot', 'risk', 'alerjenler', 'paketli_urunler', 'sure_taslak_dk'];
const USER = ['durum', 'pisiren', 'tarih', 'sure_gercek_dk', 'ic_sicaklik_c', 'olcu_duzeltme', 'etiket_kontrol', 'alerjen_dogrulandi', 'besin_hesaplandi', 'fotograf', 'notlar'];
const cols = [...AUTO, ...USER];

// Mevcut tablodan kullanıcı girişlerini oku (başlık adına göre; tırnaklı CSV)
function parseCsv(text) {
  const out = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); out.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); out.push(row); }
  return out;
}
const kept = new Map();
const csvPath = join(here, 'dogrulama-takip.csv');
let preserved = 0;
if (existsSync(csvPath)) {
  const table = parseCsv(readFileSync(csvPath, 'utf8').replace(/^﻿/, ''));
  const head = table.shift() ?? [];
  for (const line of table) {
    const rec = Object.fromEntries(head.map((h, i) => [h, line[i] ?? '']));
    if (rec.id) kept.set(rec.id, rec);
  }
}

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const lines = [cols.join(',')];
for (const row of rows) {
  const old = kept.get(row.id) ?? {};
  const rec = { ...row };
  for (const c of USER) {
    rec[c] = old[c] || (c === 'durum' ? 'taslak' : '');
    if (old[c] && !(c === 'durum' && old[c] === 'taslak')) preserved += 1;
  }
  lines.push(cols.map((c) => esc(rec[c])).join(','));
}
writeFileSync(csvPath, `﻿${lines.join('\r\n')}\r\n`);

// Özet
const count = (fn) => rows.filter(fn).length;
const out = {
  toplam: rows.length,
  pilot: count((r) => r.pilot === 'P1'),
  risk: { yüksek: count((r) => r.risk === 'yüksek'), orta: count((r) => r.risk === 'orta'), düşük: count((r) => r.risk === 'düşük') },
  paketliUrunlu: count((r) => r.paketli_urunler !== '-'),
  alerjenBeyaniOlmayan: count((r) => r.alerjenler === '-'),
  korunanKullaniciHucresi: preserved,
};
const keys = ['milk', 'egg', 'gluten', 'nuts', 'fish', 'shellfish', 'soy', 'peanut'];
out.alerjenSiz = Object.fromEntries(keys.map((k) => [k, count((r) => !r.alerjenler.split('+').includes(k))]));
console.log(JSON.stringify(out, null, 2));
