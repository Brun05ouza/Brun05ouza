// Gera README.md a partir de readme.source.md usando o renderizador do readme-aura.
// Por cima dele, este build acrescenta: componentes próprios, texto alternativo,
// versão para celular e estatísticas reais (o readme-aura cai em números fictícios
// quando não há token ou a API falha).
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMeta, renderBlock } from 'readme-aura/dist/renderer.js';
import * as components from './components.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = '.github/assets';
const FULL_WIDTH = 820; // largura de desenho de um bloco que ocupa a coluna inteira
const RUN = /```aura[^\n]*\n[\s\S]*?\n```(?:\s*```aura[^\n]*\n[\s\S]*?\n```)*/g;
const BLOCK = /```aura([^\n]*)\n([\s\S]*?)\n```/g;

const escapeHtml = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function parseBlockMeta(meta) {
  const { width, height, link } = parseMeta(meta.replace(/alt="[^"]*"/, ''));
  const name = meta.match(/\bname=([\w-]+)/)?.[1];
  const alt = meta.match(/\balt="([^"]+)"/)?.[1];
  const mobile = meta.match(/\bmobile=(\d+)x(\d+)/);
  if (!name) throw new Error(`Bloco aura sem name=: ${meta}`);
  if (!alt) throw new Error(`Bloco "${name}" sem alt="..."`);
  return { name, alt, width, height, link, mobile: mobile && { width: +mobile[1], height: +mobile[2] } };
}

/** Chama os componentes-função antes do Satori, para que os <style> deles sejam extraídos. */
export function expand(node) {
  if (Array.isArray(node)) return node.map(expand);
  if (!node || typeof node !== 'object') return node;
  if (typeof node.type === 'function') return expand(node.type(node.props));
  if (node.props?.children === undefined) return node;
  return { ...node, props: { ...node.props, children: expand(node.props.children) } };
}

/**
 * O readme-aura mantém clip-path/mask nos <svg> internos, mas eles são aplicados já
 * deslocados por x/y e escondem o desenho. Só o que está na origem fica certo.
 */
export const fixNestedSvgs = (svg) =>
  svg.replace(/<svg x="([^"]+)" y="([^"]+)"[^>]*>/g, (tag, x, y) =>
    +x === 0 && +y === 0 ? tag : tag.replace(/ (?:clip-path|mask)="[^"]*"/g, ''),
  );

async function loadFonts() {
  const require = createRequire(import.meta.url);
  const load = async (name, pkg, weight) => {
    const file = require.resolve(`@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`);
    return { name, data: await readFile(file), weight: 400, style: 'normal' };
  };
  return Promise.all([
    load('Instrument', 'instrument-sans', 400),
    load('Instrument Semi', 'instrument-sans', 600),
    load('Bricolage Bold', 'bricolage-grotesque', 700),
  ]);
}

async function build() {
  const json = async (path) => JSON.parse(await readFile(resolve(ROOT, path), 'utf-8'));
  const [source, profile, stats, icons, fonts] = await Promise.all([
    readFile(resolve(ROOT, 'readme.source.md'), 'utf-8'),
    json('profile.json'),
    json('aura/github-data.json'),
    json('aura/icons.json'),
    loadFonts(),
  ]);
  const context = { ...components, profile, stats, icons, expand };
  const written = new Set();
  await mkdir(resolve(ROOT, ASSETS), { recursive: true });

  async function render(name, content, size, mobile) {
    const block = { index: name, content: `expand(${content.trim()})`, meta: `width=${size.width} height=${size.height}` };
    const svg = fixNestedSvgs(await renderBlock(block, fonts, { ...context, mobile }, ROOT));
    const hash = createHash('sha256').update(svg).digest('hex').slice(0, 8);
    const file = `${name}${mobile ? '-mobile' : ''}-${hash}.svg`;
    await writeFile(resolve(ROOT, ASSETS, file), svg);
    written.add(file);
    return `${ASSETS}/${file}`;
  }

  async function toHtml(meta, content) {
    const { name, alt, link, mobile, ...size } = parseBlockMeta(meta);
    const src = await render(name, content, size, false);
    // Blocos com versão mobile são proporcionais à coluna (820 = 100%, 410 = 50%).
    const width = mobile ? `${Math.floor((size.width / FULL_WIDTH) * 10000) / 100}%` : size.width;
    // align=top tira os 5px que o GitHub deixa embaixo de imagens em linha.
    let html = `<img src="${src}" width="${width}" align="top" alt="${escapeHtml(alt)}">`;
    if (mobile) {
      const small = await render(name, content, mobile, true);
      html = `<picture><source media="(max-width: 600px)" srcset="${small}">${html}</picture>`;
    }
    return link ? `<a href="${escapeHtml(link)}">${html}</a>` : html;
  }

  // Blocos seguidos ficam no mesmo parágrafo e sem espaço entre eles: é isso que
  // coloca os cards lado a lado no desktop e empilhados no celular.
  let markdown = source;
  for (const [run] of source.matchAll(RUN)) {
    const parts = await Promise.all([...run.matchAll(BLOCK)].map(([, meta, content]) => toHtml(meta, content)));
    markdown = markdown.replace(run, () => `<p>${parts.join('')}</p>`);
  }
  await writeFile(resolve(ROOT, 'README.md'), markdown);

  // Remove SVGs de builds anteriores (só arquivos no formato nome-hash.svg).
  for (const file of await readdir(resolve(ROOT, ASSETS))) {
    if (/-[0-9a-f]{8}\.svg$/.test(file) && !written.has(file)) await unlink(resolve(ROOT, ASSETS, file));
  }
  console.log(`README.md gerado com ${written.size} SVGs em ${ASSETS}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
