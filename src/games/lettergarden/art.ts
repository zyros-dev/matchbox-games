/** The night garden as SVG strings. Colors come from the classes in lettergarden.css, except the six flowers. */
import { at, mix } from '../../lib/util.ts';
import { color, LIQUIDS } from '../../theme.ts';

/** One flower for each ten levels: daisy, poppy, sunflower, cornflower, cosmos, dahlia. Light and deep petal color. */
const FLOWERS = [
  { light: '#fff8ef', deep: '#efbfd0' },
  { light: '#ffa48f', deep: '#ef4f48' },
  { light: '#ffe574', deep: '#ffb21c' },
  { light: '#c3d8ff', deep: '#6f97f4' },
  { light: '#ffc3de', deep: '#f566a6' },
  { light: '#ffcf96', deep: '#f7802c' },
] as const;

export type Flower = (typeof FLOWERS)[number];
export const flowerFor = (level: number): Flower => at(FLOWERS, Math.min(FLOWERS.length - 1, ((level - 1) / 10) | 0));

const leafColor = mix(LIQUIDS[3].hex, color.night, 0.28);
const leafLight = mix(LIQUIDS[3].hex, color.cream, 0.15);

/** A leaf lying along the x axis, from the point 0,0, `l` long. */
export const leaf = (x: number, y: number, turn: number, l: number): string =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 0C${l * 0.25} ${-l * 0.36} ${l * 0.7} ${-l * 0.34} ${l} 0C${l * 0.7} ${l * 0.34} ${l * 0.25} ${l * 0.36} 0 0Z" fill="${leafColor}"/><path d="M${l * 0.12} 0H${l * 0.72}" stroke="${leafLight}" stroke-width="${Math.max(2, l * 0.05)}" stroke-linecap="round" opacity="0.6"/></g>`;

/** A round-ended petal pointing up: it starts near the middle and its broad end is a circle of radius r around 0,-d. */
function petalPath(d: number, r: number): string {
  const base = d * 0.12;
  return `M0 ${-base}C${-r * 0.5} ${-base - d * 0.12} ${-r} ${-d + r * 0.9} ${-r} ${-d}A${r} ${r} 0 0 1 ${r} ${-d}C${r} ${-d + r * 0.9} ${r * 0.5} ${-base - d * 0.12} 0 ${-base}Z`;
}

export interface Wheel {
  /** Radius to the letters and radius of a petal. */
  readonly d: number;
  readonly r: number;
}

export function wheelSize(S: number, n: number): Wheel {
  const d = S * 0.335;
  return { d, r: Math.min(S * 0.168, d * Math.sin(Math.PI / n) * 0.99) };
}

export function petalAt(S: number, n: number, i: number): readonly [number, number] {
  const a = (i / n) * Math.PI * 2;
  const { d } = wheelSize(S, n);
  return [Math.sin(a) * d, -Math.cos(a) * d];
}

