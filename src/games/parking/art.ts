/** The drawings, as SVG strings. One cell of the lot is 100 units. */
import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import type { Car, Gate, Level } from './rules.ts';

/** How thick the wall is, and the width of the whole drawing. */
export const WALL = 44;
export const TOTAL = 600 + 2 * WALL;

export type Body = 'car' | 'van' | 'pickup' | 'jeep' | 'truck' | 'bus' | 'taxi';

const liquid = (name: (typeof LIQUIDS)[number]['name']): { name: string; hex: string } => {
  const found = LIQUIDS.find((l) => l.name === name);
  return { name: found?.name ?? name, hex: found?.hex ?? color.cream };
};
/** No yellow and no orange: amber means taxi. */
export const PAINTS = (['red', 'blue', 'green', 'pink', 'purple', 'teal', 'cream'] as const).map(liquid);
export const TAXI = { name: 'taxi', hex: color.glow };

const GLASS = '#2a1238';
const TYRE = '#1b0920';

const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x: number, y: number, r: number, fill: string, more = ''): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;

/** Gradients used by all drawings. They live in the ground of the lot. */
export const DEFS = `<defs>
<linearGradient id="pj-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${color.deep}" stop-opacity=".28"/></linearGradient>
<linearGradient id="pj-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color.plum}"/><stop offset="1" stop-color="${color.plumLow}"/></linearGradient>
<linearGradient id="pj-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3cf" stop-opacity=".75"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient>
<radialGradient id="pj-pool"><stop offset="0" stop-color="#ffb46a" stop-opacity=".16"/><stop offset="1" stop-color="#ffb46a" stop-opacity="0"/></radialGradient>
<radialGradient id="pj-halo"><stop offset="0" stop-color="${color.glowTop}" stop-opacity=".6"/><stop offset="1" stop-color="${color.glowTop}" stop-opacity="0"/></radialGradient>
</defs>`;

