// Componentes usados nos blocos ```aura do readme.source.md.
// Layout em flexbox (Satori); os gatos e cenários vêm de cats.mjs.
import { createElement as h } from 'readme-aura/dist/renderer.js';
import { Grid } from './pixel.mjs';
import { loadCat } from './cats.mjs';

const color = {
  slate: '#364253',
  slateDark: '#2a3341',
  slateLine: '#46546a',
  olive: '#45423b',
  night: '#1e2027',
  nightLine: '#32353f',
  cream: '#fff4d6',
  soft: '#d5d0c4',
  muted: '#a9a79f',
  amber: '#ffd070',
  orange: '#f3935a',
  rust: '#b9603f',
  steel: '#7f9fae',
};
const display = 'Bricolage Bold';
const text = 'Instrument';
const textBold = 'Instrument Semi';
const RADIUS = 10;
export const GAP = 12;

// ── Base ───────────────────────────────────────────────────────

const box = (style, ...children) => h('div', { style: { display: 'flex', ...style } }, ...children);
const column = (style, ...children) => box({ flexDirection: 'column', ...style }, ...children);

// O Satori arredonda a posição de cada palavra e o espaçamento sai irregular.
// Com espaços rígidos a linha vira uma peça só; por isso a quebra é feita aqui.
export function wrap(content, maxChars = Infinity) {
  const lines = [''];
  for (const word of content.split(' ')) {
    const line = lines.at(-1);
    if (line && line.length + 1 + word.length > maxChars) lines.push(word);
    else lines[lines.length - 1] = line ? `${line}\u00a0${word}` : word;
  }
  return lines;
}

const label = (size, fill, content, style = {}, maxChars) =>
  column(
    { fontFamily: text, fontSize: size, color: fill, lineHeight: 1.45, ...style },
    ...wrap(content, maxChars).map((line) => box({}, line)),
  );

/** Desenha camadas de pixels. Uma camada com id vira <g id> para o CSS animar. */
function Pixels({ width, height, layers }) {
  return h(
    'svg',
    { width, height, style: { position: 'absolute', left: 0, top: 0 } },
    ...layers.map(({ id, className, grid, cell, x = 0, y = 0 }) =>
      h(
        'g',
        { transform: `translate(${x} ${y}) scale(${cell})`, shapeRendering: 'crispEdges' },
        h('g', { ...(id && { id }), ...(className && { class: className }) }, ...grid.paths().map((p) => h('path', { fill: p.fill, d: p.d }))),
      ),
    ),
  );
}

/** Posiciona um gato em px, apoiado na linha `bottom` (a última fileira fica escondida). */
function placeCat(name, { x, bottom, cell }) {
  const { height, layers } = loadCat(name);
  return layers.map((layer) => ({ ...layer, cell, x, y: Math.round(bottom - (height - 1) * cell) }));
}

/** Painel arredondado com um respiro transparente embaixo, que separa os blocos no README. */
const panel = (style, ...children) =>
  box(
    { width: '100%', height: '100%', paddingBottom: GAP },
    box(
      { position: 'relative', width: '100%', height: '100%', borderRadius: RADIUS, overflow: 'hidden', ...style },
      ...children,
    ),
  );

const motion = (css) => h('style', null, `@media (prefers-reduced-motion: no-preference) {${css}}`);
// Sem animação, as pálpebras ficam abertas.
const lidsHidden = h('style', null, '#lids { opacity: 0 }');
const BLINK = '@keyframes blink { 0%, 95.9% { opacity: 0 } 96%, 98.9% { opacity: 1 } 99%, 100% { opacity: 0 } }';

const number = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ── Topo ───────────────────────────────────────────────────────

function deskScene(gw, gh, monitorX) {
  const deskY = gh - 21;
  const room = new Grid(gw, gh);
  // luz do monitor na parede
  room.ellipse(monitorX + 14, deskY - 14, 46, 34, '#3f4e61');
  room.ellipse(monitorX + 14, deskY - 14, 34, 25, '#49596e');
  // mesa
  room.rect(monitorX - 8, deskY, gw, 2, '#d19a84').rect(monitorX - 8, deskY + 2, gw, 3, '#8a6560');
  room.rect(monitorX - 6, deskY + 5, gw, 16, '#26262b');
  room.rect(monitorX - 6, deskY + 11, gw, 1, '#5d5e66').rect(monitorX - 6, deskY + 12, gw, 9, '#cabfa5');
  // monitor
  room.rect(monitorX, deskY - 27, 40, 24, '#101014').rect(monitorX + 10, deskY - 3, 12, 3, '#101014');
  room.rect(monitorX + 1, deskY - 26, 40, 22, '#22303d').rect(monitorX + 1, deskY - 26, 40, 2, '#3d4a57');
  room.rect(monitorX + 3, deskY - 25, 1, 1, '#f3935a').rect(monitorX + 5, deskY - 25, 1, 1, '#ffd070');

  // linhas de código, uma camada para cada, para aparecerem em sequência
  const rows = [
    [[0, 7, '#f3935a'], [8, 6, '#fff2c4']],
    [[2, 5, '#7f9fae'], [8, 9, '#ffd070']],
    [[2, 9, '#fff2c4'], [12, 4, '#7f9fae']],
    [[4, 6, '#ffd070'], [11, 5, '#f3935a']],
    [[2, 4, '#7f9fae']],
    [[0, 3, '#f3935a']],
  ];
  const code = rows.map((row, i) => {
    const grid = new Grid(gw, gh);
    for (const [x, w, c] of row) grid.rect(monitorX + 6 + x, deskY - 22 + i * 3, w, 1, c);
    return { id: `code${i}`, className: 'code', grid };
  });
  return [{ grid: room }, ...code];
}

