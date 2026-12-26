/** The drawings. Every thing sits in a 100 x 100 cell and is lit from above. */
import { color, LIQUIDS } from '../../theme.ts';
import { flame } from '../../components/flame.ts';
import { at, mix } from '../../lib/util.ts';
import type { Board, Cell, Color } from './rules.ts';

/** White light is the warm light of the match. The others are the piece colors. */
export const BEAMS = [
  { name: 'white', glow: '#ff9a4a', body: '#ffd9a0', core: '#fffaf0' },
  { name: 'red', glow: LIQUIDS[0].hex, body: LIQUIDS[0].hex, core: '#ffa9b5' },
  { name: 'amber', glow: LIQUIDS[2].hex, body: LIQUIDS[2].hex, core: '#ffeda6' },
  { name: 'blue', glow: LIQUIDS[1].hex, body: '#4a7cff', core: '#bcd0ff' },
] as const;

/** Brass and silver: a chain has the color of the gears on its two mirrors. */
const CHAINS = ['#d9a45a', '#c9bfd6'] as const;

/** Triangle, circle and square mark red, amber and blue, on glass, crystals and light. */
export function markPath(c: Color, x: number, y: number, r: number): string {
  if (c === 1) return `M${x} ${y - r}L${x + r} ${y + r * 0.75}H${x - r}Z`;
  if (c === 2)
    return `M${x - r * 0.95} ${y}a${r * 0.95} ${r * 0.95} 0 1 0 ${r * 1.9} 0a${r * 0.95} ${r * 0.95} 0 1 0 ${-r * 1.9} 0Z`;
  return `M${x - r * 0.8} ${y - r * 0.8}h${r * 1.6}v${r * 1.6}h${-r * 1.6}Z`;
}

const grad = (id: string, stops: readonly string[], across = false): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}">${stops
    .map((s, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${s}"/>`)
    .join('')}</linearGradient>`;

/** Shared gradients. They go into the first drawing on the page. */
export function defs(): string {
  const halo = BEAMS.map(
    (b, c) =>
      `<radialGradient id="halo${c}"><stop offset="0" stop-color="${b.core}" stop-opacity="0.85"/><stop offset="0.45" stop-color="${b.glow}" stop-opacity="0.5"/><stop offset="1" stop-color="${b.glow}" stop-opacity="0"/></radialGradient>`,
  ).join('');
  return `<defs>${grad('brass', ['#f3cb85', '#c08a45', '#8a5a2c'])}${grad('brass-dark', ['#8a5a2c', '#5b3620'])}${grad('glassbar', ['#ffffff', '#d5efff', '#8fb6e0', '#c4e2f8'])}${grad('cell', [mix(color.shadow, color.plumLow, 0.25), mix(color.shadow, color.plumLow, 0.55)])}${halo}</defs>`;
}

/** The sunken board: a raised plum rim, a dark well and one rounded hollow for each cell. */
export function tray(board: Board, pad: number): string {
  const W = board.w * 100;
  const H = board.h * 100;
  const rim = pad + 6;
  let out = `<rect x="${-rim}" y="${-rim + 14}" width="${W + rim * 2}" height="${H + rim * 2}" rx="40" fill="${color.shadow}" opacity="0.45"/>
    <rect x="${-rim}" y="${-rim + 7}" width="${W + rim * 2}" height="${H + rim * 2}" rx="36" fill="${color.plumEdge}"/>
    <rect x="${-rim}" y="${-rim}" width="${W + rim * 2}" height="${H + rim * 2}" rx="36" fill="${color.plum}"/>
    <rect x="${-rim + 34}" y="${-rim + 3}" width="${W + rim * 2 - 68}" height="5" rx="2.5" fill="#fff" opacity="0.18"/>
    <rect x="-6" y="-6" width="${W + 12}" height="${H + 12}" rx="26" fill="${mix(color.deep, color.plumEdge, 0.45)}"/>`;
  board.cells.forEach((_, i) => {
    const x = (i % board.w) * 100;
    const y = Math.floor(i / board.w) * 100;
    out += `<rect x="${x + 4}" y="${y + 4}" width="92" height="92" rx="22" fill="url(#cell)"/><path d="M${x + 24} ${y + 94}h52" stroke="${color.plum}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>`;
  });
  return out;
}

