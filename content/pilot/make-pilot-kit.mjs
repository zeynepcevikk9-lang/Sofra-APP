// Pilot 1 paketini üretir: content/pilot/PILOT-1.md
// Çalıştır: node content/pilot/make-pilot-kit.mjs
// İçerik: toplu alışveriş listesi, iki pişirme seansı, tarif başına kayıt kartı, etiket kontrol listesi.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const content = join(here, '..');

// Pilot tarif listesi tek yerde: content/pilot/pilot-1.json
const PILOT_1 = JSON.parse(readFileSync(join(here, 'pilot-1.json'), 'utf8')).sessions;

const all = new Map();
for (const f of readdirSync(content).filter((n) => /^recipes-draft-batch\d+\.json$/.test(n))) {
  for (const r of JSON.parse(readFileSync(join(content, f), 'utf8')).recipes) all.set(r.id, r);
}
const norm = (s) => String(s).toLocaleLowerCase('tr-TR');
const STAPLES = new Set(['su', 'sıcak su', 'tuz', 'sıvı yağ', 'zeytinyağı', 'şeker', 'karabiber', 'kimyon', 'kekik', 'nane', 'pul biber']);
const PACKAGED = /tarhana|salça|konserve|ton balığı|soya sosu|kaşar|yufka|lavaş|tortilla|köri|krema|kabartma tozu|nişasta|pirinç unu|kakao|vanilya|salep|nar ekşisi|galeta|erişte|şehriye|makarna|spagetti|penne|lazanya|bulgur|^un$|irmik|yoğurt|süt|tereyağı|pirinç|nohut|mercimek|fasulye|şeker/;

function parseQty(q) {
  const m = q.match(/^(\d+\/\d+|\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return { n: null, unit: q };
  const raw = m[1];
  const n = raw.includes('/') ? Number(raw.split('/')[0]) / Number(raw.split('/')[1]) : Number(raw.replace(',', '.'));
  return { n, unit: m[2] };
}
const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100).replace('.', ','));

const ids = Object.values(PILOT_1).flat();
const missing = ids.filter((id) => !all.has(id));
if (missing.length) throw new Error(`Pilot tarifi bulunamadı: ${missing.join(', ')}`);

