import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

// Yalnızca web'de, statik render sırasında Node'da çalışır.
// SDK 58: sayfa başına generateMetadata() çıktısı `headNodes` ile buraya gelir; <head> içinde basılması zorunlu.
export default function Root({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="tr" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#F6F1E6" />
        {/* Sayfa başına title/description/robots/OG: headNodes (generateMetadata) */}
        {headNodes}
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

const responsiveBackground = `
body {
  background-color: #F6F1E6;
}
@media (prefers-color-scheme: dark) {
  body {
    background-color: #131C18;
  }
}`;