/** A matchstick in a brass holder, its flame pointing where the light goes. */
function lamp(d: number): string {
  return `<g transform="rotate(${d * 90} 50 50)">
    <circle cx="50" cy="60" r="36" fill="${color.shadow}" opacity="0.5"/>
    <circle cx="50" cy="57" r="35" fill="url(#brass-dark)"/>
    <circle cx="50" cy="53" r="35" fill="url(#brass)"/>
    <circle cx="50" cy="53" r="25" fill="#4a2a24"/>
    <path d="M24 38A30 30 0 0140 23" fill="none" stroke="#fff1cf" stroke-width="4" stroke-linecap="round"/>
    <rect x="42" y="46" width="16" height="50" rx="5" fill="${color.stickLow}"/>
    <rect x="42" y="46" width="11" height="50" rx="5" fill="${color.stick}"/>
    <rect x="31" y="66" width="38" height="14" rx="7" fill="url(#brass)"/>
    <ellipse cx="50" cy="44" rx="12" ry="14" fill="#f0453f"/>
    <ellipse cx="46" cy="39" rx="4" ry="5" fill="#ff9b8f"/>
    <g class="lampflame"><svg x="28" y="-12" width="44" height="66" viewBox="-16 -34 32 48">${flame().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>
  </g>`;
}

function rock(i: number): string {
  return `<g ${i % 2 ? 'transform="matrix(-1 0 0 1 100 0)"' : ''}>
    <ellipse cx="50" cy="84" rx="42" ry="10" fill="${color.shadow}" opacity="0.55"/>
    <path d="M9 74L17 42L38 17L64 14L85 36L93 70L76 87H26Z" fill="#453049" stroke="#453049" stroke-width="6" stroke-linejoin="round"/>
    <path d="M17 42L38 17L64 14L85 36L60 45L36 42Z" fill="#a98aa6" stroke="#a98aa6" stroke-width="4" stroke-linejoin="round"/>
    <path d="M17 42L36 42L44 84H26L9 74Z" fill="#7d5c7c"/>
    <path d="M36 42L60 45L68 84H44Z" fill="#6b4c6c"/>
    <path d="M27 36L40 22L55 20" fill="none" stroke="#e3cbe0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

/** A lens of colored glass in a brass ring, with its mark. */
function lens(c: Color): string {
  const tint = BEAMS[c].body;
  return `<circle cx="50" cy="57" r="40" fill="${color.shadow}" opacity="0.45"/>
    <circle cx="50" cy="50" r="37" fill="${tint}" fill-opacity="0.62" stroke="url(#brass)" stroke-width="10"/>
    <circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="3"/>
    <path d="${markPath(c, 50, 52, 17)}" fill="#fff" fill-opacity="0.92" stroke="${mix(tint, color.night, 0.55)}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M25 42A27 27 0 0142 25" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
}