export function Hero({ profile, mobile }) {
  const cell = mobile ? 4 : 5;
  const [width, height] = mobile ? [400, 448] : [820, 340];
  const [gw, gh] = [width / cell, height / cell];
  const scene = deskScene(gw, gh, mobile ? 65 : 143).map((layer) => ({ ...layer, cell }));
  const cat = placeCat('sleepy', { x: mobile ? 34 : 472, bottom: height, cell: mobile ? 1.7 : 2 });
  const [role, ...focus] = profile.headline.split(' • ');

  // Sem respiro nem cantos embaixo: a barra de links encaixa logo a seguir.
  return box(
    {
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      background: color.slate,
      borderTopLeftRadius: RADIUS,
      borderTopRightRadius: RADIUS,
    },
    lidsHidden,
    motion(`
      ${BLINK}
      @keyframes type { 0%, 3% { opacity: 0 } 3.1%, 100% { opacity: 1 } }
      #lids { animation: blink 7s step-end infinite }
      .code { animation: type 24s step-end infinite backwards }
      ${[0, 1, 2, 3, 4, 5].map((i) => `#code${i} { animation-delay: ${i * 0.7}s }`).join('\n')}
    `),
    Pixels({ width, height, layers: [...scene, ...cat] }),
    column(
      { position: 'absolute', left: mobile ? 28 : 44, top: mobile ? 28 : 78 },
      box(
        { fontFamily: display, fontSize: mobile ? 52 : 64, color: color.cream, letterSpacing: -2, lineHeight: 1 },
        profile.name,
      ),
      label(mobile ? 22 : 24, color.amber, role, { fontFamily: textBold, marginTop: mobile ? 12 : 20 }),
      label(mobile ? 18 : 19, color.cream, focus.join(', ')),
      mobile ? null : label(16, color.soft, profile.location, { marginTop: 20 }),
    ),
  );
}

// ── Barra de links, encaixada na base do topo ──────────────────

const linkIcons = {
  // janela de navegador
  site: ['11111111111', '10101000001', '11111111111', '10000000001', '10000000001', '10000000001', '10000000001', '10000000001', '11111111111'],
  linkedin: ['11000000000', '11000000000', '00000000000', '11011011100', '11011111110', '11011100110', '11011000110', '11011000110', '11011000110'],
  // envelope
  email: ['11111111111', '11000000011', '10100000101', '10010001001', '10001010001', '10000100001', '10000000001', '10000000001', '11111111111'],
};

export function HeroLink({ icon, side, children, mobile }) {
  const grid = new Grid(11, 9);
  linkIcons[icon].forEach((row, y) => [...row].forEach((on, x) => on === '1' && grid.set(x, y, color.amber)));
  return box(
    { width: '100%', height: '100%', paddingBottom: GAP },
    box(
      {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        background: color.slateDark,
        borderLeft: side === 'left' ? 'none' : `1px solid ${color.slateLine}`,
        borderBottomLeftRadius: side === 'left' ? RADIUS : 0,
        borderBottomRightRadius: side === 'right' ? RADIUS : 0,
      },
      h(
        'svg',
        { width: 22, height: 18 },
        h(
          'g',
          { transform: 'scale(2)', shapeRendering: 'crispEdges' },
          ...grid.paths().map((p) => h('path', { fill: p.fill, d: p.d })),
        ),
      ),
      box(
        { fontFamily: textBold, fontSize: mobile ? 15 : 17, color: color.cream, marginLeft: mobile ? 8 : 12 },
        children,
      ),
    ),
  );
}

// ── Apresentação ───────────────────────────────────────────────

export function About({ profile, mobile }) {
  const [lead, ...rest] = profile.about.split(/(?<=\.) /);
  return panel(
    {
      background: color.night,
      border: `1px solid ${color.nightLine}`,
      flexDirection: 'column',
      justifyContent: 'center',
      padding: mobile ? '0 28px' : '0 44px',
    },
    column(
      { fontFamily: display, fontSize: mobile ? 25 : 33, lineHeight: 1.22, letterSpacing: -0.5, color: color.cream },
      ...wrap(lead, mobile ? 27 : 44).map((line) => box({}, line)),
    ),
    label(mobile ? 16 : 19, color.soft, rest.join(' '), { marginTop: 16 }, mobile ? 43 : 76),
  );
}

// ── Projetos ───────────────────────────────────────────────────

export function ProjectsHeader({ mobile }) {
  const [width, height] = mobile ? [400, 208] : [820, 180];
  const cat = placeCat('peeking', { x: mobile ? 90 : 508, bottom: height - GAP, cell: mobile ? 1.7 : 2 });
  return panel(
    { background: color.slate },
    lidsHidden,
    motion(`
      ${BLINK}
      @keyframes look {
        0%, 30% { transform: translate(0, 0) } 32%, 52% { transform: translate(-3px, 1px) }
        54%, 74% { transform: translate(3px, 1px) } 76%, 100% { transform: translate(0, 0) }
      }
      #lids { animation: blink 5s step-end infinite }
      #pupils { animation: look 9s step-end infinite }
    `),
    Pixels({ width, height, layers: cat }),
    column(
      { position: 'absolute', left: mobile ? 28 : 44, top: mobile ? 20 : 50 },
      box({ fontFamily: display, fontSize: mobile ? 34 : 42, color: color.cream, letterSpacing: -1, lineHeight: 1 }, 'Projetos'),
      mobile ? null : label(18, color.soft, 'Sites, um sistema e um jogo.', { marginTop: 12 }),
    ),
  );
}

const arrow = h(
  'svg',
  { width: 18, height: 18 },
  h('path', { d: 'M5 13L13 5M6.5 5H13V11.5', fill: 'none', stroke: color.amber, 'stroke-width': 1.8 }),
);

export function ProjectCard({ profile, name, side, mobile }) {
  const project = profile.projects.find((p) => p.name === name);
  if (!project) throw new Error(`Projeto "${name}" não está no profile.json`);
  const gutter = (mobile ? 8 : GAP) / 2;
  return box(
    {
      width: '100%',
      height: '100%',
      paddingBottom: gutter * 2,
      paddingLeft: side === 'right' ? gutter : 0,
      paddingRight: side === 'left' ? gutter : 0,
    },
    box(
      {
        width: '100%',
        height: '100%',
        padding: mobile ? '0 14px' : '0 22px',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: RADIUS,
        background: color.night,
        border: `1px solid ${color.nightLine}`,
      },
      column(
        { fontFamily: display, fontSize: mobile ? 15.5 : 21, lineHeight: 1.25, color: color.cream },
        ...wrap(project.name, mobile ? 16 : undefined).map((line) => box({}, line)),
      ),
      arrow,
    ),
  );
}

// ── Stack ──────────────────────────────────────────────────────

export function Stack({ profile, icons, mobile }) {
  const groups = Object.entries(profile.skills);
  return panel(
    {
      background: color.night,
      border: `1px solid ${color.nightLine}`,
      padding: mobile ? '26px 28px' : '34px 44px',
      flexWrap: mobile ? 'wrap' : 'nowrap',
      justifyContent: 'space-between',
      alignContent: 'space-between',
    },
    ...groups.map(([group, skills]) =>
      column(
        { width: mobile ? 164 : 172 },
        box({ fontFamily: display, fontSize: 18, color: color.amber, marginBottom: 14 }, group),
        ...skills.map((skill) =>
          box(
            { alignItems: 'center', height: 32 },
            h(
              'svg',
              { width: 18, height: 18 },
              h('path', { d: icons[skill], fill: color.steel, transform: 'scale(0.75)' }),
            ),
            label(16, color.cream, skill, { marginLeft: 11 }),
          ),
        ),
      ),
    ),
  );
}

// ── Formação ───────────────────────────────────────────────────

export function Education({ profile, mobile }) {
  const { degree, school, courses } = profile.education;
  const [width, height] = mobile ? [400, 496] : [820, 256];
  const cat = placeCat('proud', { x: mobile ? 98 : 540, bottom: height - GAP, cell: mobile ? 1.7 : 2 });
  cat[0].id = 'proud';
  return panel(
    { background: color.slate },
    motion(`
      @keyframes nod { 0%, 69.9% { transform: translate(0, 0) } 70%, 74.9% { transform: translate(0, 3px) } 75%, 79.9% { transform: translate(0, 0) } 80%, 84.9% { transform: translate(0, 3px) } 85%, 100% { transform: translate(0, 0) } }
      #proud { animation: nod 5s step-end infinite }
    `),
    Pixels({ width, height, layers: cat }),
    column(
      { position: 'absolute', left: mobile ? 28 : 44, top: mobile ? 24 : 42 },
      box({ fontFamily: display, fontSize: mobile ? 34 : 42, color: color.cream, letterSpacing: -1, lineHeight: 1 }, 'Formação'),
      label(mobile ? 20 : 21, color.amber, degree, { fontFamily: textBold, marginTop: mobile ? 16 : 24 }),
      label(17, color.soft, school, { marginTop: 2 }),
    ),
    column(
      { position: 'absolute', left: mobile ? 28 : 332, top: mobile ? 150 : 48 },
      label(17, color.amber, 'Cursos', { fontFamily: textBold, marginBottom: 6 }),
      ...courses.map((course) => label(17, color.cream, course, { marginTop: 5 })),
    ),
  );
}

// ── Atividade ──────────────────────────────────────────────────

const LEVELS = {
  NONE: '#514d45',
  FIRST_QUARTILE: '#8a5a3f',
  SECOND_QUARTILE: '#c9744a',
  THIRD_QUARTILE: '#f3a25a',
  FOURTH_QUARTILE: '#ffd98a',
};

function topLanguages(bytes, count = 5) {
  const entries = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, size]) => sum + size, 0);
  const top = entries.slice(0, count);
  const rest = total - top.reduce((sum, [, size]) => sum + size, 0);
  if (rest > 0) top.push(['Outras', rest]);
  return top.map(([name, size]) => ({ name, share: size / total }));
}

export function Activity({ stats, mobile }) {
  const [width, height] = mobile ? [400, 560] : [820, 372];
  const left = mobile ? 28 : 44;
  const inner = mobile ? 344 : 530;
  // no celular cabem as últimas 26 semanas em tamanho legível
  const weeks = mobile ? stats.calendar.weeks.slice(-26) : stats.calendar.weeks;
  const pitch = inner / weeks.length;
  const day = pitch - 2;
  const heatmap = h(
    'svg',
    { width: inner, height: Math.ceil(pitch * 7) },
    ...weeks.flatMap((week, i) =>
      week.contributionDays.map((d) =>
        h('rect', {
          x: +(i * pitch).toFixed(2),
          y: +(d.weekday * pitch).toFixed(2),
          width: +day.toFixed(2),
          height: +day.toFixed(2),
          fill: LEVELS[d.contributionLevel],
        }),
      ),
    ),
  );
  const languages = topLanguages(stats.languages_bytes);
  const palette = [color.amber, color.orange, color.rust, color.steel, color.cream, '#77736a'];
  const cat = placeCat('shocked', { x: mobile ? 220 : 604, bottom: height - GAP, cell: mobile ? 1.7 : 2 });
  const updated = stats.fetched_at.slice(0, 10).split('-').reverse().join('/');

  return panel(
    { background: color.olive },
    motion(`
      @keyframes jolt { 0%, 88% { transform: translate(0, 0) } 90% { transform: translate(-3px, 0) } 92% { transform: translate(3px, 0) } 94%, 100% { transform: translate(0, 0) } }
      #pupils { animation: jolt 4s step-end infinite }
    `),
    Pixels({ width, height, layers: cat }),
    column(
      { position: 'absolute', left, top: mobile ? 26 : 32, width: inner },
      box({ fontFamily: display, fontSize: mobile ? 60 : 64, color: color.cream, letterSpacing: -2, lineHeight: 1 },
        number(stats.calendar.totalContributions)),
      label(mobile ? 17 : 18, color.soft, mobile ? 'contribuições nos últimos 12 meses' : 'contribuições no GitHub nos últimos 12 meses', { marginTop: 6, marginBottom: 20 }),
      heatmap,
      mobile ? label(13, color.muted, 'Últimas 26 semanas', { marginTop: 4 }) : null,
      box(
        { width: inner, height: 8, marginTop: mobile ? 18 : 26, borderRadius: 2, overflow: 'hidden' },
        ...languages.map(({ share }, i) => box({ width: inner * share, height: 8, background: palette[i] })),
      ),
      box(
        { flexWrap: 'wrap', flexDirection: mobile ? 'column' : 'row', marginTop: 12 },
        ...languages.map(({ name, share }, i) =>
          box(
            { alignItems: 'center', width: mobile ? 180 : 176, height: 25 },
            box({ width: 9, height: 9, background: palette[i], marginRight: 9 }),
            label(15, color.cream, name),
            label(15, color.muted, `${(share * 100).toFixed(0)}%`, { marginLeft: 7 }),
          ),
        ),
      ),
      mobile ? null : label(13, color.muted, `Linguagens por volume de código público. Atualizado em ${updated}.`, { marginTop: 8 }),
    ),
  );
}
