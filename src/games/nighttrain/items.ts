/** The things on the trolley, each in a 48 unit box. Big simple shapes: they must read at 30 px. */
import { color } from '../../theme.ts';
import type { Item } from './night.ts';
import {
  BLUE,
  box,
  BROWN,
  CREAM,
  DARK,
  dot,
  fill,
  GREEN,
  line,
  ORANGE,
  oval,
  PINK,
  PURPLE,
  RED,
  shine,
  TEAL,
  YELLOW,
  type Tones,
} from './paint.ts';

const INK = color.plumEdge;
const GLASS = '#cfe6ff66';
const STEEL = { top: '#f1f0fa', base: '#bdbbd6', low: '#8784a8' };

const cup = (c: Tones, deco = '', drink = '#a84f10', handle = true): string =>
  (handle ? line('M34 20c13-3 13 15-2 13', c.base, 5) : '') +
  oval(23, 41, 20, 5, CREAM.low) +
  fill('M7 15h32c0 16-4 27-11 27H18C11 42 7 31 7 15z', c.base) +
  deco +
  fill('M29 15h10c0 16-4 27-11 27h-4c5-7 7-16 5-27z', `${c.low}99`) +
  oval(23, 15, 16, 5, c.top) +
  oval(23, 15.5, 12.5, 3, drink) +
  shine('M12 22q0 9 4 14');

const tumbler = (drink: string): string =>
  fill('M10 6h28l-4 38H14z', GLASS) +
  fill('M11.800 16h24.400l-2.800 26H14.600z', drink) +
  oval(24, 16, 12.2, 2.5, '#ffffffaa') +
  line('M10 6h28l-4 38H14z', '#e8f4ff', 3) +
  shine('M16 12l2 26');