/* Crystals: one outline for each kind of light, so they differ without color. */
interface Cut {
  readonly outline: string;
  /** Facets in three tones: 0 light, 1 middle, 2 dark. */
  readonly facets: readonly (readonly [string, 0 | 1 | 2])[];
}
const CUTS: readonly Cut[] = [
  {
    // any light: a brilliant diamond
    outline: 'M28 14H72L94 40L50 92L6 40Z',
    facets: [
      ['M28 14H72L64 40H36Z', 0],
      ['M28 14L36 40H6Z', 1],
      ['M72 14L94 40H64Z', 2],
      ['M6 40H36L50 92Z', 0],
      ['M36 40H64L50 92Z', 1],
      ['M64 40H94L50 92Z', 2],
    ],
  },
  {
    // red: triangle
    outline: 'M42 12Q50 2 58 12L93 74Q97 86 84 87H16Q3 86 7 74Z',
    facets: [
      ['M50 9L50 56L11 82Z', 0],
      ['M50 9L89 82L50 56Z', 2],
      ['M11 82L50 56L89 82Z', 1],
    ],
  },
  {
    // amber: round
    outline: 'M32 8H68L92 32V68L68 92H32L8 68V32Z',
    facets: [
      ['M32 8H68L62 30H38Z', 0],
      ['M32 8L38 30L30 38L8 32Z', 0],
      ['M8 32L30 38V62L8 68Z', 1],
      ['M68 8L92 32L70 38L62 30Z', 1],
      ['M92 32V68L70 62V38Z', 2],
      ['M8 68L30 62L38 70L32 92Z', 1],
      ['M32 92L38 70H62L68 92Z', 2],
      ['M68 92L62 70L70 62L92 68Z', 2],
    ],
  },
  {
    // blue: square
    outline: 'M22 10H78Q90 10 90 22V78Q90 90 78 90H22Q10 90 10 78V22Q10 10 22 10Z',
    facets: [
      ['M14 14H86L68 32H32Z', 0],
      ['M14 14L32 32V68L14 86Z', 1],
      ['M86 14V86L68 68V32Z', 2],
      ['M14 86L32 68H68L86 86Z', 2],
    ],
  },
];

const LIT = [
  ['#ffffff', '#ffe9bd', '#ffc37a'],
  ['#ff98a5', '#f23c59', '#c31f45'],
  ['#fff0a3', '#ffc929', '#e8940f'],
  ['#9dbbff', '#3f70ff', '#2747c4'],
] as const;

function cut(c: Color, tones: readonly string[], rim: string): string {
  const { outline, facets } = at(CUTS, c);
  return `<path d="${outline}" fill="${tones[1] ?? rim}" stroke="${rim}" stroke-width="5" stroke-linejoin="round"/>${facets
    .map(([d, t]) => `<path d="${d}" fill="${tones[t] ?? rim}" stroke="${tones[t] ?? rim}" stroke-width="1"/>`)
    .join('')}`;
}

/** A big gem, dull until the class `lit` is set. */
export function gem(c: Color): string {
  const base = c ? BEAMS[c].body : '#a893ad';
  const dull = [0.4, 0.58, 0.72].map((k) => mix(base, color.night, k));
  const rim = mix(base, color.night, 0.28);
  const mark = (fill: string, line: string): string =>
    c
      ? `<path d="${markPath(c, 50, c === 1 ? 62 : 50, 15)}" fill="${fill}" stroke="${line}" stroke-width="4" stroke-linejoin="round"/>`
      : '';
  return `<ellipse cx="50" cy="91" rx="33" ry="8" fill="${color.shadow}" opacity="0.55"/>
    <g class="on"><circle cx="50" cy="50" r="74" fill="url(#halo${c})"/><path d="M50 -10V2M50 98V110M-10 50H2M98 50H110M9 9L17 17M91 9L83 17M9 91L17 83M91 91L83 83" stroke="${BEAMS[c].core}" stroke-width="6" stroke-linecap="round"/></g>
    <g transform="translate(50 50) scale(0.84) translate(-50 -50)">
      <g>${cut(c, dull, rim)}${mark(mix(base, '#ffffff', 0.45), color.night)}</g>
      <g class="on">${cut(c, LIT[c], c ? BEAMS[c].core : '#ffffff')}${mark('#ffffff', mix(base, color.night, 0.4))}</g>
      <path class="glint" d="M26 34Q30 25 40 23" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    </g>`;
}

const EARS = 'M34 30L27 6L48 22ZM66 30L73 6L52 22Z';

