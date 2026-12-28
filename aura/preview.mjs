// Mostra o README.md local numa página com a largura e as cores do GitHub.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { micromark } from 'micromark';

const ROOT = new URL('../', import.meta.url);
const PORT = 4173;

const page = (body) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>Prévia do README</title>
<style>
  :root { color-scheme: light dark }
  body { margin: 0; background: light-dark(#fff, #0d1117); color: light-dark(#1f2328, #e6edf3);
    font: 14px/1.5 -apple-system, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif }
  main { max-width: 846px; margin: 0 auto; padding: 24px }
  p { margin: 0 0 16px } img { max-width: 100% } a { color: light-dark(#0969da, #4493f8) }
</style><main>${body}</main></html>`;

createServer(async ({ url }, response) => {
  const asset = url.match(/^\/(\.github\/assets\/[\w-]+\.svg)$/)?.[1];
  try {
    if (asset) {
      response.setHeader('Content-Type', 'image/svg+xml');
      response.end(await readFile(new URL(asset, ROOT)));
    } else if (url === '/') {
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(page(micromark(await readFile(new URL('README.md', ROOT), 'utf-8'), { allowDangerousHtml: true })));
    } else {
      response.writeHead(404).end();
    }
  } catch {
    response.writeHead(404).end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Prévia em http://localhost:${PORT}`));
