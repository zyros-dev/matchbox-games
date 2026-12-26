/** The drawings, as SVG strings. Plants grow upward from 0,0 and stay within 40 to each side and 62 high. */
import { LIQUIDS, color } from '../../theme.ts';
import { at } from '../../lib/util.ts';
import { isPlant, type Plant, type PlantCode, PLANTS } from './rules.ts';

const BLUE = at(LIQUIDS, 1).hex;
const WATER = '#58b4ff';
const SUN = color.glowTop;
const TOO_MUCH = at(LIQUIDS, 0).hex;

const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0, extra = ''): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${turn} ${x} ${y})" ${extra}/>`;
const path = (d: string, fill: string, extra = ''): string => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d: string, stroke: string, width: number, extra = ''): string =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, fill: string, extra = ''): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;

const gradient = (id: string, top: string, bottom: string): string =>
  `<linearGradient id="tr-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
const glow = (id: string, fill: string, mid = 0.5): string =>
  `<radialGradient id="tr-${id}"><stop offset="0" stop-color="${fill}" stop-opacity="0.95"/><stop offset="${mid}" stop-color="${fill}" stop-opacity="0.4"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></radialGradient>`;
const url = (id: string): string => `url(#tr-${id})`;

/** Gradients shared by every drawing. Goes into the page once. */
export function defs(): string {
  return `<svg class="defs" width="0" height="0" aria-hidden="true"><defs>${[
    gradient('leaf', '#a4e65a', '#3f9b3a'),
    gradient('leafdark', '#57b84b', '#256b3a'),
    gradient('teal', '#6fdcb0', '#1f7c62'),
    gradient('cactus', '#7fdc8a', '#27805a'),
    gradient('stem', '#fff1da', '#e2c393'),
    gradient('cap', '#ff6a55', '#c8233a'),
    gradient('pink', '#ffa9d3', '#e2458f'),
    gradient('orchid', '#d9a0ff', '#9447f2'),
    gradient('pitcher', '#a6e35a', '#3e9440'),
    gradient('bell', '#8ff5df', '#149a92'),
    gradient('red', '#ff6b6b', '#d32248'),
    gradient('pot', '#f08c5c', '#b8492c'),
    gradient('stone', '#c7a9b8', '#7a5a72'),
    gradient('brass', '#ffd98a', '#a9662a'),
    gradient('bulb', '#fffbe0', '#ffbf33'),
    gradient('dish', '#fff3e6', '#c9a9a6'),
    gradient('water', '#8fd4ff', BLUE),
    gradient('soil', '#4a2430', '#2b0f1d'),
    glow('sun', '#ffcf5a'),
    glow('blue', '#3f97ff'),
    glow('mint', '#62f0d0'),
  ].join('')}</defs></svg>`;
}

/** A leaf-shaped blade from 0,0 upward, turned by `turn`. */
const blade = (turn: number, len: number, half: number, fill: string): string =>
  `<g transform="rotate(${turn})">${path(`M0 0C${-half} ${-len * 0.25} ${-half} ${-len * 0.72} 0 ${-len}C${half} ${-len * 0.72} ${half} ${-len * 0.25} 0 0Z`, fill)}${line(`M0 -4V${-len * 0.74}`, 'rgba(255,255,255,0.35)', 2.4)}</g>`;

const flower = (x: number, y: number, r: number, fill: string, mid: string): string =>
  [0, 72, 144, 216, 288]
    .map(
      (a) => `<g transform="translate(${x} ${y}) rotate(${a})">${ellipse(0, -r * 0.62, r * 0.46, r * 0.62, fill)}</g>`,
    )
    .join('') + dot(x, y, r * 0.36, mid);

interface Drawing {
  /** Droops when the plant is unhappy. */
  readonly leaf: string;
  /** Opens when it is happy. */
  readonly bloom: string;
}

function frond(turn: number, len: number, fill: string): string {
  let out = line(`M0 0Q0 ${-len * 0.7} ${turn * 0.12} ${-len}`, fill, 4);
  for (let k = 1; k <= 5; k++) {
    const t = k / 5.6;
    const y = -len * t - 3;
    const x = turn * 0.12 * t * t;
    const s = 10.5 * (1 - t * 0.55);
    out += ellipse(x - s * 0.72, y, s, 4.6 - t * 1.6, fill, 28) + ellipse(x + s * 0.72, y, s, 4.6 - t * 1.6, fill, -28);
  }
  return `<g transform="rotate(${turn})">${out}${dot(turn * 0.12, -len, 3.2, fill)}</g>`;
}

const PITCHER = (x: number, h: number, turn: number): string =>
  `<g transform="translate(${x} 0) rotate(${turn})">${path(`M-4 0C-15 ${-h * 0.35} -13 ${-h * 0.75} -11 ${-h}H11C13 ${-h * 0.65} 12 ${-h * 0.25} 4 0Z`, url('pitcher'))}${line(`M-6 ${-h * 0.35}Q-8 ${-h * 0.6} -6 ${-h * 0.8}`, 'rgba(255,255,255,0.45)', 3)}${line(`M3 ${-h * 0.3}V${-h * 0.75}`, '#c1294f', 3)}${ellipse(0, -h, 12.5, 5, url('red'))}${ellipse(0, -h, 8, 2.8, '#4a0d28')}${path(`M-10 ${-h - 4}C-14 ${-h - 19} 9 ${-h - 23} 13 ${-h - 7}Q2 ${-h - 11} -10 ${-h - 4}Z`, url('red'))}</g>`;

const cap = (x: number, y: number, r: number): string =>
  path(
    `M${x - r} ${y}C${x - r} ${y - r * 1.2} ${x + r} ${y - r * 1.2} ${x + r} ${y}Q${x} ${y + r * 0.3} ${x - r} ${y}Z`,
    url('cap'),
  ) +
  dot(x - r * 0.38, y - r * 0.45, r * 0.17, '#fff1de') +
  dot(x + r * 0.3, y - r * 0.55, r * 0.13, '#fff1de');

const bell = (x: number, h: number, r: number): string =>
  line(`M0 0Q${x * 0.9} ${-h * 0.3} ${x} ${-h + r * 0.4}`, '#cdf7ea', 5.5) +
  path(
    `M${x - r} ${-h + r * 0.55}C${x - r} ${-h - r * 1.35} ${x + r} ${-h - r * 1.35} ${x + r} ${-h + r * 0.55}Q${x} ${-h + r} ${x - r} ${-h + r * 0.55}Z`,
    url('bell'),
  ) +
  ellipse(x - r * 0.38, -h - r * 0.35, r * 0.2, r * 0.36, '#ffffff', 30, 'opacity="0.75"');

const SUNDEW = [
  [-62, 33],
  [-30, 46],
  [0, 54],
  [31, 45],
  [63, 32],
] as const;

const ART: Readonly<Record<PlantCode, () => Drawing>> = {
  f: () => ({
    leaf: [
      frond(-70, 38, url('leafdark')),
      frond(70, 38, url('leafdark')),
      frond(-36, 50, url('leaf')),
      frond(36, 50, url('leaf')),
      frond(0, 56, url('leaf')),
    ].join(''),
    bloom: [
      line('M-2 -4Q-14 -28 -10 -44Q-6 -55 2 -50Q5 -43 -3 -43', '#e4ff8c', 4.5),
      line('M4 -4Q16 -20 20 -32Q27 -40 32 -33Q32 -27 25 -28', '#e4ff8c', 4),
      line('M-30 -40v.1M-20 -58v.1M16 -62v.1M32 -48v.1', '#fff6c8', 6),
    ].join(''),
  }),
  c: () => ({
    leaf:
      line('M-7 -22H-23V-36', url('cactus'), 14) +
      line('M7 -30H23V-45', url('cactus'), 14) +
      path('M-15 2V-42C-15 -64 15 -64 15 -42V2Z', url('cactus')) +
      line('M-7 -4V-45', 'rgba(255,255,255,0.35)', 5) +
      line('M5 -3V-46', 'rgba(9,60,40,0.3)', 3) +
      line(
        'M-1 -12v.1M-1 -26v.1M-1 -40v.1M10 -18v.1M10 -34v.1M-23 -30v.1M23 -40v.1M-11 -18v.1M-11 -34v.1',
        '#fff6c8',
        3.4,
      ),
    bloom: flower(0, -57, 13, url('pink'), SUN) + flower(23, -48, 8, url('pink'), SUN),
  }),
  t: () => ({
    leaf:
      path('M-9 2C-6 -12 -8 -20 -6 -34H6C8 -20 6 -12 11 2Q1 7 -9 2Z', url('stem')) +
      path('M-31 -30C-30 -66 30 -68 31 -30Q0 -17 -31 -30Z', url('cap')) +
      line('M-23 -39C-19 -50 -11 -55 -3 -56', 'rgba(255,255,255,0.45)', 4) +
      ellipse(-13, -36, 6.5, 5, '#fff1de', -20) +
      ellipse(6, -45, 6, 4.4, '#fff1de') +
      ellipse(18, -33, 4.6, 3.8, '#fff1de', 20),
    bloom: line('M-25 2V-10M25 2V-8', '#fbe4c2', 7) + cap(-25, -9, 11) + cap(25, -8, 9),
  }),
  o: () => ({
    leaf:
      path('M0 1C-8 -18 -34 -22 -41 -8C-30 -1 -12 5 0 1Z', url('leafdark')) +
      path('M0 1C8 -16 32 -19 40 -5C28 -2 12 5 0 1Z', url('leaf')) +
      line('M0 -1C-4 -28 2 -50 20 -54', '#8fc04c', 4.5) +
      ellipse(20, -54, 7, 7.5, url('orchid')) +
      ellipse(6, -47, 6, 6.5, url('orchid')) +
      ellipse(-3, -32, 5.5, 6, url('orchid')),
    bloom:
      flower(-9, -32, 15, url('orchid'), SUN) +
      flower(9, -52, 14, url('pink'), SUN) +
      flower(29, -46, 11, url('orchid'), SUN),
  }),
  m: () => ({
    leaf:
      ellipse(0, -5, 39, 10, url('leafdark')) +
      dot(-21, -11, 15, url('leaf')) +
      dot(20, -10, 16, url('leaf')) +
      dot(-1, -17, 18, url('leaf')) +
      dot(-30, -6, 8, url('leaf')) +
      dot(31, -5, 7, url('leaf')) +
      line('M-26 -17v.1M-10 -26v.1M4 -29v.1M-3 -15v.1M20 -20v.1M13 -8v.1M-16 -7v.1M29 -11v.1', '#e4ff9c', 4.2),
    bloom:
      line('M-20 -20V-34M3 -30V-48M23 -20V-33', '#ffd98a', 3) +
      ellipse(-20, -37, 4.5, 6.5, '#ff9a4a') +
      ellipse(3, -52, 5, 7, '#ff9a4a') +
      ellipse(23, -36, 4.5, 6.5, '#ff9a4a'),
  }),
  p: () => ({
    leaf:
      path('M0 2C-20 -4 -34 -2 -40 -12C-24 -18 -8 -8 0 2Z', url('leafdark')) +
      path('M0 2C20 -4 34 -2 40 -12C24 -18 8 -8 0 2Z', url('leafdark')) +
      PITCHER(-18, 29, -17) +
      PITCHER(18, 31, 16) +
      PITCHER(0, 43, 0),
    bloom: flower(-32, -44, 9, SUN, '#c1294f') + flower(32, -46, 9, SUN, '#c1294f'),
  }),
  b: () => ({
    leaf:
      blade(-76, 42, 12, url('teal')) +
      blade(76, 42, 12, url('teal')) +
      blade(-46, 50, 13, url('teal')) +
      blade(46, 50, 13, url('teal')) +
      blade(-17, 44, 12, url('teal')) +
      blade(17, 44, 12, url('teal')) +
      path('M-13 -3Q0 -26 13 -3Q0 6 -13 -3Z', url('water')) +
      ellipse(-3, -10, 4, 2.4, '#ffffff', -30, 'opacity="0.7"'),
    bloom:
      path('M0 -10L-17 -32L-6 -30L-11 -46L-1 -41L0 -62L2 -41L12 -46L7 -30L18 -32Z', url('red')) +
      line('M0 -18V-48', '#ffd0a0', 3),
  }),
  s: () => ({
    leaf:
      SUNDEW.map(
        ([turn, len]) =>
          `<g transform="rotate(${turn})">${line(`M0 0V${-len + 6}`, url('leaf'), 5)}${line(`M-10 ${-len - 7}L10 ${-len + 7}M10 ${-len - 7}L-10 ${-len + 7}M0 ${-len - 12}V${-len}`, '#ff6b8a', 3)}${ellipse(0, -len, 7.5, 9, url('red'))}${ellipse(-2.5, -len - 3, 2, 3, '#ffb3c1', 30)}</g>`,
      ).join('') + dot(0, -4, 8, url('leafdark')),
    bloom: SUNDEW.map(
      ([turn, len]) =>
        `<g transform="rotate(${turn})">${[
          [-10, -8],
          [10, -8],
          [0, -13],
        ]
          .map(([x = 0, y = 0]) => dot(x, y - len, 3, '#fff6e0'))
          .join('')}</g>`,
    ).join(''),
  }),
  g: () => ({
    leaf: dot(0, -28, 40, url('mint'), 'opacity="0.55"') + bell(-21, 24, 12) + bell(21, 28, 13) + bell(-2, 44, 17),
    bloom: line('M-28 -48v.1M28 -50v.1M14 -66v.1M-20 -66v.1M36 -28v.1M-36 -30v.1', '#d6fff2', 5.5),
  }),
};

const lamp = (): string =>
  dot(50, 40, 44, url('sun')) +
  path('M38 86Q50 79 62 86V89Q50 93 38 89Z', '#8a4f1e') +
  path('M45 64H55L58 86H42Z', url('brass')) +
  path('M33 63H67L62 73H38Z', url('brass')) +
  dot(50, 39, 25, url('bulb')) +
  path('M42 58H58V64H42Z', '#ffd98a') +
  ellipse(41, 30, 6, 9, '#ffffff', 30, 'opacity="0.85"') +
  line('M44 46L47 38L50 46L53 38L56 46', '#f58f1d', 3);

const dish = (): string =>
  dot(50, 60, 46, url('blue')) +
  path('M10 55Q14 88 50 88Q86 88 90 55Z', url('dish')) +
  line('M20 68Q28 80 40 82', 'rgba(255,255,255,0.7)', 4) +
  ellipse(50, 55, 40, 16, '#fff6ea') +
  ellipse(50, 56.5, 33, 11.5, url('water')) +
  line('M32 55q8 -4 15 0M55 60q7 -3 13 0', '#e6f6ff', 3.4);

const stone = (): string =>
  ellipse(52, 84, 38, 7, '#14040f', 0, 'opacity="0.55"') +
  path('M11 79C9 63 19 45 38 30Q52 24 66 30C84 40 91 62 89 79Q50 94 11 79Z', url('stone')) +
  path('M20 55C25 45 31 39 41 33Q51 29 62 33Q50 38 45 48Q32 45 20 55Z', '#e1c4cf') +
  path('M70 34C85 45 91 62 89 79Q79 85 66 86Q79 66 70 34Z', '#62465e') +
  line('M45 48L38 62L42 70', '#62465e', 3.4) +
  dot(26, 76, 6, '#8fbf4a') +
  dot(34, 79, 4.5, '#a9d65a');

/** A little hill of soil for things that are rooted and cannot be moved. */
const mound = (): string =>
  ellipse(50, 75, 39, 10, '#1b0712') +
  ellipse(49, 72, 34, 8, '#6a3a35') +
  line('M28 71v.1M39 76v.1M62 75v.1M71 71v.1', '#a4684e', 4);

const pot = (): string =>
  ellipse(52, 83, 29, 5, '#14040f', 0, 'opacity="0.5"') +
  path('M27 62H73L67 80Q66 84 61 84H39Q34 84 33 80Z', url('pot')) +
  path('M58 62H73L67 80Q66 84 61 84H54Z', 'rgba(60,8,20,0.28)') +
  `<rect x="21" y="52" width="58" height="12" rx="5" fill="${url('pot')}"/>` +
  line('M27 55H50', 'rgba(255,220,200,0.6)', 3) +
  ellipse(50, 53, 25, 3.5, '#3a1822');

/** A wooden coaster under a lamp or dish that can be moved. */
const coaster = (): string =>
  ellipse(50, 90, 34, 7, '#33142a') +
  ellipse(50, 87, 34, 7, color.wood) +
  line('M25 86Q50 80 75 86', color.woodLight, 2.4, 'opacity="0.6"');

const sunShape =
  'M0 -10L3 -6.6L7.4 -7.4L6.6 -3L10 0L6.6 3L7.4 7.4L3 6.6L0 10L-3 6.6L-7.4 7.4L-6.6 3L-10 0L-6.6 -3L-7.4 -7.4L-3 -6.6Z';
const dropShape = 'M0 -10C4 -4 7.8 -1 7.8 3.2A7.8 7 0 01-7.8 3.2C-7.8 -1 -4 -4 0 -10Z';

interface Pip {
  readonly body: string;
  /** True for a light or water that reaches the plant. */
  readonly got: boolean;
}

function pips(need: number, got: number, shape: string, full: string): Pip[] {
  if (!need && !got)
    return [
      {
        body: path(shape, 'none', `stroke="${color.dim}" stroke-width="2"`) + line('M-9 9L9 -9', color.cream, 3.4),
        got: false,
      },
    ];
  return Array.from({ length: Math.max(need, got) }, (_, k) => {
    if (k >= need)
      return { body: path(shape, TOO_MUCH) + line('M-4.5 -3.5L4.5 5.5M4.5 -3.5L-4.5 5.5', '#fff', 3), got: true };
    if (k < got) return { body: path(shape, full) + dot(-2.6, -0.5, 2.2, '#fff', 'opacity="0.7"'), got: true };
    return { body: path(shape, 'rgba(10,2,14,0.55)', `stroke="${color.dim}" stroke-width="2.6"`), got: false };
  });
}

/**
 * The needs under a plant: empty means still missing, full means it has it, red with a cross means too much, struck
 * out means it wants none. Pips from `fresh` upward pop in.
 */
export function tag(plant: Plant, l: number, v: number, before?: readonly [number, number]): string {
  const light = pips(plant.light, l, sunShape, SUN);
  const water = pips(plant.water, v, dropShape, WATER);
  const n = light.length + water.length;
  const size = Math.min(25, 104 / n);
  const width = n * size + 8;
  const done = l === plant.light && v === plant.water;
  const draw = (list: readonly Pip[], start: number, was: number): string =>
    list
      .map(({ body, got }, k) => {
        const x = 50 - width / 2 + 4 + size * (start + k + 0.5);
        const pop = before && got && k >= was ? ' class="pip"' : '';
        return `<g transform="translate(${x} 86.5) scale(${size / 22.5})"><g${pop}>${body}</g></g>`;
      })
      .join('');
  return (
    `<rect x="${50 - width / 2}" y="73" width="${width}" height="27" rx="13.5" fill="${done ? '#24541f' : '#17061d'}" stroke="${done ? '#a4e65a' : '#8a5a78'}" stroke-width="${done ? 3 : 1.8}"/>` +
    draw(light, 0, before?.[0] ?? 0) +
    draw(water, light.length, before?.[1] ?? 0)
  );
}

/** One whole space: a lamp, dish, stone or plant. Potted and coaster things can move, rooted ones stand in soil. */
export function thing(c: string, rooted: boolean, l = 0, v = 0): string {
  let body: string;
  if (c === '#') body = stone();
  else if (c === 'L') body = (rooted ? mound() : coaster()) + lamp();
  else if (c === 'W') body = rooted ? mound() + `<g transform="translate(0 -4)">${dish()}</g>` : coaster() + dish();
  else if (isPlant(c)) {
    const { leaf, bloom } = ART[c]();
    const base = rooted ? 'translate(50 73) scale(1.06)' : 'translate(50 55) scale(0.9)';
    body = `${rooted ? mound() : pot()}<g transform="${base}"><g class="plant"><g class="leaf">${leaf}</g><g class="bloom">${bloom}</g></g></g><g class="tag">${tag(PLANTS[c], l, v)}</g>`;
  } else return '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
}
