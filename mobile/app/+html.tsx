import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

// Yalnızca web'de, statik render sırasında Node'da çalışır.
// SDK 58: sayfa başına generateMetadata() çıktısı `headNodes` ile buraya gelir; <head> içinde basılması zorunlu.
export default function Root({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="tr" {...htmlAttributes} suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#FAF8F4" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#171D19" media="(prefers-color-scheme: dark)" />
        {/* Sayfa başına title/description/robots/OG: headNodes (generateMetadata) */}
        {headNodes}
        <ScrollViewStyleReset />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

// Statik HTML açık temayla üretilir. Koyu tema seçiliyse sayfa, uygulama temayı uygulayana kadar gizli kalır
// (ThemeContext açar; betik yüklenemezse 4 saniyede kendiliğinden görünür).
const themeBoot = `try{var t=localStorage.getItem('sofra.theme.v1');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)){var d=document.documentElement.dataset;d.koyu='';d.bekle=''}}catch(e){}`;

const responsiveBackground = `
body { background-color: #FAF8F4; }
html[data-koyu], html[data-koyu] body { background-color: #171D19; }
html[data-bekle] body { visibility: hidden; animation: goster 0s 4s forwards; }
@keyframes goster { to { visibility: visible; } }
:focus-visible { outline: 3px solid #D48C75; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { * { animation-duration: 0s !important; transition-duration: 0s !important; } }`;
