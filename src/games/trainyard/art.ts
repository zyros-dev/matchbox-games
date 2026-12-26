/** The drawings: a wooden toy railway, as SVG strings. */
import { color, LIQUIDS, type Mark } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import type { Layout } from './layout.ts';
import { bolted, flips, type Switch } from './rules.ts';

export interface Paint {
  readonly name: string;
  readonly hex: string;
  readonly mark: Mark;
}

/** The level letters. The old black is purple here: black cannot be seen on a plum floor. */
const PAINT: Readonly<Record<string, Paint>> = {
  r: at(LIQUIDS, 0),
  b: at(LIQUIDS, 1),
  y: at(LIQUIDS, 2),
  g: at(LIQUIDS, 3),
  k: at(LIQUIDS, 6),
};

export function paint(letter: string): Paint {
  const found = PAINT[letter];
  if (!found) throw new Error(`No color ${letter}`);
  return found;
}

const f1 = (n: number): number => Math.round(n * 10) / 10;
const light = (hex: string, by: number): string => mix(hex, '#ffffff', by);
const dark = (hex: string, by: number): string => mix(hex, color.night, by);

const BRASS = mix(color.glow, color.stickLow, 0.5);
const BEECH = mix(color.stick, color.wood, 0.14);
const BEECH_LOW = mix(color.stickLow, color.wood, 0.35);
const GROOVE = mix(color.stickLow, color.wood, 0.25);
const STEEL = mix(color.dim, color.night, 0.22);

const vertical = (id: string, top: string, low: string): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient>`;

export function defs(): string {
  const paints = Object.entries(PAINT).map(([k, p]) => vertical(`ty-${k}`, light(p.hex, 0.2), dark(p.hex, 0.08)));
  return `<defs>${paints.join('')}${vertical('ty-brass', light(BRASS, 0.35), dark(BRASS, 0.1))}${vertical('ty-steel', light(STEEL, 0.25), dark(STEEL, 0.15))}${vertical('ty-enamel', color.plumLow, color.night)}${vertical('ty-wall', light(color.wood, 0.08), dark(color.wood, 0.35))}${vertical('ty-floor', color.plum, color.plumLow)}<radialGradient id="ty-warm"><stop offset="0" stop-color="${color.glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${color.glow}" stop-opacity="0"/></radialGradient></defs>`;
}

/** The shape on a roof or a sign, about `2r` across, around 0,0. */
export function mark(kind: Mark, r: number, fill: string): string {
  const d = (path: string): string => `<path d="${path}" transform="scale(${f1(r)})" fill="${fill}"/>`;
  switch (kind) {
    case 'triangle':
      return d('M0-1.05L1.08.82H-1.08Z');
    case 'square':
      return d('M-.84-.84H.84V.84H-.84Z');
    case 'diamond':
      return d('M0-1.2L.98 0 0 1.2-.98 0Z');
    case 'ring':
      return `<circle r="${f1(r * 0.72)}" fill="none" stroke="${fill}" stroke-width="${f1(r * 0.55)}"/>`;
    case 'circle':
    case 'bar':
    case 'cross':
    case 'drop':
    case 'moon':
    case 'star':
      return `<circle r="${f1(r * 0.98)}" fill="${fill}"/>`;
  }
}

/** A soft play mat under the railway, so it stands on something. */
export function floor(w: number, h: number): string {
  const rect = (y: number, fill: string, more = ''): string =>
    `<rect x="3" y="${y}" width="${w - 6}" height="${h - 9}" rx="26" fill="${fill}" ${more}/>`;
  return `${rect(8, color.plumEdge, 'opacity="0.7"')}${rect(2, 'url(#ty-floor)', 'opacity="0.6"')}<rect x="10" y="9" width="${w - 20}" height="${h - 23}" rx="20" fill="none" stroke="${color.line}" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round"/>`;
}