export const ITEM_ART: Readonly<Record<Item, readonly [name: string, art: string]>> = {
  tea: ['Tea', cup(CREAM, box(9, 24, 10, 11, 2, GREEN.base) + line('M15 15l-1 9', INK, 2), '#c4621a')],
  coffee: [
    'Coffee',
    line('M33 18c14-3 14 19-1 18', DARK.base, 5) +
      fill('M14 24h18l6 20H8z', STEEL.base) +
      fill('M12 9h22l-4 15H16z', STEEL.top) +
      fill('M12 9L3 13l11 7z', STEEL.top) +
      fill('M26 9h8l-4 15h-4l6 20h-7z', `${STEEL.low}aa`) +
      box(11, 6, 24, 5, 2.5, STEEL.low) +
      dot(23, 5, 3.5, RED.base) +
      shine('M17 28l-4 12'),
  ],
  cocoa: [
    'Cocoa',
    cup(RED, '', '#6b3018') +
      box(12, 9, 9, 7, 3, '#fff') +
      box(22, 10, 9, 7, 3, '#fff') +
      box(17, 5, 9, 7, 3, PINK.top),
  ],
  milk: ['Milk', tumbler('#fffdf6')],
  water: ['Water', tumbler(BLUE.top)],
  cupS: ['Striped cup', cup(CREAM, fill('M7.200 19h31.600l-.5 6H7.700zM9.500 30h27l-2 6h-23z', RED.base))],
  cupD: [
    'Spotted cup',
    cup(
      CREAM,
      [
        [14, 23],
        [24, 27],
        [33, 23],
        [17, 35],
        [28, 36],
      ]
        .map(([x = 0, y = 0]) => dot(x, y, 3.3, BLUE.base))
        .join(''),
    ),
  ],
  cupP: ['Plain cup', cup(TEAL)],
  cupG: [
    'Tea glass',
    oval(24, 42, 17, 4.5, CREAM.low) +
      fill('M11 7h26c0 9-6 12-6 17s5 9 2 18H15c-3-9 2-13 2-18s-6-8-6-17z', GLASS) +
      fill('M14 14h20c-2 5-5 7-5 11s4 8 2 15H17c-2-7 2-11 2-15s-3-6-5-11z', ORANGE.base) +
      line('M11 7h26c0 9-6 12-6 17s5 9 2 18H15c-3-9 2-13 2-18s-6-8-6-17z', '#e8f4ff', 2.6) +
      shine('M16 10q1 6 4 9'),
  ],
  soup: [
    'Soup',
    line('M28 22L42 4', STEEL.base, 5) +
      fill('M3 22h42c0 13-8 21-21 21S3 35 3 22z', BLUE.base) +
      fill('M33 22h12c0 13-8 21-21 21 8-4 11-12 9-21z', BLUE.low) +
      oval(24, 22, 21, 7, CREAM.base) +
      oval(24, 22.5, 16.5, 4.5, ORANGE.base) +
      line('M15 22h4M24 24h5', GREEN.base, 3) +
      shine('M9 29q2 6 7 9'),
  ],
  cake: [
    'Cake',
    fill('M5 23l27-12 11 11v21H5z', '#f5bb63') +
      fill('M5 23l27-12 11 11z', PINK.top) +
      box(5, 21, 38, 7, 3.5, PINK.base) +
      box(5, 33, 38, 4, 0, RED.base) +
      fill('M35 28h8v15h-10z', `${BROWN.base}66`) +
      dot(29, 13, 6, RED.base) +
      dot(27, 11, 1.8, '#fff'),
  ],
  apple: [
    'Apple',
    line('M24 15q0-9 6-12', BROWN.low, 3.5) +
      fill('M24 15C15 8 5 14 5 26c0 11 8 19 13 19 3 0 4-2 6-2s3 2 6 2c5 0 13-8 13-19 0-12-10-18-19-11z', RED.base) +
      fill('M34 13c6 2 9 7 9 13 0 11-8 19-13 19-2 0-4-1-4-1 9-6 13-18 8-31z', RED.low) +
      fill('M27 10c4-7 11-7 14-5-2 7-9 9-14 5z', GREEN.base) +
      shine('M11 25q1-6 6-8'),
  ],
  pear: [
    'Pear',
    line('M24 10q0-5 4-8', BROWN.low, 3.5) +
      fill('M24 8c-8 0-6 8-8 12S7 27 7 34c0 8 8 11 17 11s17-3 17-11c0-7-7-10-9-14S32 8 24 8z', '#bede35') +
      fill('M29 10c3 3 2 8 4 11 2 4 8 6 8 13 0 8-8 11-17 11 14-7 8-19 6-24-1-4 1-8-1-11z', GREEN.base) +
      shine('M13 34q1-6 6-9'),
  ],
  roll: [
    'Bread roll',
    fill('M2 31c0-12 10-18 22-18s22 6 22 18c0 7-4 10-10 10H12c-6 0-10-3-10-10z', '#eda340') +
      fill('M35 15c7 3 11 8 11 16 0 7-4 10-10 10H24c13-5 17-15 11-26z', '#c9751f') +
      line('M13 18l4 9M23 16l4 10M33 18l3 8', '#ffe0a0', 4),
  ],
  blanket: [
    'Blanket',
    line('M8 40v5M16 40v5M24 40v5M32 40v5M40 40v5', YELLOW.base, 3.4) +
      box(4, 9, 40, 32, 7, PURPLE.base) +
      fill('M12 9h7v32h-7zM29 9h7v32h-7z', YELLOW.base) +
      box(4, 22, 40, 6, 0, `${PINK.base}cc`) +
      box(4, 9, 40, 9, 4.5, PURPLE.top),
  ],
  pillow: [
    'Pillow',
    fill('M3 10c12 4 30 4 42 0-4 9-4 19 0 28-12-4-30-4-42 0 4-9 4-19 0-28z', CREAM.base) +
      fill('M45 10c-4 9-4 19 0 28-6-2-13-3-19-3 12-5 16-13 19-25z', CREAM.low) +
      line('M13 17v14M20 17v13', BLUE.top, 3.5) +
      shine('M9 16q8 2 16 1'),
  ],
  slippers: [
    'Slippers',
    [2, 26]
      .map(
        (x) =>
          box(x, 8, 20, 36, 10, PINK.low) +
          box(x + 1, 24, 18, 18, 9, PINK.base) +
          box(x + 5, 12, 10, 11, 5, PINK.top) +
          dot(x + 10, 27, 5.5, '#fff'),
      )
      .join(''),
  ],
  bottle: [
    'Hot-water bottle',
    box(18, 2, 12, 9, 3, STEEL.base) +
      fill('M17 9h14v5c9 1 11 5 11 12v11c0 6-4 9-9 9H15c-5 0-9-3-9-9V26c0-7 2-11 11-12z', RED.base) +
      fill('M31 14c9 1 11 5 11 12v11c0 6-4 9-9 9h-7c9-7 9-21 5-32z', RED.low) +
      box(13, 24, 22, 14, 6, CREAM.base) +
      fill('M24 36c-9-6-4-12 0-7 4-5 9 1 0 7z', RED.base) +
      shine('M11 27q0-6 6-8'),
  ],
  lantern: [
    'Lantern',
    line('M14 13C14 0 34 0 34 13', STEEL.base, 3.4) +
      box(10, 10, 28, 7, 3, TEAL.base) +
      box(13, 16, 22, 23, 3, '#fff0b0') +
      fill('M24 19c8 9 6 17 0 17s-8-8 0-17z', ORANGE.base) +
      dot(24, 31, 3.5, YELLOW.base) +
      fill('M13 16h4v23h-4zM31 16h4v23h-4z', TEAL.base) +
      box(8, 38, 32, 8, 4, TEAL.base) +
      box(24, 42, 16, 4, 2, TEAL.low),
  ],
  book: [
    'Book',
    box(7, 5, 35, 40, 6, GREEN.base) +
      box(11, 36, 31, 7, 2, CREAM.base) +
      fill('M7 11c0-4 2-6 6-6h2v34h-3c-3 0-5 2-5 2z', GREEN.low) +
      box(20, 13, 16, 10, 3, YELLOW.base) +
      shine('M19 9h16'),
  ],
  map: [
    'Map',
    fill('M3 11l14-5 14 5 14-5v31l-14 5-14-5-14 5z', CREAM.base) +
      fill('M17 6l14 5v31l-14-5z', CREAM.low) +
      fill('M3 31c8-7 11 2 17-4s11-8 25-6v16l-14 5-14-5-14 5z', GREEN.base) +
      line('M9 18q10 0 14 7t12-3', RED.base, 3.4) +
      line('M34 10l8 8M42 10l-8 8', RED.base, 3.6),
  ],
  postcard: [
    'Postcard',
    box(3, 8, 42, 32, 4, CREAM.base) +
      box(7, 12, 34, 24, 2, BLUE.top) +
      fill('M7 36l11-15 8 9 6-7 9 13z', GREEN.base) +
      fill('M18 21l-4 5.500h4l3 2 1-3z', '#fff') +
      dot(33, 19, 4.5, YELLOW.base),
  ],
  letter: [
    'Letter',
    box(3, 9, 42, 31, 4, CREAM.base) +
      fill('M4 11l20 17L44 11z', CREAM.low) +
      line('M6 37l13-13M42 37L29 24', CREAM.low, 2.6) +
      dot(24, 28, 7, RED.base) +
      dot(22, 26, 2, RED.top),
  ],
  cards: [
    'Cards',
    `<g transform="rotate(-18 17 28)">${box(6, 9, 22, 33, 4, PURPLE.base)}</g>` +
      box(18, 7, 25, 36, 4, '#fffaf2') +
      fill('M30.500 36c-13-9-10-18-5-18 3 0 4 2 5 4 1-2 2-4 5-4 5 0 8 9-5 18z', RED.base),
  ],
  key: [
    'Key',
    line('M21 22l19 19M32 33l6-6M39 40l5-5', YELLOW.base, 6.5) +
      `<circle cx="14" cy="15" r="9.500" fill="none" stroke="${YELLOW.base}" stroke-width="7"/>` +
      shine('M8 12q3-5 9-4'),
  ],
  watch: [
    'Watch',
    box(16, 1, 16, 16, 4, BROWN.base) +
      box(16, 31, 16, 16, 4, BROWN.base) +
      dot(24, 24, 16, YELLOW.base) +
      dot(24, 24, 11.5, '#fffaf2') +
      line('M24 17v7l6 4', INK, 3) +
      shine('M12 21q2-7 9-10'),
  ],
  glove: [
    'Glove',
    fill(
      'M13 36V30L4 21c-2-5 4-8 7-4l4 4V9c0-5 6-5 6 0V6c0-5 7-5 7 0v3c0-5 7-5 7 0v5c0-4 6-4 6 1v14l-4 8z',
      TEAL.base,
    ) +
      line('M21 11v11M28 11v11M35 15v8', TEAL.low, 2.4) +
      box(10, 34, 30, 12, 4, ORANGE.base) +
      line('M17 36v8M25 36v8M33 36v8', ORANGE.low, 2.6),
  ],
  specs: [
    'Glasses',
    line('M4 25l4-12M44 25l-4-12', PURPLE.base, 4) +
      `<g fill="#cfe6ff77" stroke="${PURPLE.base}" stroke-width="4"><circle cx="13" cy="28" r="10"/><circle cx="35" cy="28" r="10"/></g>` +
      line('M22 25q2-3 4 0', PURPLE.base, 3.6) +
      shine('M8 27q1-4 5-5') +
      shine('M30 27q1-4 5-5'),
  ],
  umbrella: [
    'Umbrella',
    line('M24 22v17c0 8 10 8 10 0', BROWN.base, 4) +
      fill('M2 27C3 12 13 5 24 5s21 7 22 22c-3-5-8-5-11 0-3-5-8-5-11 0-3-5-8-5-11 0-3-5-8-5-11 0z', PURPLE.base) +
      fill('M24 5c11 0 21 7 22 22-3-5-8-5-11 0 0-11-4-19-11-22z', PURPLE.low) +
      shine('M10 19q3-7 10-9'),
  ],
  mailbag: [
    'Mailbag',
    line('M12 20C9 1 39 1 36 20', BROWN.low, 4) +
      box(4, 17, 40, 28, 7, BROWN.base) +
      fill('M4 24q0-7 7-7h26q7 0 7 7v5c-12 7-28 7-40 0z', '#c07c4a') +
      box(14, 22, 20, 13, 2, CREAM.base) +
      line('M15 23l9 7 9-7', RED.base, 2.4),
  ],
  basket: [
    'Basket',
    line('M10 22C10 0 38 0 38 22', BROWN.base, 4.5) +
      fill('M3 21h42l-5 24H8z', '#e8a84e') +
      line('M8 29h32M9 37h30M15 22l2 22M24 22v22M33 22l-2 22', BROWN.base, 2.6) +
      fill('M3 21c6-7 11 0 15-3s9-4 13 0 8-2 14 3l-2 7-10-3-9 5-9-5-10 3z', RED.base),
  ],
  toolbox: [
    'Toolbox',
    line('M16 17V8h16v9', STEEL.base, 4.5) +
      box(3, 15, 42, 29, 5, RED.base) +
      box(3, 15, 42, 10, 5, RED.top) +
      box(19, 21, 10, 10, 3, YELLOW.base) +
      line('M5 27h11M32 27h11', RED.low, 3),
  ],
  bag: [
    "Doctor's bag",
    line('M17 16c0-11 14-11 14 0', BROWN.low, 4) +
      fill('M9 14h30q4 0 5 6l3 20q1 5-4 5H5q-5 0-4-5l3-20q1-6 5-6z', DARK.base) +
      box(8, 14, 32, 7, 3, YELLOW.base) +
      box(14, 23, 20, 20, 10, '#fff') +
      fill('M21.500 27h5v4h4v5h-4v4h-5v-4h-4v-5h4z', RED.base),
  ],
  trunk: [
    'Trunk',
    box(3, 8, 42, 37, 9, TEAL.base) +
      box(3, 18, 42, 5, 0, TEAL.low) +
      box(10, 8, 6, 37, 1, YELLOW.base) +
      box(32, 8, 6, 37, 1, YELLOW.base) +
      box(19, 17, 10, 11, 3, CREAM.base) +
      dot(24, 22.5, 2.2, INK) +
      shine('M19 12h10'),
  ],
  hive: [
    'Hive',
    box(15, 4, 18, 12, 6, YELLOW.base) +
      box(10, 12, 28, 12, 6, YELLOW.base) +
      box(6, 21, 36, 12, 6, YELLOW.base) +
      box(9, 31, 30, 13, 6, YELLOW.base) +
      line('M14 15h20M10 23h28M11 32h26', ORANGE.base, 2.6) +
      fill('M18 44v-4c0-8 12-8 12 0v4z', INK) +
      oval(7, 8, 4, 3, INK) +
      oval(8, 4.5, 2.5, 3, '#fff') +
      oval(42, 17, 4, 3, INK) +
      oval(41, 13.5, 2.5, 3, '#fff'),
  ],
  skis: [
    'Skis',
    line('M41 6l-4 40M33 40h9', STEEL.base, 3) +
      fill('M8 45L18 8c2-7 9-5 8 1L15 45c-1 3-8 3-7 0z', BLUE.base) +
      fill('M24 45l3-37c1-7 8-6 8 0l-4 37c0 3-7 3-7 0z', RED.base) +
      box(12, 23, 10, 8, 2, CREAM.base) +
      box(24, 25, 10, 8, 2, CREAM.base),
  ],
  kite: [
    'Kite',
    line('M26 34c-2 7-9 2-11 7s-6 5-10 4', CREAM.base, 2.6) +
      fill('M27 2l17 16-17 18-17-18z', YELLOW.base) +
      fill('M27 2l17 16H27zM27 18v18L10 18z', RED.base) +
      fill('M17 35l6 5-7 3zM11 40l-7-2 2 8z', BLUE.base),
  ],
  teddy: [
    'Teddy',
    dot(12, 9, 7, BROWN.base) +
      dot(36, 9, 7, BROWN.base) +
      dot(12, 9, 3.5, PINK.top) +
      dot(36, 9, 3.5, PINK.top) +
      oval(24, 34, 14, 12, '#b8754a') +
      dot(9, 30, 6, BROWN.base) +
      dot(39, 30, 6, BROWN.base) +
      dot(14, 43, 5, BROWN.base) +
      dot(34, 43, 5, BROWN.base) +
      dot(24, 17, 14, '#c98455') +
      oval(24, 22, 7, 6, '#ffdcae') +
      dot(18.5, 14, 2.4, INK) +
      dot(29.5, 14, 2.4, INK) +
      oval(24, 20, 3, 2.2, INK) +
      fill('M24 31l-9-4v9zM24 31l9-4v9z', RED.base),
  ],
  cat: [
    'Button the cat',
    line('M37 42c12-1 9-18 3-20', DARK.base, 6) +
      fill('M10 45c-2-15 6-23 14-23s16 8 14 23z', DARK.top) +
      fill('M10 4l8 7h12l8-7v15c0 7-6 11-14 11s-14-4-14-11z', DARK.top) +
      oval(24, 36, 6, 9, CREAM.base) +
      oval(18, 18, 3.3, 3.8, YELLOW.base) +
      oval(30, 18, 3.3, 3.8, YELLOW.base) +
      line('M18 16v4M30 16v4', INK, 2) +
      fill('M21.500 23h5l-2.500 3z', PINK.base) +
      oval(17, 44, 5, 3, CREAM.base) +
      oval(31, 44, 5, 3, CREAM.base),
  ],
  clock: [
    'Clock',
    line('M13 40l-5 6M35 40l5 6', STEEL.base, 4.5) +
      dot(11, 9, 6.5, YELLOW.base) +
      dot(37, 9, 6.5, YELLOW.base) +
      dot(24, 26, 19, TEAL.base) +
      dot(24, 26, 14, '#fffaf2') +
      line('M24 17v9l7 5', INK, 3.4) +
      dot(24, 26, 2.2, RED.base),
  ],
  violin: [
    'Violin',
    line('M31 17L42 6', BROWN.low, 5) +
      dot(43, 5, 3.5, BROWN.low) +
      fill('M29 12c7 2 9 7 5 12-2 3 0 4-1 8-3 10-16 16-24 9s-2-20 7-23c4-1 4 0 6-3 2-4 3-5 7-3z', ORANGE.base) +
      fill('M34 24c-2 3 0 4-1 8-3 10-16 16-24 9 13 2 20-7 21-15 0-5 5-5 4-10 2 2 2 5 0 8z', ORANGE.low) +
      line('M15 34L36 11', CREAM.base, 2.4) +
      line('M13 29l8 8', INK, 3.5) +
      shine('M10 30q1-5 6-7'),
  ],
};

export const itemArt = (k: Item): string =>
  `<svg class="thing" viewBox="0 0 48 48" aria-hidden="true">${ITEM_ART[k][1]}</svg>`;
