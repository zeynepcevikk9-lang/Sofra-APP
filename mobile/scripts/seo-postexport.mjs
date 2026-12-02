// `expo export` sonrası, Expo Router'ın kendi ürettiği özel sayfaları SEO açısından güvenli hale getirir.
//  - _sitemap.html: tüm rotaları listeleyen bir hata ayıklama sayfasıdır; yayına gitmemeli → silinir.
//  - +not-found.html: generateMetadata uygulanmaz → noindex + başlık/açıklama enjekte edilir.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const sitemap = join(dist, '_sitemap.html');
if (existsSync(sitemap)) {
  rmSync(sitemap);
  console.log('SEO_POSTEXPORT _sitemap.html silindi (hata ayıklama sayfası)');
}

const nf = join(dist, '+not-found.html');
if (existsSync(nf)) {
  let html = readFileSync(nf, 'utf8');
  if (!/name=["']robots["']/i.test(html)) {
    const tags = '<title>Sayfa bulunamadı · Sofra</title><meta name="description" content="Bu sayfa yok."/><meta name="robots" content="noindex, nofollow, noarchive"/>';
    html = html.replace('</head>', `${tags}</head>`);
    writeFileSync(nf, html);
    console.log('SEO_POSTEXPORT +not-found.html: noindex + başlık eklendi');
  }
}
