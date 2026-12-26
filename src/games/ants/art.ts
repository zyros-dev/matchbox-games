/**
 * Drawings for Ant colony. Each thing is drawn in a box from -50 to 50 with the light from above. Ants face right.
 */
import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';

const RED = LIQUIDS[0].hex;
const YELLOW = LIQUIDS[2].hex;
const GREEN = LIQUIDS[3].hex;
const TEAL = LIQUIDS[7].hex;
const INK = mix(color.night, color.shadow, 0.4);

export const EARTH = {
  top: mix(color.plum, color.woodLow, 0.1),
  low: mix(color.plumLow, color.shadow, 0.12),
  clod: mix(color.plum, color.wood, 0.45),
  clodLow: mix(color.plum, color.plumLow, 0.55),
  grit: mix(color.wood, color.woodLight, 0.3),
  hollow: mix(color.shadow, color.woodLow, 0.45),
  lip: mix(color.wood, color.woodLight, 0.25),
} as const;

/** Bits that fly when earth is dug. */
export const CRUMBS = [EARTH.lip, EARTH.clod, EARTH.grit, color.stickLow] as const;

const shine = (x: number, y: number, rx: number, ry: number, turn = -30): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="#fff" opacity=".55"/>`;

interface AntLook {
  readonly body: string;
  /** A light edge, so the ant stands out on dark earth. */
  readonly rim: string;
  readonly eye?: string;
}

export const WORKER: AntLook = { body: INK, rim: color.woodLight };
const RIVAL: AntLook = { body: RED, rim: color.cream, eye: color.cream };
const SOLDIER: AntLook = { body: mix(TEAL, color.night, 0.55), rim: color.cream };

/** An ant with a clear head, two feelers and six legs. The two halves of the legs move in turn when it walks. */
export function ant(look: AntLook = WORKER, jaws = false): string {
  const legs = [
    ['M6 0L14-16 24-22', 'M-4 0L-20 16-30 19', 'M1 0L-2 18-10 26'],
    ['M6 0L14 16 24 22', 'M-4 0L-20-16-30-19', 'M1 0L-2-18-10-26'],
  ];
  const head = jaws ? 14 : 11.5;
  const feelers = `M26-6L34-17 43-17M26 6L34 17 43 17`;
  const bite = jaws ? 'M31-8Q47-12 45 0M31 8Q47 12 45 0' : '';
  const shapes = (grow: number, paint: string): string =>
    `<g fill="${paint}" stroke="${paint}" stroke-width="${grow}"><ellipse cx="-21" rx="15" ry="11.5"/><ellipse cx="0" rx="9" ry="7"/><circle cx="19" r="${head}"/></g>`;
  const lines = (width: number, paint: string, d: string): string =>
    `<path d="${d}" fill="none" stroke="${paint}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (
    legs
      .map(
        (side, k) =>
          `<g class="legs l${k}">${lines(9, look.rim, side.join(''))}${lines(5, look.body, side.join(''))}</g>`,
      )
      .join('') +
    lines(8, look.rim, feelers) +
    (jaws ? lines(11, look.body, bite) + lines(5, color.cream, bite) : '') +
    lines(4, look.body, feelers) +
    shapes(6, look.rim) +
    shapes(0, look.body) +
    `<circle cx="24" cy="-5" r="3.6" fill="${look.eye ?? color.cream}"/><circle cx="24" cy="5" r="3.6" fill="${look.eye ?? color.cream}"/>` +
    shine(-24, -5, 7, 3.2, -10)
  );
}

export const rival = (): string => ant(RIVAL);
export const soldier = (): string => ant(SOLDIER, true);

const berry = (): string =>
  `<path d="M0 36C-24 26-36 2-30-12-23-25-8-19 0-15 8-19 23-25 30-12 36 2 24 26 0 36Z" fill="${RED}"/><path d="M0 36C24 26 36 2 30-12 24 12 14 26 0 36Z" fill="${mix(RED, color.night, 0.35)}"/><path d="M-22-17L-8-23-5-37 3-25 18-31 14-17 24-11 8-12 0-7-8-12Z" fill="${GREEN}"/><g fill="${color.cream}"><circle cx="-16" cy="0" r="2.8"/><circle cx="0" cy="5" r="2.8"/><circle cx="15" cy="-1" r="2.8"/><circle cx="-8" cy="17" r="2.8"/><circle cx="8" cy="18" r="2.8"/></g>${shine(-18, -10, 8, 5)}`;

const leaf = (): string =>
  `<path d="M-32 24C-36-14-4-36 34-32 36 8 8 36-32 24Z" fill="${GREEN}"/><path d="M34-32C36 8 8 36-32 24Z" fill="${mix(GREEN, color.night, 0.3)}"/><path d="M-36 30Q-6 6 20-18M-14 11V-9M1-2V-19M-8 8H12M6-6H20" fill="none" stroke="${mix(GREEN, color.cream, 0.65)}" stroke-width="4" stroke-linecap="round"/>${shine(-15, -12, 9, 5, -40)}`;

const seed = (): string =>
  `<g transform="rotate(35)"><path d="M0-38C20-22 27 2 21 20 14 37-14 37-21 20-27 2-20-22 0-38Z" fill="${color.label}"/><path d="M0-38C20-22 27 2 21 20 16 33 6 34 0 34 14 8 12-18 0-38Z" fill="${mix(color.label, color.stickLow, 0.6)}"/><path d="M-6-24Q-16 0-10 26M7-18Q14 4 8 27" fill="none" stroke="${color.woodLow}" stroke-width="6" stroke-linecap="round"/></g>${shine(-10, -12, 5, 8, 35)}`;