/** Thick wooden rails with two grooves. `all` is every piece of track as one path. */
export function track(all: string, unit: number): string {
  const w = Math.max(13, unit * 0.37);
  const line = (stroke: string, width: number, more = ''): string =>
    `<path d="${all}" fill="none" stroke="${stroke}" stroke-width="${f1(width)}" stroke-linejoin="round" ${more}/>`;
  return (
    line('rgb(10 2 14 / 0.45)', w + 3, 'transform="translate(0 7)"') +
    line(BEECH_LOW, w, 'transform="translate(0 4)"') +
    line(light(BEECH, 0.25), w) +
    line(BEECH, w, 'transform="translate(0 1.2)"') +
    line(GROOVE, w * 0.66) +
    line(BEECH, w * 0.4)
  );
}

/** A rod that joins two switches. */
export function rod(x1: number, y1: number, x2: number, y2: number, unit: number): string {
  const line = (stroke: string, width: number, dy: number): string =>
    `<path d="M${x1} ${f1(y1 + dy)}L${x2} ${f1(y2 + dy)}" stroke="${stroke}" stroke-width="${f1(width)}" stroke-linecap="round"/>`;
  return (
    line('rgb(10 2 14 / 0.45)', unit * 0.17, 5) +
    line(dark(STEEL, 0.25), unit * 0.17, 1) +
    line(light(STEEL, 0.35), unit * 0.07, -1)
  );
}

/**
 * A switch: a square brass plate stays as set, a round dark disc in a brass rim turns itself after each carriage, a
 * steel one is bolted. The lever inside `.arm` points the way carriages go.
 */
export function switchArt(s: Switch, angles: readonly number[], unit: number): string {
  const r = Math.max(11, unit * 0.39);
  const round = flips(s);
  const iron = bolted(s);
  const rim = iron ? 'url(#ty-steel)' : 'url(#ty-brass)';
  const foot = iron ? dark(STEEL, 0.4) : dark(BRASS, 0.4);
  const shape = (dy: number, fill: string, grow = 0, more = ''): string =>
    round
      ? `<circle cy="${f1(dy)}" r="${f1(r * 1.04 + grow)}" fill="${fill}" ${more}/>`
      : `<rect x="${f1(-r * 0.93 - grow)}" y="${f1(dy - r * 0.93 - grow)}" width="${f1(1.86 * r + 2 * grow)}" height="${f1(1.86 * r + 2 * grow)}" rx="${f1(r * 0.3 + grow)}" fill="${fill}" ${more}/>`;
  const ink = round ? light(iron ? STEEL : BRASS, 0.45) : color.glowInk;
  let face = '';
  if (round) {
    // Two curved arrows round the lever: this one turns by itself.
    const arc = `<path d="M${f1(-r * 0.74)} ${f1(-r * 0.2)}A${f1(r * 0.77)} ${f1(r * 0.77)} 0 0 1 ${f1(r * 0.28)} ${f1(-r * 0.72)}" fill="none" stroke="${ink}" stroke-width="${f1(r * 0.11)}" stroke-linecap="round"/><path d="M${f1(r * 0.6)} ${f1(-r * 0.54)}L${f1(r * 0.2)} ${f1(-r * 0.94)}L${f1(r * 0.14)} ${f1(-r * 0.5)}Z" fill="${ink}"/>`;
    face = `<circle r="${f1(r * 0.86)}" fill="${iron ? dark(STEEL, 0.5) : 'url(#ty-enamel)'}"/>${arc}<g transform="rotate(180)">${arc}</g>`;
  }
  const bolts = iron
    ? [45, 135, 225, 315]
        .map((d) => {
          const k = (round ? 0.95 : 1.02) * r;
          return `<circle cx="${f1(Math.cos(d / 57.3) * k)}" cy="${f1(Math.sin(d / 57.3) * k)}" r="${f1(r * 0.15)}" fill="${color.night}" stroke="${color.cream}" stroke-width="1"/>`;
        })
        .join('')
    : '';
  const stops = angles
    .map(
      (a) =>
        `<circle cx="${f1(r * (round ? 0.95 : 0.72))}" r="${f1(r * 0.09)}" fill="${round ? color.night : color.glowInk}" opacity="0.7" transform="rotate(${a})"/>`,
    )
    .join('');
  const lever = round ? light(iron ? STEEL : BRASS, 0.3) : color.glowInk;
  const arrow = `M${f1(-r * 0.34)} ${f1(-r * 0.11)}H${f1(r * 0.24)}V${f1(-r * 0.4)}L${f1(r * 0.82)} 0L${f1(r * 0.24)} ${f1(r * 0.4)}V${f1(r * 0.11)}H${f1(-r * 0.34)}Z`;
  return (
    shape(7, 'rgb(10 2 14 / 0.45)', 1.5) +
    shape(4, foot, 1) +
    shape(0, rim, 1, `stroke="${light(iron ? STEEL : BRASS, 0.55)}" stroke-width="1"`) +
    face +
    stops +
    bolts +
    `<g class="arm"><g transform="scale(${round ? 0.72 : 1})"><path d="${arrow}" fill="${lever}" stroke="${lever}" stroke-width="2" stroke-linejoin="round"/><circle cx="${f1(-r * 0.34)}" r="${f1(r * 0.21)}" fill="${lever}"/><circle cx="${f1(-r * 0.4)}" cy="${f1(-r * 0.07)}" r="${f1(r * 0.07)}" fill="#fff" opacity="0.7"/></g></g>` +
    ring(round, r * 1.3, unit)
  );
}