/** Asleep it hangs folded in its wings. Woken, it spreads them and stares. */
function bat(): string {
  const fur = '#9a6f8f';
  const wing = '#6b4569';
  return `<ellipse cx="50" cy="90" rx="30" ry="7" fill="${color.shadow}" opacity="0.5"/>
    <g class="asleep">
      <path d="${EARS}" fill="${wing}"/>
      <path d="M50 16C80 16 90 46 80 72L66 88L58 76L50 90L42 76L34 88L20 72C10 46 20 16 50 16Z" fill="${wing}"/>
      <ellipse cx="50" cy="43" rx="24" ry="22" fill="${fur}"/>
      <path d="M36 42q6 7 12 0M52 42q6 7 12 0" fill="none" stroke="${color.night}" stroke-width="4" stroke-linecap="round"/>
      <path d="M46 55q4 4 8 0" fill="none" stroke="${color.night}" stroke-width="3" stroke-linecap="round"/>
      <path d="M38 62Q42 78 50 88M62 62Q58 78 50 88" fill="none" stroke="${color.plumEdge}" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="up">
      <path d="M38 44Q18 14 0 30Q10 38 4 56Q16 52 20 66Q28 56 40 66ZM62 44Q82 14 100 30Q90 38 96 56Q84 52 80 66Q72 56 60 66Z" fill="${wing}"/>
      <path d="${EARS}" fill="${fur}"/>
      <ellipse cx="50" cy="50" rx="24" ry="28" fill="${fur}"/>
      <circle cx="41" cy="43" r="10" fill="${color.cream}"/><circle cx="59" cy="43" r="10" fill="${color.cream}"/>
      <circle cx="42" cy="44" r="4.5" fill="${color.night}"/><circle cx="58" cy="44" r="4.5" fill="${color.night}"/>
      <ellipse cx="50" cy="63" rx="7" ry="8" fill="${color.night}"/>
      <path d="M45 58l3 7l2-6ZM55 58l-3 7l-2-6Z" fill="#fff"/>
    </g>`;
}

/** What stands in a cell that does not turn. */
export function thing(cell: Cell, i: number): string {
  switch (cell.t) {
    case 'lamp':
      return lamp(cell.d);
    case 'rock':
      return rock(i);
    case 'glass':
      return lens(cell.c);
    case 'crystal':
      return gem(cell.c);
    case 'bat':
      return bat();
    case 'mirror':
    case 'cube':
    case 'empty':
      return '';
  }
}

/** Gear teeth around a chained fitting. */
const gear = (chain: number): string =>
  `<circle cx="50" cy="50" r="42" fill="none" stroke="${CHAINS[chain] ?? CHAINS[0]}" stroke-width="10" stroke-dasharray="10 9.79"/>`;

/** The brass mount under a mirror or cube. The light runs over it. */
export function mount(cell: Cell, chain: number): string {
  if (cell.t === 'mirror')
    return `<circle cx="50" cy="56" r="41" fill="${color.shadow}" opacity="0.5"/>${chain < 0 ? '' : gear(chain)}
      <circle cx="50" cy="54" r="38" fill="url(#brass-dark)"/><circle cx="50" cy="50" r="38" fill="url(#brass)"/>
      <circle cx="50" cy="50" r="30" fill="${color.plumLow}"/>
      <path d="M20 36A34 34 0 0136 20" fill="none" stroke="#fff1cf" stroke-width="4" stroke-linecap="round"/>`;
  return `<rect x="9" y="16" width="82" height="82" rx="20" fill="${color.shadow}" opacity="0.5"/>${chain < 0 ? '' : gear(chain)}
    <rect x="9" y="9" width="82" height="84" rx="20" fill="url(#brass-dark)"/><rect x="9" y="9" width="82" height="80" rx="20" fill="url(#brass)"/>
    <rect x="18" y="18" width="64" height="62" rx="13" fill="${color.plumLow}"/>`;
}

/** The part that turns: a thick glass bar. Drawn flat, then turned into place. */
export function bar(cell: Cell): string {
  if (cell.t === 'mirror')
    return `<rect x="4" y="44" width="92" height="21" rx="9" fill="${color.shadow}" opacity="0.45"/>
      <rect x="6" y="39" width="88" height="22" rx="7" fill="url(#glassbar)"/>
      <path d="M22 44H62M69 44H76" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <rect x="0" y="35" width="17" height="30" rx="7" fill="url(#brass)"/><rect x="83" y="35" width="17" height="30" rx="7" fill="url(#brass)"/>
      <circle cx="8.5" cy="50" r="3.5" fill="#5b3620"/><circle cx="91.5" cy="50" r="3.5" fill="#5b3620"/>`;
  // Half silvered: the light goes on through the gaps and also bounces.
  return `<path d="M2 50H98" stroke="${color.night}" stroke-width="17" stroke-linecap="round"/>
    <path d="M6 50H94" stroke="#d5efff" stroke-width="10" stroke-dasharray="17 6.7" stroke-linecap="butt"/>
    <circle cx="4" cy="50" r="7" fill="url(#brass)"/><circle cx="96" cy="50" r="7" fill="url(#brass)"/>`;
}

