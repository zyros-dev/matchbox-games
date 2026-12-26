/**
 * The passengers as busts. What the statements talk about must stay true: hats on Nell, Fenn, Marsh and the captain
 * only, glasses on Siv, Mrs Tolley and the doctor only, and a striped scarf on Jun only.
 */
import {
  box,
  BLUE,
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
  TEAL,
  YELLOW,
  type Tones,
} from './paint.ts';
import type { Person } from './night.ts';
import { mix } from '../../lib/util.ts';
import { color } from '../../theme.ts';

export const NAMES: Readonly<Record<Person, string>> = {
  Rosk: 'Mr Rosk',
  Nell: 'Nell',
  Tolley: 'Mrs Tolley',
  Aydin: 'Captain Aydin',
  Imani: 'Imani',
  Jun: 'Jun',
  Haddad: 'Dr Haddad',
  Fenn: 'Mr Fenn',
  Berit: 'Berit',
  Siv: 'Siv',
  Marsh: 'Marsh',
  Bruna: 'Bruna',
};

interface Look {
  readonly skin: string;
  readonly coat: Tones;
  /** Drawn behind the head, then in front of it. */
  readonly back?: string;
  readonly front: string;
  readonly small?: boolean;
}

const INK = color.plumEdge;
const HAIR = { rust: '#c4551f', gold: '#ffc94a', black: '#2a1420', brown: '#8a4a26', gray: '#ddd3e0' };

const glasses = `<g fill="#fff5" stroke="${INK}" stroke-width="2.6"><circle cx="23" cy="29" r="6"/><circle cx="37" cy="29" r="6"/></g>${line('M29 28q1-1.500 2 0', INK, 2.4)}`;
const freckles = [20, 24, 36, 40].map((x, i) => dot(x, i % 3 ? 35.5 : 34, 1, '#b5603a')).join('');
const braids = `${box(9, 24, 9, 24, 4.5, HAIR.gold)}${box(42, 24, 9, 24, 4.5, HAIR.gold)}${line('M10 32l7 3M10 40l7 3M50 32l-7 3M50 40l-7 3', '#d99a26', 2)}${box(9, 45, 9, 5, 2.5, RED.base)}${box(42, 45, 9, 5, 2.5, RED.base)}`;
const fringe = fill('M14 28C13 13 21 8 30 8s17 5 16 20c-4-6-9-9-13-10-4 5-12 9-19 10z', HAIR.gold);
const twin: Look = { skin: '#ffd2b0', coat: BLUE, back: braids, front: fringe };