/** The flower around 0,0. `letters` are in their order around it. */
export function flower(S: number, letters: readonly string[], f: Flower): string {
  const n = letters.length;
  const { d, r } = wheelSize(S, n);
  const defs = `<defs>
    <radialGradient id="petal" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${S / 2}"><stop offset="0.2" stop-color="${f.deep}"/><stop offset="0.75" stop-color="${f.light}"/></radialGradient>
    <radialGradient id="lit" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${S / 2}"><stop offset="0.2" stop-color="${color.glowLow}"/><stop offset="0.8" stop-color="${color.glowTop}"/></radialGradient>
  </defs>`;
  const turns = Array.from({ length: n }, (_, i) => (i * 360) / n);
  const leaves = [118, 150, 210, 242].map((a) => leaf(0, 0, a - 90, S * (a === 150 || a === 210 ? 0.57 : 0.61)));
  // A ring of small darker petals behind. They must not look like petals that miss a letter.
  const small = n < 5 ? n * 3 : n * 2;
  const under = Array.from(
    { length: small },
    (_, i) =>
      `<path transform="rotate(${((i + 0.5) * 360) / small})" d="${petalPath(d * 0.98, Math.min(r * 0.5, S * 0.07))}" fill="${mix(f.deep, color.night, 0.32)}"/>`,
  );
  const petals = turns.map((t, i) => {
    const [x, y] = petalAt(S, n, i);
    return `<g class="petal" data-i="${i}">
      <path transform="translate(0 ${Math.max(4, S * 0.018)}) rotate(${t})" d="${petalPath(d, r)}" fill="${mix(f.deep, color.night, 0.45)}"/>
      <path class="face" transform="rotate(${t})" d="${petalPath(d, r)}"/>
      <ellipse class="shine" cx="${x - r * 0.42}" cy="${y - r * 0.56}" rx="${r * 0.24}" ry="${r * 0.13}" transform="rotate(-32 ${x - r * 0.42} ${y - r * 0.56})"/>
    </g>`;
  });
  const hub = S * 0.138;
  const seeds = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.4;
    const far = hub * 0.19 * Math.sqrt(i);
    return `<circle cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" r="${hub * 0.085}"/>`;
  });
  const names = letters.map((ch, i) => {
    const [x, y] = petalAt(S, n, i);
    return `<g class="name" data-i="${i}" transform="translate(${x} ${y})"><g class="move"><circle class="seat" r="${r * 0.7}"/><text y="${r * 0.39}" font-size="${r * 1.12}">${ch}</text></g></g>`;
  });
  return `${defs}${leaves.join('')}${under.join('')}${petals.join('')}
    <circle class="hub-foot" r="${hub}" cy="${Math.max(4, S * 0.016)}"/><circle class="hub" r="${hub}"/><g class="seeds">${seeds.join('')}</g>
    <g id="vine"></g>
    <g id="ready"><circle r="${hub}" cy="4" class="ready-foot"/><circle r="${hub}" class="ready-face"/><path class="tick-mark" d="M${-hub * 0.45} ${hub * 0.02}l${hub * 0.3} ${hub * 0.32}l${hub * 0.6} ${-hub * 0.64}" stroke-width="${Math.max(4, hub * 0.2)}"/></g>
    ${names.join('')}`;
}

/** The glowing vine through the picked petals, with a small leaf on each stretch. */
export function vine(points: readonly (readonly [number, number])[], size: number): string {
  if (points.length < 2) return '';
  let path = '';
  const leaves: string[] = [];
  points.forEach(([x, y], i) => {
    const before = points[i - 1];
    if (!before) {
      path = `M${x} ${y}`;
      return;
    }
    const [px, py] = before;
    const bow = i % 2 ? 0.1 : -0.1;
    const mx = (px + x) / 2 - (y - py) * bow;
    const my = (py + y) / 2 + (x - px) * bow;
    path += `Q${mx} ${my} ${x} ${y}`;
    const along = (Math.atan2(y - py, x - px) * 180) / Math.PI;
    // Halfway along the curve.
    const lx = (px + 2 * mx + x) / 4;
    const ly = (py + 2 * my + y) / 4;
    leaves.push(
      `<path class="vine-leaf" transform="translate(${lx} ${ly}) rotate(${along + (i % 2 ? -55 : 55)})" d="M0 0C${size * 0.3} ${-size * 0.45} ${size * 0.8} ${-size * 0.35} ${size} 0C${size * 0.8} ${size * 0.35} ${size * 0.3} ${size * 0.45} 0 0Z"/>`,
    );
  });
  const w = Math.max(6, size * 0.5);
  return `<path class="vine-glow" d="${path}" stroke-width="${w * 2.6}"/><path class="vine-edge" d="${path}" stroke-width="${w + 4}"/><path class="vine-line" d="${path}" stroke-width="${w}"/><path class="vine-core" d="${path}" stroke-width="${w * 0.3}"/>${leaves.join('')}`;
}

/** A cream letter tile centered on 0,0 in a square of size c. */
export function tile(c: number, ch: string): string {
  const s = c - Math.max(2, c * 0.08);
  const foot = Math.max(2, c * 0.09);
  return `<rect class="tile-foot" x="${-s / 2}" y="${-s / 2 + foot * 0.5}" width="${s}" height="${s - foot * 0.5}" rx="${s * 0.26}"/><rect class="tile" x="${-s / 2}" y="${-s / 2 - foot * 0.3}" width="${s}" height="${s - foot * 0.5}" rx="${s * 0.26}"/><path class="tile-edge" d="M${-s * 0.24} ${-s / 2 - foot * 0.3 + 1.5}H${s * 0.24}"/><text class="ink" y="${c * 0.21 - foot * 0.35}" font-size="${Math.max(12, c * 0.66)}">${ch}</text>`;
}

