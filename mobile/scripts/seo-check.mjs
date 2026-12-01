// `expo export --platform web` sonrası dist/ içindeki HTML sayfalarını SEO kurallarına göre denetler.
// Çalıştır: node scripts/seo-check.mjs   (export'tan sonra)
// Başarısızlıkta çıkış kodu 1; yanlışlıkla indekslenebilir bir yayın çıkmasını engellemek için tasarlandı.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const on = process.env.SOFRA_INDEXING === 'on';
const verified = new Set(JSON.parse(readFileSync(join(root, 'src', 'seo', 'verified-ids.json'), 'utf8')));

if (!existsSync(dist)) { console.error('dist/ yok: önce `npx expo export --platform web` çalıştır.'); process.exit(1); }

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === '_expo' || name === 'assets') return [];
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}
const pages = walk(dist);
const problems = [];
const meta = (html, name) => {
  const tag = html.match(new RegExp(`<meta[^>]*name=["']${name}["'][^>]*>`, 'i'))?.[0];
  return tag?.match(/content=["']([^"']*)["']/i)?.[1] ?? null;
};

let noindex = 0, index = 0;
for (const file of pages) {
  const rel = relative(dist, file).replace(/\\/g, '/');
  const html = readFileSync(file, 'utf8');
  if (!/<title>[^<]+<\/title>/i.test(html)) problems.push(`${rel}: <title> yok`);
  if (!meta(html, 'description')) problems.push(`${rel}: meta description yok`);
  const robots = meta(html, 'robots');
  if (robots == null) { problems.push(`${rel}: meta robots yok`); continue; }
  const isNoindex = /noindex/i.test(robots);
  if (isNoindex) noindex++;
  else index++;
  const m = rel.match(/^recipe\/(.+)\.html$/);
  if (!on && !isNoindex) problems.push(`${rel}: indeksleme kapalıyken noindex olmalı (robots="${robots}")`);
  if (on && !isNoindex && !(m && verified.has(m[1]))) problems.push(`${rel}: beyaz listede olmayan sayfa indekslenebilir görünüyor`);
  if (on && !isNoindex && !/<link[^>]*rel=["']canonical["']/i.test(html)) problems.push(`${rel}: indekslenebilir sayfada canonical yok`);
  if (!on && /application\/ld\+json/i.test(html)) problems.push(`${rel}: indeksleme kapalıyken yapılandırılmış veri olmamalı`);
}

const robotsTxt = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
if (!robotsTxt) problems.push('dist/robots.txt yok');
if (!on && !/Disallow:\s*\/\s*$/m.test(robotsTxt)) problems.push('indeksleme kapalıyken robots.txt tümünü engellemeli');
if (!on && existsSync(join(dist, 'sitemap.xml'))) problems.push('indeksleme kapalıyken sitemap.xml olmamalı');
if (pages.length < 5) problems.push(`beklenenden az sayfa: ${pages.length}`);

if (problems.length) {
  console.error(`SEO_CHECK_FAIL (${problems.length})\n- ${problems.slice(0, 25).join('\n- ')}`);
  process.exit(1);
}
console.log(`SEO_CHECK_OK indeksleme=${on ? 'AÇIK' : 'KAPALI'} sayfa=${pages.length} noindex=${noindex} indexlenebilir=${index}`);