const LOOKS: Readonly<Record<Person, Look>> = {
  Rosk: {
    skin: '#f3b589',
    coat: BROWN,
    front: `${fill('M15 25C13 12 22 9 30 9s17 3 15 16c-3-6-7-8-9-8-4 2-8 2-12 0-3 0-7 2-9 8z', HAIR.rust)}${fill('M13 28c3 6 7 6 9 5 3-3 6-3 8-1 2-2 5-2 8 1 2 1 6 1 9-5 3 16-5 27-17 27S10 44 13 28z', HAIR.rust)}${line('M24 38q6 5 12 0', '#6b2130', 3)}`,
  },
  Nell: {
    skin: '#ffc7a0',
    coat: TEAL,
    small: true,
    back: `${box(11, 24, 12, 24, 6, HAIR.brown)}${box(37, 24, 12, 24, 6, HAIR.brown)}`,
    front: `${fill('M13 24C13 9 21 6 30 6s17 3 17 18z', RED.base)}${box(12, 19, 36, 8, 4, CREAM.base)}${dot(30, 6, 6, CREAM.base)}${freckles}`,
  },
  Tolley: {
    skin: '#f6c3a2',
    coat: GREEN,
    back: `${dot(30, 9, 9, HAIR.gray)}${line('M23 6q7-4 14 0', '#fff', 2.4)}`,
    front: `${fill('M14 29C12 14 20 10 30 10s18 4 16 19c-3-8-8-11-16-11s-13 3-16 11z', HAIR.gray)}${glasses}${fill('M9 53c10 8 32 8 42 0l5 13H4z', PINK.base)}${line('M14 56q16 8 32 0', PINK.low, 2.4)}`,
  },
  Aydin: {
    skin: '#d29066',
    coat: tones2(BLUE.low),
    front: `${fill('M12 21C12 6 22 5 30 5s18 1 18 16z', CREAM.base)}${box(14, 17, 32, 7, 2, '#22305e')}${fill('M11 24c9-4 29-4 38 0-5 4-33 4-38 0z', INK)}${dot(30, 14, 4, YELLOW.base)}${fill('M19 39c3-5 8-4 11-2 3-2 8-3 11 2-3 5-8 4-11 1-3 3-8 4-11-1z', '#fffaf2')}`,
  },
  Imani: {
    skin: '#94573a',
    coat: ORANGE,
    back: `${dot(30, 22, 20, HAIR.black)}${dot(13, 28, 9, HAIR.black)}${dot(47, 28, 9, HAIR.black)}`,
    front: `${fill('M15 26c1-12 8-15 15-15s14 3 15 15c-6-7-24-7-30 0z', HAIR.black)}${line('M15 19q15-9 30 0', YELLOW.base, 5)}${dot(15, 37, 3, YELLOW.base)}${dot(45, 37, 3, YELLOW.base)}`,
  },
  Jun: {
    skin: '#f2bd8a',
    coat: tones2(mix(TEAL.low, color.plum, 0.3)),
    front: `${fill('M13 29C9 12 20 6 31 7s18 8 16 22c-3-3-4-6-4-8-4 2-8 1-10-1-4 4-9 4-12 1-2 4-6 5-8 8z', HAIR.black)}${box(14, 45, 32, 10, 5, CREAM.base)}${box(33, 50, 11, 16, 3, CREAM.base)}${fill('M19 45h6v10h-6zM30 45h6v10h-6zM41 46h4v8h-4zM33 57h11v4H33z', RED.base)}`,
  },
  Haddad: {
    skin: '#c5855a',
    coat: tones2('#f4efe8'),
    front: `${fill('M14 28C12 13 21 8 31 9s17 6 15 19c-2-5-4-8-6-9-7 3-15 3-21-1-2 3-4 5-5 10z', '#3d1f1c')}${glasses}${fill('M22 46l8 8 8-8 4 3-9 15h-6l-9-15z', TEAL.base)}${line('M18 49c0 14 24 14 24 0', INK, 2.8)}${dot(30, 61, 4, '#cfd6e6')}`,
  },
  Fenn: {
    skin: '#ffd0b2',
    coat: tones2(DARK.base),
    front: `${fill('M17 18L18 2h24l1 16z', PURPLE.low)}${box(9, 16, 42, 7, 3.5, PURPLE.low)}${box(18, 11, 24, 6, 1, YELLOW.base)}${line('M30 36q-6-3-10 2M30 36q6-3 10 2', INK, 3)}${fill('M30 50l-9-5v11zM30 50l9-5v11z', RED.base)}${dot(30, 50, 3, RED.low)}`,
  },
  Berit: twin,
  Siv: { ...twin, front: fringe + glasses },
  Marsh: {
    skin: '#f7bc92',
    coat: tones2(mix(GREEN.low, YELLOW.base, 0.3)),
    back: fill('M12 24c-5 10-4 20-2 26h40c2-6 3-16-2-26z', HAIR.rust),
    front: `${freckles}${fill('M17 19C17 7 23 5 30 5s13 2 13 14z', '#ffd877')}${oval(30, 20, 28, 6, '#f2bb48')}${box(17, 12, 26, 6, 1, GREEN.low)}`,
  },
  Bruna: {
    skin: '#e0a075',
    coat: tones2('#f7e6d2'),
    front: `${fill('M13 28C10 11 20 7 30 7s20 4 17 21c-7-9-27-9-34 0z', RED.base)}${dot(21, 15, 2, CREAM.top)}${dot(30, 12, 2, CREAM.top)}${dot(39, 15, 2, CREAM.top)}${dot(45, 24, 4, RED.low)}${box(19, 50, 22, 16, 4, BLUE.top)}`,
  },
};

function tones2(base: string): Tones {
  return { base, top: mix(base, color.cream, 0.34), low: mix(base, color.plumEdge, 0.3) };
}

/** A bust in a 60 by 66 box, standing on its bottom edge. `head` crops to the face for small sizes. */
export function bust(who: Person, head = false): string {
  const c = LOOKS[who];
  const eye = (x: number): string => dot(x, 29, 2.8, INK) + dot(x + 0.9, 28, 1, '#fff');
  const body = `${c.back ?? ''}${fill('M4 67c0-16 10-23 26-23s26 7 26 23z', c.coat.base)}${fill('M38 45c12 2 18 9 18 22H45z', c.coat.low)}${line('M10 58q3-7 11-10', c.coat.top, 3)}${box(24, 38, 12, 11, 5, c.skin)}${oval(30, 28, 16, 18, c.skin)}${eye(23.5)}${eye(36.5)}${dot(18.5, 36, 3.2, '#ff6f7d55')}${dot(41.5, 36, 3.2, '#ff6f7d55')}<path class="calm" d="M25.500 38.500q4.500 3.500 9 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path class="glad" d="M24 37q6 10 12 0z" fill="#6b2130" stroke="#6b2130" stroke-width="2" stroke-linejoin="round"/>${c.front}`;
  const art = c.small ? `<g transform="translate(4.500 10) scale(0.85)">${body}</g>` : body;
  return `<svg class="bust" viewBox="${head ? (c.small ? '8 8 44 46' : '5 0 50 52') : '0 0 60 66'}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${art}</svg>`;
}
