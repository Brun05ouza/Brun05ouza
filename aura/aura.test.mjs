import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { fixNestedSvgs, parseBlockMeta } from './build.mjs';
import { wrap } from './components.mjs';
import { fetchStats } from './stats.mjs';

const root = new URL('../', import.meta.url);

const page = (nodes, { next = null, count = 3 } = {}) => ({
  ok: true,
  json: async () => ({
    data: {
      user: {
        repositories: { pageInfo: { hasNextPage: Boolean(next), endCursor: next }, nodes },
        contributionsCollection: {
          contributionCalendar: { totalContributions: 3, weeks: [{ contributionDays: [{ contributionCount: count }] }] },
        },
      },
    },
  }),
});
const repo = (name, size, extra = {}) => ({ languages: { edges: [{ size, node: { name } }] }, ...extra });

test('stats soma linguagens de todas as páginas e ignora forks e arquivados', async () => {
  const pages = [
    page([repo('CSS', 5), repo('Go', 99, { isFork: true })], { next: 'abc' }),
    page([repo('TypeScript', 10), repo('CSS', 1), repo('C', 99, { isArchived: true })]),
  ];
  const cursors = [];
  const stats = await fetchStats('alguem', 'token', async (_, { body }) => {
    cursors.push(JSON.parse(body).variables.cursor);
    return pages.shift();
  });
  assert.deepEqual(cursors, [null, 'abc']);
  assert.deepEqual(Object.entries(stats.languages_bytes), [['TypeScript', 10], ['CSS', 6]]);
});

test('stats falha em vez de inventar dados', async () => {
  await assert.rejects(fetchStats('a', 't', async () => ({ ok: false, status: 502 })), /502/);
  await assert.rejects(fetchStats('a', 't', async () => page([], { count: 1 })), /incompleto/);
  await assert.rejects(fetchStats('a', 't', async () => ({ ok: true, json: async () => ({ errors: [{}] }) })));
});

test('bloco sem alt é recusado', () => {
  assert.throws(() => parseBlockMeta('name=x width=10 height=10'), /alt/);
  assert.deepEqual(parseBlockMeta('name=x width=10 height=20 mobile=5x6 alt="link width=99"'), {
    name: 'x', alt: 'link width=99', width: 10, height: 20, link: undefined, mobile: { width: 5, height: 6 },
  });
});

test('recorte só é removido de svg interno fora da origem', () => {
  const inside = '<svg x="5" y="0" width="1" clip-path="url(#a)" mask="url(#b)">';
  const origin = '<svg x="0" y="0" width="1" clip-path="url(#a)">';
  assert.equal(fixNestedSvgs(inside), '<svg x="5" y="0" width="1">');
  assert.equal(fixNestedSvgs(origin), origin);
});

test('wrap respeita o limite e não perde palavras', () => {
  const lines = wrap('um dois três quatro', 8);
  assert.ok(lines.every((line) => line.length <= 8));
  assert.equal(lines.join(' ').replaceAll('\u00a0', ' '), 'um dois três quatro');
});

test('README gerado: imagens existem, têm alt e links batem com o profile.json', async () => {
  const [readme, profile, assets] = await Promise.all([
    readFile(new URL('README.md', root), 'utf-8'),
    readFile(new URL('profile.json', root), 'utf-8').then(JSON.parse),
    readdir(new URL('.github/assets/', root)),
  ]);
  assert.ok(!readme.includes('```aura'));
  const used = [...readme.matchAll(/(?:src|srcset)="\.github\/assets\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...used].sort(), [...assets].sort());
  for (const [tag] of readme.matchAll(/<img [^>]*>/g)) assert.match(tag, /alt="[^"]+"/);
  for (const { url } of profile.projects) assert.ok(readme.includes(`<a href="${url}">`), url);
  for (const file of assets) {
    const svg = await readFile(new URL(`.github/assets/${file}`, root), 'utf-8');
    const markup = svg.replace(/data:image\/[^"]+/g, ''); // base64 pode conter 'NaN' por acaso
    assert.doesNotMatch(markup, /<script|<foreignObject|href="http|undefined|NaN/, file);
    assert.ok(svg.length < 250_000, `${file} grande demais`);
  }
});