const crumb = (): string =>
  `<path d="M-35 8L-28-20-8-31 14-27 34-11 32 17 11 32-17 28Z" fill="${mix(YELLOW, color.stickLow, 0.35)}"/><path d="M-17 28L-5 13 20 6 34-11 32 17 11 32Z" fill="${color.stickLow}"/><path d="M-28-20L-8-31 14-27 34-11 14-6-10-10Z" fill="${mix(YELLOW, color.cream, 0.45)}"/><g fill="${mix(color.stickLow, color.woodLow, 0.35)}"><ellipse cx="-19" cy="4" rx="5" ry="4"/><circle cx="-2" cy="1" r="3.5"/><ellipse cx="16" cy="19" rx="5" ry="4"/><circle cx="-6" cy="-19" r="3.5"/></g>${shine(10, -18, 9, 4, 20)}`;

const mushroom = (): string =>
  `<path d="M-13-4H13L17 29Q0 39-17 29Z" fill="${color.cream}"/><path d="M3-4H13L17 29Q11 34 3 34Z" fill="${mix(color.cream, color.stickLow, 0.4)}"/><path d="M-37 2Q-34-35 0-35 34-35 37 2 0 13-37 2Z" fill="${LIQUIDS[5].hex}"/><path d="M37 2Q34-27 10-33 22-12 13 7 26 6 37 2Z" fill="${mix(LIQUIDS[5].hex, color.night, 0.3)}"/><g fill="${color.cream}"><circle cx="-19" cy="-11" r="6.5"/><circle cx="3" cy="-21" r="5.5"/><circle cx="17" cy="-7" r="5"/></g>`;

const blueberry = (): string =>
  `<circle cy="2" r="32" fill="${LIQUIDS[1].hex}"/><path d="M17-25A32 32 0 01-20 27 36 36 0 0017-25Z" fill="${mix(LIQUIDS[1].hex, color.night, 0.35)}"/><path d="M-9-19l5 7 7-7 2 10 9 1-7 7 4 7-10-2-5 7-5-8-9-1 6-7Z" fill="${mix(LIQUIDS[1].hex, color.night, 0.6)}"/>${shine(-17, -10, 8, 5)}`;

export const FOODS = [berry, leaf, seed, crumb, mushroom, blueberry] as const;
/** What a worker carries home from each kind of food. */
export const LOADS = [
  RED,
  GREEN,
  color.label,
  mix(YELLOW, color.stickLow, 0.35),
  LIQUIDS[5].hex,
  LIQUIDS[1].hex,
] as const;

const DROP = 'M0-38C16-16 30-2 30 12A30 30 0 01-30 12C-30-2-16-16 0-38Z';
export const honey = (): string =>
  `<path d="${DROP}" fill="${YELLOW}"/><path d="M14-16C24-2 30 4 30 12A30 30 0 01-18 36C8 34 22 14 14-16Z" fill="${mix(YELLOW, LIQUIDS[5].hex, 0.6)}"/><path d="M-18 13Q-18 0-8-12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`;

const STONES = [
  'M-41 14C-44-12-28-36-4-38 22-40 42-20 42 6 43 28 26 36 0 36-22 36-39 32-41 14Z',
  'M-40-2C-38-26-18-37 8-35 32-33 44-14 40 10 37 30 18 37-8 36-32 35-42 18-40-2Z',
  'M-42 8C-42-14-30-30-12-33 4-42 36-30 40-6 46 18 34 35 6 36-24 38-42 28-42 8Z',
] as const;
const STONE = mix(color.dim, color.plumLow, 0.32);

export function stone(shape: number): string {
  const d = at(STONES, shape % STONES.length);
  return `<path d="${d}" fill="${INK}" opacity=".5" transform="translate(0 9)"/><path d="${d}" fill="${mix(STONE, color.night, 0.45)}" transform="translate(0 4)"/><path d="${d}" fill="${STONE}"/><path d="${d}" fill="${mix(STONE, color.cream, 0.28)}" transform="translate(-3 -9) scale(.76)"/>${shine(-16, -21, 11, 5.5, -22)}`;
}

const CLAY = mix(LIQUIDS[6].hex, color.dim, 0.72);

/** Hard clay: a slab with a paper tag that says it takes two digs. */
export const clay = (): string =>
  `<rect x="-45" y="-41" width="90" height="87" rx="22" fill="${mix(CLAY, color.night, 0.5)}"/><rect x="-45" y="-45" width="90" height="84" rx="22" fill="${CLAY}"/><path d="M-32-33Q0-40 30-33M-40 17L-20 6-24-8M40-6L24 0" fill="none" stroke="${mix(CLAY, color.cream, 0.45)}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cy="2" r="21" fill="${color.label}"/><text y="14" text-anchor="middle" font-size="35" font-weight="900" fill="${color.glowInk}">2</text>`;

/** The queen's little crown on the ant that stays at home. */
export const queen = (): string =>
  `<g transform="translate(-4 4) scale(.82)">${ant()}</g><path d="M2-12L4-34 12-23 20-36 27-22 35-30 33-10Z" fill="${YELLOW}" stroke="${color.glowEdge}" stroke-width="4" stroke-linejoin="round"/>`;

export const bits = { RED, YELLOW, INK, TEAL } as const;
