// public/robots.txt ve (gerekirse) public/sitemap.xml üretir. `expo export` bunları dist/ içine taşır.
//
// VARSAYILAN (SOFRA_INDEXING kapalı): robots.txt tüm tarayıcıları engeller, sitemap yok.
//   Not: Disallow, tarayıcının sayfalardaki noindex etiketini görmesini de engeller. Bu bilinçli:
//   yayın öncesi amaç "hiç taranmasın". Sayfalardaki noindex ikinci katmandır (robots.txt'i yok sayan
//   tarayıcılar ve robots.txt'siz önizleme ortamları için).
//
// AÇIK (SOFRA_INDEXING=on + SOFRA_SITE_URL): robots.txt taramaya izin verir; sitemap yalnızca
// src/seo/verified-ids.json içindeki tarifleri listeler. Liste boşsa sitemap yazılmaz.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
mkdirSync(pub, { recursive: true });

const on = process.env.SOFRA_INDEXING === 'on';
const site = (process.env.SOFRA_SITE_URL ?? '').replace(/\/+$/, '');
const ids = JSON.parse(readFileSync(join(root, 'src', 'seo', 'verified-ids.json'), 'utf8'));
const sitemapPath = join(pub, 'sitemap.xml');

if (!on) {
  writeFileSync(join(pub, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  if (existsSync(sitemapPath)) rmSync(sitemapPath);
  console.log('SEO_BUILD indeksleme=KAPALI robots=Disallow sitemap=yok');
} else {
  if (!/^https:\/\//.test(site)) throw new Error('SOFRA_INDEXING=on için SOFRA_SITE_URL (https://…) zorunlu.');
  if (ids.length) {
    const urls = ids.map((id) => `  <url><loc>${site}/recipe/${id}</loc></url>`).join('\n');
    writeFileSync(sitemapPath, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
    writeFileSync(join(pub, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
  } else {
    if (existsSync(sitemapPath)) rmSync(sitemapPath);
    writeFileSync(join(pub, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  }
  console.log(`SEO_BUILD indeksleme=AÇIK site=${site} doğrulanmış tarif=${ids.length}`);
}