// Alışveriş toplamı
const shop = new Map(); // ad → { items: Map(birim → toplam), recipes:Set, text:Set }
for (const id of ids) {
  const r = all.get(id);
  for (const [qty, name] of r.ingredients) {
    const key = norm(name);
    const entry = shop.get(key) ?? { units: new Map(), recipes: new Set(), loose: new Set() };
    const { n, unit } = parseQty(qty);
    if (n == null) entry.loose.add(qty);
    else entry.units.set(unit, (entry.units.get(unit) ?? 0) + n);
    entry.recipes.add(r.title);
    shop.set(key, entry);
  }
}
const line = ([name, e]) => {
  const amounts = [...e.units.entries()].map(([u, n]) => `${fmt(n)} ${u}`.trim()).concat([...e.loose]);
  return `- [ ] **${name}** — ${amounts.join(' + ') || '—'} _(${[...e.recipes].join(', ')})_`;
};
const entries = [...shop.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr'));
const buy = entries.filter(([n]) => !STAPLES.has(n));
const stock = entries.filter(([n]) => STAPLES.has(n));

const md = [];
md.push('# Pilot 1 — 10 tarif', '');
md.push('Amaç: üretim hattını gerçek ellerle denemek ve **tarif başına gerçek süreyi/emeği ölçmek**. Bu pilotun sonucu, kalan 190 tarifin takvimini belirler. Tarifler hâlâ taslak; bu pilot onları düzeltecek.', '');
md.push('Bu dosya `node content/pilot/make-pilot-kit.mjs` ile üretilir; elle düzenleme, tarif JSON\'ları değişince yeniden üret.', '');
md.push('## Başlamadan önce', '');
md.push('Gerekenler: **gıda termometresi** (tavuk ve somon için şart), mutfak tartısı, ölçü bardağı ve kaşıkları, telefon (fotoğraf + etiket fotoğrafı), saat.', '');
md.push('Kural: her tarifi **yazıldığı gibi** pişir, ne değiştirdiysen not et. Taslağa sadakat, ölçü hatalarını yakalamamızı sağlar.', '');
md.push('Güvenlik (USDA referanslı, resmi Türk mevzuatı değildir): tavuk ve kıymada iç sıcaklık **74 °C**, balıkta **63 °C**. Termometre kullan; rengine bakarak karar verme.', '');
md.push('Fasulye için **bir gece önceden** ıslatma gerekir (Seans B).', '');
md.push('## Toplu alışveriş listesi (10 tarif)', '');
md.push('Miktarlar tariflerdeki ölçülerin toplamıdır; aynı birimde olanlar toplandı. Alışverişte ürün **etiketini** (içindekiler) fotoğraflamayı unutma; aşağıdaki etiket kontrol listesine bakın.', '');
md.push(...buy.map(line), '');
md.push('### Evde var mı kontrol et (kiler)', '');
md.push(...stock.map(line), '');

let session = 0;
for (const [title, list] of Object.entries(PILOT_1)) {
  session += 1;
  md.push(`## ${title}`, '');
  md.push('Sıra: önce uzun pişenleri ocağa/fırına al, sonra kısa olanları yap. Her tarifin altındaki kartı **pişirirken** doldur.', '');
  for (const id of list) {
    const r = all.get(id);
    md.push(`### ${r.title} \`${r.id}\``, '');
    md.push(`Taslak süre: ${r.mins} dk · ${r.servings} porsiyon · Alerjen beyanı: ${r.safety.allergens.join(', ') || 'yok'}`, '');
    md.push('**Malzemeler**', '');
    md.push(...r.ingredients.map(([q, n]) => `- ${q} ${n}`), '');
    md.push('**Adımlar**', '');
    md.push(...r.instructions.map((s, i) => `${i + 1}. ${s}`), '');
    md.push(`_Taslak notu:_ ${r.tip}`, '');
    const raw = r.ingredients.some(([, n]) => /tavuk|kıyma|balık|somon|karides/.test(norm(n)));
    md.push('**Kayıt kartı (pişirirken doldur)**', '');
    md.push('- Gerçek süre (dk): ____  · Kaç porsiyon çıktı: ____');
    md.push('- Ölçü/adım düzeltmeleri: ______________________________');
    if (raw) md.push('- İç sıcaklık (°C): ____ (tavuk/kıyma ≥ 74, balık ≥ 63)');
    md.push('- Tadı/dokusu (1-5): ____ · Tekrar yapılır mı: evet / hayır');
    md.push('- Bitmiş yemek fotoğrafı çekildi: [ ]', '');
  }
}

md.push('## Etiket kontrol listesi (paketli ürünler)', '');
md.push('Her ürün için etiketin **içindekiler** ve **"içerebilir"** bölümlerini fotoğrafla; marka ve ürün adını yaz. Taze, tek bileşenli ürünler (sebze, taze et/balık) etiket gerektirmez.', '');
md.push('| Ürün | Kullanıldığı tarifler | Marka / ürün adı | İçerir (etiket) | "Eser miktarda" uyarısı | Fotoğraf |', '|---|---|---|---|---|---|');
const pk = new Map();
for (const id of ids) {
  const r = all.get(id);
  for (const [, n] of r.ingredients) {
    const k = norm(n);
    if (STAPLES.has(k) || !PACKAGED.test(k)) continue;
    pk.set(k, [...(pk.get(k) ?? []), r.title]);
  }
}
for (const [k, rs] of [...pk.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr'))) {
  md.push(`| ${k} | ${[...new Set(rs)].join(', ')} |  |  |  | [ ] |`);
}
md.push('', '## Pilot bitince bana ne vereceksiniz', '');
md.push('1. `content/dogrulama-takip.csv` içinde pilot satırları: `pisiren`, `tarih`, `sure_gercek_dk`, `ic_sicaklik_c`, `olcu_duzeltme`, `notlar` ve `durum`.');
md.push('2. Bitmiş yemek fotoğrafları (tarif kimliğiyle adlandırılmış, ör. `recipe_menemen.jpg`).');
md.push('3. Etiket fotoğrafları ve yukarıdaki tablo.');
md.push('4. Takıldığınız yerler: neyin beklenenden uzun sürdüğü, hangi ölçülerin yanlış çıktığı, hangi adım belirsizdi.', '');
md.push('Ben de bunlarla tarif JSON\'larını güncellerim, ölçülen süreden Dalga 1\'in takvimini çıkarırım ve pilottan çıkan hatalara göre kalan taslakları gözden geçiririm.', '');
md.push('## Pilotun başarı ölçütleri', '');
md.push('- 10 tarifin hepsi pişirildi ve her birinin gerçek süresi kayıtlı.');
md.push('- Tavuk sote ve somon için iç sıcaklık ölçüldü.');
md.push('- Paketli ürünlerin etiketleri fotoğraflandı ve tablo dolduruldu.');
md.push('- Her tarif için "ölçüler doğru muydu" cevabı var; yanlış çıkan tarifler listelendi.');
md.push('- Tarif başına ortalama emek (pişirme + fotoğraf + etiket kaydı) hesaplanabiliyor.', '');

writeFileSync(join(here, 'PILOT-1.md'), `${md.join('\n')}\n`);
console.log(`PILOT_KIT_OK tarif=${ids.length} alisveris=${buy.length} kiler=${stock.length} etiket=${pk.size}`);