/** The glass block over a splitting cube. */
export function shell(cell: Cell): string {
  if (cell.t !== 'cube') return '';
  return `<rect x="17" y="14" width="66" height="66" rx="12" fill="#cfeaff" fill-opacity="0.2" stroke="#e3f4ff" stroke-width="5"/>
    <path d="M26 38V23H41" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M74 56V71H59" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function chainPath(a: readonly [number, number], b: readonly [number, number], k: number): string {
  const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  return `<path d="${d}" stroke="${color.shadow}" stroke-width="19" stroke-linecap="round" opacity="0.6"/>
    <path class="chain" d="${d}" fill="none" stroke="${CHAINS[k] ?? CHAINS[0]}" stroke-width="10" stroke-dasharray="14 8" stroke-linecap="round"/>`;
}

/* Small pictures for the rule cards. */
const beam = (d: string, c: Color): string =>
  `<path d="${d}" fill="none" stroke="${BEAMS[c].glow}" stroke-opacity="0.35" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${BEAMS[c].body}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="${BEAMS[c].core}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const put = (x: number, y: number, html: string): string => `<g transform="translate(${x} ${y})">${html}</g>`;
const card = (w: number, h: number, html: string): string =>
  `<svg viewBox="-14 -14 ${w + 28} ${h + 28}" aria-hidden="true">${html}</svg>`;
const mirrorAt = (x: number, y: number, turn: number, chain = -1): string => {
  const cell = { t: 'mirror', o: 0, g: 0 } as const;
  return put(x, y, `${mount(cell, chain)}<g transform="rotate(${turn} 50 50)">${bar(cell)}</g>`);
};
const lit = (x: number, y: number, c: Color): string => put(x, y, `<g class="gem lit">${gem(c)}</g>`);

export const pictures = {
  basics: (): string =>
    card(
      400,
      200,
      beam('M50 150H250V50', 0) + put(0, 100, lamp(1)) + mirrorAt(200, 100, -45) + lit(200, 0, 0) + lit(100, 100, 0),
    ),
  rock: (): string => card(300, 100, beam('M50 50H180', 0) + put(0, 0, lamp(1)) + put(190, 0, rock(0))),
  cube: (): string => {
    const cell = { t: 'cube', o: 0, g: 0 } as const;
    return card(
      300,
      200,
      put(100, 100, mount(cell, -1)) +
        beam('M50 150H250M150 150V50', 0) +
        put(0, 100, lamp(1)) +
        put(100, 100, `<g transform="rotate(-45 50 50)">${bar(cell)}</g>${shell(cell)}`) +
        lit(200, 100, 0) +
        lit(100, 0, 0),
    );
  },
  glass: (): string =>
    card(
      300,
      100,
      beam('M50 50H150', 0) + beam('M150 50H250', 1) + put(0, 0, lamp(1)) + put(100, 0, lens(1)) + lit(200, 0, 1),
    ),
  bat: (): string =>
    card(300, 100, beam('M50 50H165', 0) + put(0, 0, lamp(1)) + put(180, 0, `<g class="batty awake">${bat()}</g>`)),
  chain: (): string =>
    card(300, 100, chainPath([50, 50], [250, 50], 0) + mirrorAt(0, 0, -45, 0) + mirrorAt(200, 0, 45, 0)),
  lamps: (): string =>
    card(
      300,
      100,
      beam('M50 50H150', 0) + beam('M250 50H150', 0) + put(0, 0, lamp(1)) + lit(100, 0, 0) + put(200, 0, lamp(3)),
    ),
};
