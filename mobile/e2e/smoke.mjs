// Uçtan uca duman testi: ilk açılış → plan → market → dolap → pişirme. CI'ye bağlı değildir.
// Çalıştır (mobile/ içinde): npm run export:web && node e2e/smoke.mjs
// `playwright` ortamdan çözülür (proje bağımlılığı değildir).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const dist = fileURLToPath(new URL('../dist', import.meta.url));
assert.ok(existsSync(join(dist, 'index.html')), 'dist/ yok: önce `npm run export:web`');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const isFile = (path) => existsSync(path) && statSync(path).isFile();
const server = createServer((request, response) => {
  const path = join(dist, decodeURIComponent(request.url.split('?')[0]));
  const file = [path, `${path}.html`, join(path, 'index.html')].find((candidate) => candidate.startsWith(dist) && isFile(candidate));
  response.writeHead(file ? 200 : 404, { 'content-type': TYPES[extname(file ?? '')] ?? 'application/octet-stream' });
  response.end(file ? readFileSync(file) : '');
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' });
const page = await context.newPage();
page.setDefaultTimeout(10_000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('sofra.state.v2')));
const tap = (text, exact = false) => page.getByText(text, { exact }).filter({ visible: true }).first().click();
const sees = (text) => page.getByText(text).filter({ visible: true }).first().waitFor();
const waitState = async (test, what) => {
  for (let i = 0; i < 50; i++) {
    const now = await state();
    if (now && test(now)) return now;
    await page.waitForTimeout(100);
  }
  assert.fail(`Kayıt beklenen hale gelmedi: ${what}`);
};

let failed = false;
try {
  // İlk açılış soruları
  await page.goto(base);
  await tap('Başlayalım'); // açılış ekranı beklenmeden ilk soru gelir
  assert.equal(await page.getByText('Soframız hazırlanıyor').count(), 0);
  await page.getByLabel('Kişi sayısı: artır').click();
  await tap('Devam', true);
  await tap('45 dakika');
  await tap('Devam', true);
  await tap('Yumurta', true);
  await tap('Bu akşamın menüsünü göster');
  await waitState((s) => s.onboarded && s.prefs.people === 5 && s.pantry.some((item) => item.name === 'yumurta'), 'hoş geldin');

  // Ana sayfa: tek ana düğme ilk ekranda, market ve dolap blokları, seçenekler pencerede
  const main = page.getByRole('button', { name: /Bu akşam bunu yapalım|Pişirmeye başla/ });
  const box = await main.boundingBox();
  assert.ok(box && box.y + box.height <= 844 - 72, 'ana düğme ilk ekranda değil');
  await sees('Dolabım');
  await sees('Market');
  await tap('Değiştir', true);
  await sees('Kendim seçeyim');
  await page.getByLabel('Kişi sayısı: artır').filter({ visible: true }).waitFor();
  await page.getByLabel('Kapat', { exact: true }).click();

  // Haftayı kur
  await page.goto(`${base}/hafta`);
  await tap(/Haftamı kur|Boş günleri doldur/);
  const planned = await waitState((s) => Object.keys(s.plan).length > 0, 'hafta planı');
  for (const menu of Object.values(planned.plan)) assert.ok(menu.dishes.length >= 1);
  await page.goto(base);
  await sees(/ürün alınacak/);
  await sees('Alışverişe başla');

  // Market → işaretle → dolap
  await page.goto(`${base}/market`);
  await sees(/ürün kaldı/);
  const first = page.getByRole('checkbox').first();
  const name = (await first.getAttribute('aria-label')).split(',')[0].toLocaleLowerCase('tr-TR');
  await first.click();
  await waitState((s) => s.checked.includes(name), 'işaretleme');
  await tap(/Alışverişi bitir/);
  await tap(/ürünü dolaba koy/);
  await waitState((s) => s.checked.length === 0 && s.pantry.some((item) => item.name === name) && s.trips.length === 1, 'dolaba koyma');
  await tap('Geri al');
  await waitState((s) => s.checked.includes(name) && s.trips.length === 0, 'geri alma');

  // Alışveriş modu: işaretle, bitir
  await tap('Alışverişe başla');
  await sees('Alışverişte'); // ekran çizilmeden alttaki sekmenin kutuları seçilmesin
  const next = page.getByRole('checkbox', { checked: false }).filter({ visible: true }).first();
  const other = (await next.getAttribute('aria-label')).split(',')[0].toLocaleLowerCase('tr-TR');
  await next.click();
  await waitState((s) => s.checked.includes(other), 'mağazada işaretleme');
  await tap(/Alışverişi bitir/);
  await tap(/ürünü dolaba koy/);
  await waitState((s) => s.checked.length === 0 && s.trips[0]?.items.length === 2, 'mağazada bitirme');
  await tap('Listeye dön');

  // Fiyat girme (virgüllü)
  await page.getByLabel(/miktar ve fiyatı düzenle/).filter({ visible: true }).first().click();
  await tap('BİM', true);
  await page.getByLabel('Ödediğin (TL)').fill('42,5');
  await tap('Kaydet', true);
  await sees('Senin fiyatlarına göre tahmini 42,50 TL');
  await page.getByLabel(/miktar ve fiyatı düzenle/).filter({ visible: true }).first().click();
  await tap('Migros', true);
  await page.getByLabel('Ödediğin (TL)').fill('50');
  await tap('Kaydet', true);
  await sees('BİM’de daha ucuz: 42,50 TL (senin fiyatın, bugün, paket boyu yazılmadı)');
  await sees('1 üründe paket boyu yazılmadı; aynı paket sayıldı');
  await waitState((s) => Object.values(s.prices).some((records) => records.length === 2), 'market başına fiyat');

  // Dolap notu; yeniden yükleyince kalır
  await page.goto(`${base}/dolap`);
  await page.getByPlaceholder('Ne aldın, ne bitti?').fill('süt bitti');
  await tap('Doğru, dolaba işle');
  await page.reload();
  await sees('Süt');
  await waitState((s) => s.pantry.some((item) => item.name === 'süt' && item.state === 'finished'), 'dolap notu');

  // Tarif → ölçek → pişirme → deftere yazma
  await page.goto(`${base}/recipe/recipe_karniyarik`);
  await page.getByText('1 kg', { exact: true }).waitFor(); // tarifteki 800 g patlıcan 4 kişilik; ev 5 kişi → 1 kg
  await tap('Pişirmeye başla');
  await tap(/zamanlayıcı kur/);
  await sees(/Adım 1 · /);
  for (let i = 0; i < 20 && (await page.getByText('Sonraki adım').count()); i++) await tap('Sonraki adım');
  await tap('Pişti, bitir');
  await tap('İyi', true);
  await tap('Kaydet', true);
  await waitState((s) => s.cookLog[0]?.recipeId === 'recipe_karniyarik', 'mutfak defteri');

  // Profil: ad kaydedilir; web'de bildirim ve (anahtarsız derlemede) Google girişi açılmaz
  await page.goto(`${base}/profil`);
  await page.getByLabel('Adın').fill('Ayşe');
  await waitState((s) => s.profile.name === 'Ayşe', 'profil adı');
  assert.equal(await page.getByText('Google ile giriş yap').count(), 0);
  await tap('Bildirimler', true);
  await sees(/Hatırlatmalar telefon uygulamasında çalışır/);
  assert.equal(await page.getByText('Google ile giriş yap').count(), 0);

  // Alerji sonradan seçilirse planlanmış yemekte uyarı çıkar, yeni öneri yapılmaz
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('sofra.state.v2'));
    saved.prefs.allergies = ['milk'];
    localStorage.setItem('sofra.state.v2', JSON.stringify(saved));
  });
  await page.goto(base);
  await sees(/Alerji seçimin var/);
  await page.evaluate(() => localStorage.setItem('sofra.state.v2', JSON.stringify({ onboarded: true, plan: { '2000-01-01': null }, pantry: [null], saved: null })));
  // Bozuk kayıt uygulamayı kilitlemez
  await page.goto(`${base}/market`);
  await sees('Haftamı kur');

  assert.deepEqual(errors, [], 'konsol hatası');
  console.log('SMOKE_OK');
} catch (error) {
  failed = true;
  console.error(`SMOKE_FAIL ${page.url()}\n${error.stack ?? error}`);
  if (errors.length) console.error(errors.join('\n'));
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