/** A vehicle seen from above, pointing right, `h` half its length and 38 half its width. */
function details(type: Body, h: number, paint: string): string {
  const low = mix(paint, color.night, 0.3);
  const top = mix(paint, '#ffffff', 0.28);
  const glass = (x: number, w: number, front = true): string =>
    box(x, -28, w, 56, 11, GLASS) +
    (front
      ? box(x + w - 10, -21, 5, 22, 2.5, '#b9c4ff', 'opacity=".7"')
      : box(x + 5, -21, 5, 14, 2.5, '#b9c4ff', 'opacity=".5"'));
  const mirrors = (x: number): string => box(x, -46, 13, 11, 4, low) + box(x, 35, 13, 11, 4, low);
  const lamps =
    box(h - 9, -30, 9, 18, 4, '#fff6cf') +
    box(h - 9, 12, 9, 18, 4, '#fff6cf') +
    box(-h, -29, 7, 16, 3, '#ff5a52') +
    box(-h, 13, 7, 16, 3, '#ff5a52');
  const roof = (x: number, w: number): string =>
    box(x, -28, w, 56, 12, top) + box(x + 7, -20, Math.max(w - 14, 8), 9, 4.5, '#fff', 'opacity=".3"');
  switch (type) {
    case 'car':
      return mirrors(20) + lamps + glass(12, 34) + glass(-58, 24, false) + roof(-40, 56);
    case 'van':
      return (
        mirrors(40) +
        lamps +
        glass(38, 30) +
        roof(-h + 12, h + 28) +
        [-58, -34, -10, 14].map((x) => box(x, -20, 8, 40, 4, low, 'opacity=".55"')).join('')
      );
    case 'pickup':
      return (
        mirrors(30) +
        lamps +
        box(-h + 9, -28, h - 6, 56, 8, mix(paint, color.night, 0.6)) +
        box(-h + 16, -22, 30, 44, 5, color.wood) +
        box(-h + 16, -22, 30, 8, 4, color.woodLight, 'opacity=".8"') +
        box(-h + 24, -4, 14, 8, 3, color.woodLow) +
        box(-h + 51, -16, 20, 32, 5, color.stickLow) +
        box(-h + 51, -16, 20, 7, 3.5, color.stick) +
        glass(30, 28) +
        roof(2, 32) +
        box(-6, -28, 9, 56, 4, GLASS)
      );
    case 'jeep':
      return (
        box(-h - 5, -18, 17, 36, 8, TYRE) +
        dot(-h + 3, 0, 6, color.dim) +
        mirrors(22) +
        box(h - 9, -28, 9, 14, 4, '#fff6cf') +
        box(h - 9, 14, 9, 14, 4, '#fff6cf') +
        glass(20, 22) +
        box(-62, -29, 78, 58, 12, mix(paint, color.night, 0.6)) +
        [-24, 3].map((y) => box(-24, y, 26, 21, 8, color.stickLow) + box(-24, y, 11, 21, 5, color.stick)).join('') +
        box(-50, -32, 11, 64, 5.5, top) +
        box(52, -22, 7, 44, 3.5, low)
      );
    case 'truck': {
      const long = 2 * h - 70;
      return (
        mirrors(h - 40) +
        lamps +
        box(h - 62, -31, 50, 62, 12, top) +
        box(h - 36, -28, 24, 56, 9, GLASS) +
        box(h - 21, -20, 5, 22, 2.5, '#b9c4ff', 'opacity=".7"') +
        box(-h - 1, -39, long, 78, 11, low) +
        box(-h + 7, -31, long - 16, 62, 7, mix(paint, color.night, 0.55)) +
        // Crates in the bed.
        [0, 1, 2]
          .map((k) => {
            const w = (long - 34) / 3;
            const x = -h + 12 + k * (w + 5);
            return (
              box(x, -25, w, 50, 6, color.stickLow) +
              box(x, -25, w, 42, 6, color.stick) +
              box(x + 7, -18, w - 14, 28, 4, color.stickLow, 'opacity=".55"')
            );
          })
          .join('')
      );
    }
    case 'bus':
      return (
        mirrors(h - 34) +
        lamps +
        glass(h - 34, 22) +
        box(-h + 12, -31, 2 * h - 52, 62, 13, top) +
        [0, 1, 2, 3, 4]
          .map((k) => {
            const x = -h + 24 + (k * (2 * h - 66)) / 5;
            return box(x, -36, 28, 11, 4, GLASS) + box(x, 25, 28, 11, 4, GLASS);
          })
          .join('') +
        box(-h + 34, -16, 46, 32, 8, color.cream) +
        box(h - 112, -16, 46, 32, 8, color.cream) +
        [-h + 44, -h + 58, h - 102, h - 88].map((x) => box(x, -10, 7, 20, 3.5, low)).join('')
      );
    case 'taxi': {
      const checks = [-1, 1]
        .map((side) =>
          [0, 1, 2, 3, 4, 5]
            .map((k) => box(-42 + k * 13, side < 0 ? -36 + (k % 2) * 6 : 24 + (k % 2) * 6, 13, 6, 0, color.glowInk))
            .join(''),
        )
        .join('');
      return (
        mirrors(20) + lamps + glass(20, 28) + glass(-62, 20, false) + box(-42, -26, 62, 52, 11, color.glowTop) + checks
      );
    }
  }
}

/**
 * A vehicle in a box that is `len` cells long. `turn` is the way it points: 0 right, 90 down, 180 left, 270 up.
 * The dark foot and the light always face the same way, whatever the turn.
 */
