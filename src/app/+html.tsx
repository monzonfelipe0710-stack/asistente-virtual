import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// Campos de texto en web: sin el contorno de foco del navegador, porque cada campo de la app
// (Input, SearchInput y el del chat) marca el foco con su propio borde y anillo. El del chat,
// además, sin barra de desplazamiento: el texto se sigue recorriendo con las flechas.
const estiloDeLosCampos = `
input, textarea { outline: none; }
@media (forced-colors: active) {
  input:focus-visible, textarea:focus-visible { outline: 2px solid; outline-offset: 2px; }
}
#campo-del-chat { scrollbar-width: none; }
@supports not (scrollbar-color: auto) {
  #campo-del-chat::-webkit-scrollbar { display: none; }
}
`;

const estiloDeCarga = `
.carga-inicial {
  display: flex;
  position: fixed;
  inset: 0;
  z-index: 9999;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: #F9FAFD;
  color: #0F1626;
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
}
.app-lista .carga-inicial { display: none; }
.carga-inicial-nombre { font-size: 28px; font-weight: 700; letter-spacing: -0.3px; }
.carga-inicial-rueda {
  width: 32px;
  height: 32px;
  border: 3px solid #CFD7E8;
  border-top-color: #1E40AF;
  border-radius: 50%;
}
@media (prefers-reduced-motion: no-preference) {
  .carga-inicial-rueda { animation: carga-inicial-giro 0.9s linear infinite; }
}
@keyframes carga-inicial-giro { to { transform: rotate(360deg); } }
`;

export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="es" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="color-scheme" content="light" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: estiloDeLosCampos }} />
        <style dangerouslySetInnerHTML={{ __html: estiloDeCarga }} />
        <noscript>
          <style>{".carga-inicial { display: none; }"}</style>
        </noscript>
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        <div className="carga-inicial" role="status" aria-label="Cargando">
          <div className="carga-inicial-nombre">ChatAP</div>
          <div className="carga-inicial-rueda" />
        </div>
        {bodyNodes}
      </body>
    </html>
  );
}