/** The mark around a switch or carriage that is hinted, picked or wrong. */
function ring(round: boolean, r: number, unit: number, w = 2 * r, h = 2 * r): string {
  const sw = f1(Math.max(3, unit * 0.075));
  return round
    ? `<circle class="ring" r="${f1(r)}" stroke-width="${sw}"/>`
    : `<rect class="ring" x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(Math.min(w, h) * 0.3)}" stroke-width="${sw}"/>`;
}

type CarPlace = Pick<Layout, 'wide' | 'unit' | 'gapCar'>;

export interface CarSize {
  readonly length: number;
  readonly breadth: number;
}

export const carSize = (g: CarPlace): CarSize => ({ length: g.gapCar * 0.9, breadth: g.unit * 0.58 });

/**
 * A toy carriage from above. `.body` turns with the track, `.roof` leans in bends, `.face` stays upright.
 */
export function carArt(letter: string, g: CarPlace): string {
  const p = paint(letter);
  const { length: L, breadth: B } = carSize(g);
  const x = -L / 2;
  const wheels = [-0.27, 0.27]
    .flatMap((v) => [-1, 1].map((side) => [v * L, (side * B) / 2] as const))
    .map(
      ([wx, wy]) =>
        `<rect x="${f1(wx - L * 0.14)}" y="${f1(wy - B * 0.09)}" width="${f1(L * 0.28)}" height="${f1(B * 0.18)}" rx="${f1(B * 0.08)}" fill="${color.night}" stroke="${BEECH}" stroke-width="1.2"/>`,
    )
    .join('');
  const box = (y: number, h: number, fill: string, grow = 0): string =>
    `<rect x="${f1(x - grow)}" y="${f1(y - grow)}" width="${f1(L + 2 * grow)}" height="${f1(h + 2 * grow)}" rx="${f1(Math.min(L, B) * 0.3)}" fill="${fill}"/>`;
  const h = B * 0.84;
  const r = Math.min(B, L) * 0.3;
  return (
    `<g class="body"><g transform="translate(0 6)">${box(-h / 2, h, 'rgb(10 2 14 / 0.45)', 1)}</g>${wheels}${box(-h / 2 + 3, h, dark(p.hex, 0.45))}` +
    `<g class="roof">${box(-h / 2 - 1, h, `url(#ty-${letter})`)}<rect x="${f1(x + L * 0.13)}" y="${f1(-h / 2 + 1.5)}" width="${f1(L * 0.74)}" height="${f1(Math.max(2, B * 0.07))}" rx="2" fill="#fff" opacity="0.45"/>` +
    `</g></g><g class="face"><circle cy="-1" r="${f1(r * 1.25)}" fill="${color.label}"/><g transform="translate(0 -1)">${mark(p.mark, r * 0.8, dark(p.hex, letter === 'y' ? 0.3 : 0.1))}</g></g>` +
    ring(false, 0, g.unit, g.wide ? B + 8 : L + 6, g.wide ? L + 6 : B + 8)
  );
}

/**
 * A little house: a gabled roof in the station color with its shape on a sign, and one window for each carriage due
 * here. `w` and `h` are its size, around the point where its track ends.
 */
export function stationArt(letter: string, need: number, w: number, h: number): string {
  const p = paint(letter);
  const top = -h * 0.34;
  const eaves = top + h * 0.5;
  const low = top + h;
  const wall = w * 0.84;
  const cols = Math.min(need, 3);
  const rows = Math.ceil(need / 3);
  const pane = Math.min((wall * 0.82) / cols, ((low - eaves) * 0.88) / rows);
  const windows = Array.from({ length: need }, (_, i) => {
    const row = Math.floor(i / 3);
    const inRow = row === rows - 1 ? need - row * 3 : 3;
    const cx = ((i % 3) - (inRow - 1) / 2) * pane;
    const cy = (eaves + low) / 2 + (row - (rows - 1) / 2) * pane;
    const a = pane * 0.72;
    return `<g class="lamp" transform="translate(${f1(cx)} ${f1(cy)})"><circle class="halo" r="${f1(pane)}" fill="url(#ty-warm)"/><rect class="pane" x="${f1(-a / 2)}" y="${f1(-a / 2)}" width="${f1(a)}" height="${f1(a)}" rx="${f1(a * 0.25)}"/><path d="M0 ${f1(-a / 2)}V${f1(a / 2)}" stroke="${color.woodLow}" stroke-width="1.5"/></g>`;
  }).join('');
  const roof = (dy: number, fill: string): string =>
    `<path d="M${f1(-w / 2)} ${f1(eaves + dy)}L${f1(-w * 0.2)} ${f1(top + dy)}H${f1(w * 0.2)}L${f1(w / 2)} ${f1(eaves + dy)}Z" fill="${fill}" stroke="${fill}" stroke-width="6" stroke-linejoin="round"/>`;
  const sign = Math.min(w * 0.22, h * 0.21);
  return (
    `<ellipse cy="${f1(low + 3)}" rx="${f1(w * 0.54)}" ry="${f1(h * 0.1)}" fill="rgb(10 2 14 / 0.45)"/>` +
    `<rect x="${f1(-wall / 2)}" y="${f1(eaves - 4)}" width="${f1(wall)}" height="${f1(low - eaves + 4)}" rx="${f1(w * 0.07)}" fill="url(#ty-wall)"/>` +
    roof(4, dark(p.hex, 0.45)) +
    roof(0, `url(#ty-${letter})`) +
    `<path d="M${f1(-w * 0.18)} ${f1(top - 1)}H${f1(w * 0.18)}" stroke="#fff" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>` +
    (windows ||
      `<path d="M${f1(-wall * 0.14)} ${f1(low)}V${f1(eaves + (low - eaves) * 0.42)}a${f1(wall * 0.14)} ${f1(wall * 0.14)} 0 0 1 ${f1(wall * 0.28)} 0V${f1(low)}Z" fill="${color.woodLow}"/>`) +
    `<g transform="translate(0 ${f1((top + eaves) / 2 + 1)})"><circle r="${f1(sign * 1.25)}" fill="${color.label}"/>${mark(p.mark, sign * 0.82, dark(p.hex, letter === 'y' ? 0.3 : 0.1))}</g>`
  );
}

/** A small drawing for a rule card. */
export function card(inner: string): string {
  return `<svg viewBox="-110 -50 220 100" aria-hidden="true">${defs()}${inner}</svg>`;
}

export const stand = (x: number, y: number, inner: string): string =>
  `<g transform="translate(${x} ${y})">${inner}</g>`;