export function vehicle(type: Body, len: number, turn: number, paint: string): string {
  const flat = turn % 180 === 0;
  const L = len * 100;
  const w = flat ? L : 100;
  const hi = flat ? 100 : L;
  const x = flat ? 7 : 12;
  const y = flat ? 9 : 7;
  const bw = flat ? L - 14 : 76;
  const bh = flat ? 75 : L - 20;
  const h = (flat ? bw : bh) / 2;
  const cx = x + bw / 2;
  const cy = y + bh / 2;
  const foot = mix(paint, color.night, 0.5);
  const place = (dy: number, inner: string): string =>
    `<g transform="translate(${cx} ${cy + dy}) rotate(${turn})">${inner}</g>`;
  const wheels = [h - 46, -h + 16].map((wx) => box(wx, -45, 32, 16, 7, TYRE) + box(wx, 29, 32, 16, 7, TYRE)).join('');
  const beam =
    type === 'taxi'
      ? place(
          0,
          [-21, 21]
            .map(
              (wy) =>
                `<path d="M${h - 4} ${wy - 8}L${h + 125} ${wy - 34}V${wy + 34}L${h - 4} ${wy + 8}z" fill="url(#pj-beam)"/>`,
            )
            .join(''),
        ).replace('<g ', '<g class="beam" ')
      : '';
  const sign =
    type === 'taxi'
      ? box(cx - 30, cy - 12, 60, 28, 9, color.glowEdge) +
        box(cx - 30, cy - 16, 60, 27, 9, color.label) +
        `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="20" fill="${color.glowInk}">TAXI</text>`
      : '';
  return `<svg viewBox="0 0 ${w} ${hi}" aria-hidden="true">
${box(x + 3, y + 14, bw - 2, bh - 2, 26, color.shadow, 'opacity=".45"')}
${beam}
${place(5, wheels)}
${place(9, box(-h, -(flat ? bh : bw) / 2, 2 * h, flat ? bh : bw, 25, foot))}
${box(x, y, bw, bh, 25, paint)}
${box(x, y, bw, bh, 25, 'url(#pj-light)')}
${box(x + 16, y + 4, bw - 32, 5, 2.5, '#fff', 'opacity=".45"')}
${place(0, details(type, h, paint))}
${sign}
</svg>`;
}

/** A round planter with a small tree. */
export function planter(x: number, y: number): string {
  const leaf = '#3f7d55';
  const light = '#5ea36a';
  return (
    dot(x + 4, y + 14, 42, color.shadow, 'opacity=".45"') +
    dot(x, y + 7, 41, color.woodLow) +
    dot(x, y, 41, color.wood) +
    dot(x, y, 31, color.woodLow) +
    [
      [-12, -10, 21],
      [13, -8, 19],
      [8, 13, 20],
      [-14, 11, 18],
    ]
      .map(([u = 0, v = 0, r = 0]) => dot(x + u, y + v, r, leaf))
      .join('') +
    dot(x - 3, y - 6, 20, light) +
    dot(x - 9, y - 12, 7, '#9bd08a')
  );
}

const gatePose = (g: Gate): string => {
  const m = g.line * 100 + 50;
  return {
    R: `translate(600 ${m})`,
    L: `translate(0 ${m}) rotate(180)`,
    B: `translate(${m} 600) rotate(90)`,
    T: `translate(${m} 0) rotate(270)`,
  }[g.side];
};

/** The sunken lot with its thick wall, bay lines, gates and trees. */
export function ground(L: Level): string {
  const outer = 600 + 2 * WALL;
  let lines = '';
  for (let a = 1; a < 6; a++)
    for (let b = 0; b <= 6; b++) {
      const from = Math.max(b * 100 - 16, 6);
      const to = Math.min(b * 100 + 16, 594);
      lines += `M${a * 100} ${from}V${to}M${from} ${a * 100}H${to}`;
    }
  const gates = L.gates
    .map(
      (g, k) =>
        `<g transform="${gatePose(g)}">${box(-10, -47, WALL + 14, 94, 6, mix(color.plumEdge, color.deep, 0.4))}<g class="way" id="way${k}">${[
          -10, 8,
        ]
          .map((x) => `<path d="M${x - 30} -20l18 20-18 20" />`)
          .join('')}</g></g>`,
    )
    .join('');
  const lamps = [
    [-WALL / 2, -WALL / 2],
    [600 + WALL / 2, -WALL / 2],
    [-WALL / 2, 600 + WALL / 2],
    [600 + WALL / 2, 600 + WALL / 2],
  ]
    .map(
      ([x = 0, y = 0]) =>
        dot(x, y, 34, 'url(#pj-halo)') +
        dot(x, y + 3, 11, color.plumEdge) +
        dot(x, y, 10, color.glowTop) +
        dot(x - 3, y - 3, 4, '#fff6cf'),
    )
    .join('');
  return (
    DEFS +
    box(-WALL, -WALL + 12, outer, outer, 58, color.shadow, 'opacity=".45"') +
    box(-WALL, -WALL + 8, outer, outer, 58, color.plumEdge) +
    box(-WALL, -WALL, outer, outer, 58, 'url(#pj-wall)') +
    box(-WALL + 14, -WALL + 3, outer - 28, 5, 2.5, '#fff', 'opacity=".3"') +
    box(-9, -12, 618, 621, 30, color.shadow, 'opacity=".6"') +
    box(-6, -3, 612, 609, 27, mix(color.plumEdge, color.plumLow, 0.35)) +
    dot(150, 120, 330, 'url(#pj-pool)') +
    `<path d="${lines}" stroke="${color.cream}" stroke-opacity=".17" stroke-width="7" stroke-linecap="round" fill="none"/>` +
    gates +
    lamps +
    L.walls
      .map((k, n) => `<g id="tree${n}">${planter((k % 6) * 100 + 50, Math.floor(k / 6) * 100 + 46)}</g>`)
      .join('') +
    '<g id="marks"></g>'
  );
}