/** A square opened by a hint or the bees: a letter that has only sprouted. */
export function sprout(c: number, ch: string): string {
  return `${leaf(-c * 0.08, -c * 0.16, -150, c * 0.3)}${leaf(c * 0.08, -c * 0.16, -30, c * 0.3)}<text class="sprout" y="${c * 0.28}" font-size="${Math.max(12, c * 0.58)}">${ch}</text>`;
}

/** A sunk soil square. */
export function soil(c: number): string {
  const s = c - Math.max(2, c * 0.08);
  return `<rect class="soil-lip" x="${-s / 2}" y="${-s / 2 + 1.5}" width="${s}" height="${s}" rx="${s * 0.26}"/><rect class="soil" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.26}"/><ellipse class="pit" cy="${s * 0.14}" rx="${s * 0.14}" ry="${s * 0.09}"/>`;
}

export function chosen(c: number): string {
  const s = c - 2;
  return `<rect class="chosen" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.26}"/>`;
}

/** A round bright bee around 0,0, about 2.6r wide. */
export function bee(r: number): string {
  const wing = (x: number, turn: number): string =>
    `<ellipse class="wing" cx="${x}" cy="${-r * 0.85}" rx="${r * 0.48}" ry="${r * 0.68}" transform="rotate(${turn} ${x} ${-r * 0.85})"/>`;
  const band = (x: number): string =>
    `<path class="band" stroke-width="${r * 0.3}" d="M${x} ${-Math.sqrt(r * r - x * x) * 0.88}Q${x - r * 0.18} 0 ${x} ${Math.sqrt(r * r - x * x) * 0.88}"/>`;
  return `${wing(-r * 0.45, -28)}${wing(r * 0.25, 22)}<ellipse class="bee" rx="${r * 1.14}" ry="${r * 0.94}"/>${band(-r * 0.62)}${band(-r * 0.14)}<circle class="eye" cx="${r * 0.36}" cy="${-r * 0.2}" r="${r * 0.17}"/><circle class="eye" cx="${r * 0.76}" cy="${-r * 0.2}" r="${r * 0.14}"/><path class="smile" stroke-width="${r * 0.13}" d="M${r * 0.38} ${r * 0.22}q${r * 0.2} ${r * 0.22} ${r * 0.42} ${-r * 0.02}"/><circle class="gloss" cx="${-r * 0.4}" cy="${-r * 0.5}" r="${r * 0.16}"/>`;
}

/** Three round honey cells, the filled ones with a bee. Offsets from the first. */
export function combPlace(i: number, h: number): readonly [number, number] {
  return [[-h, 0] as const, [h, 0] as const, [0, h * 1.72] as const][i] ?? [0, 0];
}

export function comb(h: number, bees: number): string {
  const hexagon = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return `${Math.sin(a) * h * 0.93} ${Math.cos(a) * h * 0.93}`;
  }).join('L');
  return [0, 1, 2]
    .map((i) => {
      const [x, y] = combPlace(i, h);
      const full = i < bees;
      return `<g transform="translate(${x} ${y})"><path class="cell${full ? ' full' : ''}" d="M${hexagon}Z"/>${full ? `<g>${bee(h * 0.68)}</g>` : ''}</g>`;
    })
    .join('');
}

/** The word so far, on a paper label. */
export function label(word: string, x: number, y: number): string {
  const w = Math.max(80, word.length * 23 + 30);
  const rect = (look: string, dy: number): string =>
    `<rect class="${look}" x="${-w / 2}" y="${-19 + dy}" width="${w}" height="38" rx="13"/>`;
  return `<g transform="translate(${x} ${y})"><g class="paper">${rect('tag-foot', 4)}${rect('tag-face', 0)}<text class="tag-text" y="10" font-size="28" letter-spacing="3" x="1.5">${word}</text></g></g>`;
}