/** The barrier arms and their lamps, above the vehicles. */
export function barriers(L: Level): string {
  return L.gates
    .map(
      (g, k) =>
        `<g transform="${gatePose(g)}"><g class="gate" id="gate${k}"><g class="arm">${box(15, -42, 18, 92, 9, color.shadow, 'opacity=".4"')}${box(12, -50, 18, 94, 9, color.cream)}${[
          -22, 4, 28,
        ]
          .map((y) => box(12, y, 18, 13, 0, at(PAINTS, 0).hex))
          .join(
            '',
          )}</g>${dot(21, -51, 17, color.plumEdge)}${dot(21, -54, 16, color.plum)}<circle class="halo" cx="21" cy="-55" r="30" fill="url(#pj-halo)"/><circle class="bulb" cx="21" cy="-55" r="8"/></g></g>`,
    )
    .join('');
}

/** A small picture for a rule card. */
export function lessonArt(kind: 'basics' | 'trees' | 'two'): string {
  const put = (x: number, y: number, len: number, type: Body, paint: string, turn = 0): string =>
    vehicle(type, len, turn, paint).replace(
      '<svg ',
      `<svg x="${x}" y="${y}" width="${turn % 180 ? 100 : len * 100}" height="${turn % 180 ? len * 100 : 100}" overflow="visible" `,
    );
  const floor = box(0, 0, 500, 220, 30, mix(color.plumEdge, color.plumLow, 0.35));
  const arrow = `<path d="M405 110h55m-20-22l22 22-22 22" fill="none" stroke="${color.glow}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`;
  const taxi = put(30, 60, 2, 'taxi', TAXI.hex);
  const art = {
    basics: taxi + put(270, 10, 2, 'van', at(PAINTS, 1).hex, 90) + arrow,
    trees: taxi + planter(330, 105) + put(390, 10, 2, 'car', at(PAINTS, 0).hex, 90),
    two: put(20, 10, 2, 'taxi', TAXI.hex) + put(180, 110, 2, 'taxi', TAXI.hex) + arrow,
  }[kind];
  return `<svg viewBox="0 0 500 220">${floor}${art}</svg>`;
}

export const bodyName = (type: Body, paint: string): string => (type === 'taxi' ? 'The taxi' : `${paint} ${type}`);

/** Which drawing each vehicle gets. */
export function bodies(
  L: Level,
  shuffle: <T>(l: readonly T[]) => T[],
): { type: Body; paint: { name: string; hex: string } }[] {
  const paints = shuffle(PAINTS);
  const small = shuffle(['car', 'van', 'pickup', 'jeep'] as const);
  const big = shuffle(['truck', 'bus'] as const);
  let two = 0;
  let three = 0;
  return L.cars.map((c: Car) => {
    const long = c.len === 3;
    const k = long ? three++ : two++;
    if (c.taxi) return { type: 'taxi', paint: TAXI };
    const type: Body = long ? at(big, k % 2) : at(small, (k + 2 * Math.floor(k / 7)) % 4);
    return { type, paint: at(paints, (long ? k * 2 + 3 : k) % paints.length) };
  });
}
