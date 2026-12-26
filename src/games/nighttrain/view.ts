/** Sizes and markup for the carriage, the trolley and the slip. Strings only; main.ts puts them in the page. */
import { hapticSwitch } from '../../feel/haptics.ts';
import { piece } from '../../components/piece.ts';
import { color } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import { rng } from '../../lib/rng.ts';
import { bust, NAMES } from './cast.ts';
import { ITEM_ART, itemArt } from './items.ts';
import { speaker, type Key, type Night, type Person } from './night.ts';
import { isPerson, personAt, placesOf, thingAt, type Held } from './rules.ts';

export interface Sizes {
  /** Trolley and carriage on the left, slip on the right. */
  readonly wide: boolean;
  readonly width: number;
  readonly scene: number;
  /** Art size on the trolley. */
  readonly token: number;
  readonly cell: number;
  readonly labels: boolean;
  readonly cart: number;
}

const BELL_WIDTH = 58;

export function sizes(night: Night, w: number, h: number, tight: boolean): Sizes {
  const wide = w > h * 1.45 && h < 460;
  const width = wide ? Math.floor((w - 8) * 0.56) : w;
  const tiny = h < 300;
  const inner = width - BELL_WIDTH - 12;
  const longest = Math.max(...night.rows.map((r) => r.length));
  const labels = h >= 330 && !(tight && night.rows.length > 1) && !wide;
  const room = h * (wide ? 0.5 : tiny ? 0.34 : 0.31);
  const least = tiny || wide ? 30 : 36;
  let token = tight ? 44 : width > 600 ? 66 : 52;
  let per = 1;
  let lines: number;
  for (; ; token -= 2) {
    per = Math.max(1, Math.floor(inner / Math.max(token + 2, labels ? 52 : 0)));
    lines = night.rows.reduce((t, r) => t + Math.ceil(r.length / per), 0);
    if ((per >= longest && lines * (token + (labels ? 25 : 8)) <= room) || token <= least) break;
  }
  const cell = Math.min(token + 26, Math.floor(inner / Math.min(per, longest)));
  const cart = Math.max(58, lines * (token + (labels ? 25 : 8))) + 8;
  const scene = wide
    ? Math.max(96, h - cart - 6)
    : Math.round(Math.max(tiny ? 86 : tight ? 110 : 118, Math.min(h * (tight ? 0.25 : 0.35), h - cart - 120, 250)));
  return { wide, width, scene, token, cell, labels, cart };
}

/** The night outside, the carriage (or the station houses) and one button for every place. */
export function carriage(night: Night, a: Held, z: Sizes, held: Key | null): string {
  const n = placesOf(night);
  const { width: W, scene: H } = z;
  const train = night.at !== 'stop';
  const engine = night.at === 'cab' ? Math.min(n > 4 ? 26 : 44, W * 0.11) : 3;
  const sw = Math.min((W - engine - 4) / n, 150);
  const x0 = engine + (W - engine - sw * n) / 2;
  const wheels = 12;
  const things = night.rows.filter((r) => !isPerson(at(r, 0))).length;
  const sign = 19;
  const name = 16;
  let item = things ? Math.floor(Math.min((sw - 6) / things, H * 0.2, 46)) : 0;
  let pane = H - sign - name - wheels - 8 - (item ? item + 3 : 0);
  // On short screens the things sit in front of the window, not under it.
  const front = item > 0 && pane < 44;
  if (front) {
    pane += item + 3;
    item = Math.min(item, Math.floor(pane * 0.55));
  }
  const small = Math.min(13, Math.max(10, sw * 0.27));

  let slots = '';
  for (let s = 0; s < n; s++) {
    const who = personAt(night, a, s);
    const moved = !night.on && who !== undefined;
    const face = who
      ? `<span class="who${moved && who === held ? ' held' : ''}"${moved ? ` data-k="${who}"` : ''}>${bust(who, pane < 46)}</span>`
      : `<span class="nobody"></span>`;
    let sill = '';
    night.rows.forEach((row, r) => {
      if (isPerson(at(row, 0))) return;
      const k = thingAt(night, a, r, s);
      sill += k
        ? `<span class="put${k === held ? ' held' : ''}" data-k="${k}">${itemArt(k as Exclude<Key, Person>)}</span>`
        : '<span class="gap"></span>';
    });
    const post = night.places?.[s] ?? String(s + 1);
    const has = night.rows.map((_, r) => thingAt(night, a, r, s)).filter((k) => k !== undefined);
    const where = night.on ? `${NAMES[at(night.on, s)]}, cabin ${s + 1}` : night.at === 'cab' ? `Cabin ${s + 1}` : post;
    slots += piece({
      look: `slot${held ? ' open' : ''}${front ? ' front' : ''}`,
      label: `${where}: ${has.map((k) => (isPerson(k) ? NAMES[k] : ITEM_ART[k][0])).join(', ') || 'empty'}`,
      data: { s },
      style: `left:${x0 + s * sw}px;width:${sw}px;--item:${item}px;--pane:${pane}px`,
      art: `<span class="sign" style="font-size:${small}px">${post}</span><span class="pane${who ? '' : ' dim'}">${face}</span>${things ? `<span class="sill">${sill}</span>` : ''}<span class="name" style="font-size:${small}px">${who ?? ''}</span>`,
    });
  }
  return `${outside(night, W, H)}<div class="train">${train ? body(W, H, engine, x0, sw, n, night.at === 'cab') : houses(W, H, x0, sw, n)}${slots}</div>`;
}

function outside(night: Night, W: number, H: number): string {
  const r = rng(night.t.length * 31 + placesOf(night));
  let stars = '';
  for (let i = 0; i < 22; i++)
    stars += `<circle cx="${r() * W}" cy="${r() * H * 0.6}" r="${0.8 + r() * 1.1}" fill="${color.cream}" opacity="${0.25 + r() * 0.5}"/>`;
  const hill = (y: number): string => {
    let d = `M0 ${H}V${y}`;
    for (let x = 0; x < W; x += 110) d += `Q${x + 55} ${y - 22 - r() * 26} ${x + 110} ${y}`;
    return `<path d="${d}V${H}z" fill="${color.deep}" opacity="0.75"/>`;
  };
  return `<svg class="outside" width="${W}" height="${H}" aria-hidden="true">${stars}${hill(H - 20)}<rect y="${H - 5}" width="${W}" height="3" rx="1.500" fill="${color.stickLow}"/></svg>`;
}

function wheel(x: number, y: number): string {
  return `<g class="wheel"><circle cx="${x}" cy="${y}" r="7.500" fill="${color.plumEdge}"/><circle cx="${x}" cy="${y}" r="4.500" fill="${color.dim}"/><path d="M${x - 4.5} ${y}h9M${x} ${y - 4.5}v9" stroke="${color.plumEdge}" stroke-width="2"/></g>`;
}

const RED_WOOD = color.wood;
const LOW_WOOD = mix(color.wood, color.woodLow, 0.55);

function body(W: number, H: number, engine: number, x0: number, sw: number, n: number, cab: boolean): string {
  const foot = H - 14;
  const left = x0 - 3;
  const wide = sw * n + 6;
  let s = `<rect x="${left}" y="2" width="${wide}" height="${foot - 2}" rx="14" fill="${LOW_WOOD}"/><rect x="${left}" y="2" width="${wide}" height="${foot - 8}" rx="14" fill="${RED_WOOD}"/><path d="M${left + 14} 3.500h${wide - 28}" stroke="${color.woodLight}" stroke-width="2" stroke-linecap="round"/><rect x="${left}" y="${foot - 5}" width="${wide}" height="3" fill="${color.stick}" opacity="0.85"/>`;
  if (cab) s += locomotive(left - engine + 3, engine - 4, H);
  for (let i = 0; i < n; i++) s += wheel(x0 + i * sw + sw * 0.24, H - 9) + wheel(x0 + i * sw + sw * 0.76, H - 9);
  return `<svg class="shell" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
}

/** The engine's nose, chimney and lamp, to show which end cabin 1 is at. It heads left. */
function locomotive(x: number, w: number, H: number): string {
  const foot = H - 14;
  const top = foot - Math.min(62, H * 0.5);
  const h = foot - top;
  return `<path d="M${x} ${foot}V${top + h * 0.45}Q${x} ${top} ${x + w * 0.7} ${top}H${x + w}V${foot}z" fill="${color.plum}"/><path d="M${x + w * 0.3} ${top + 4}v-14h${w * 0.34}v10z" fill="${color.plum}"/><rect x="${x + w * 0.24}" y="${top - 14}" width="${w * 0.46}" height="6" rx="3" fill="${color.stick}"/><circle cx="${x + w * 0.4}" cy="${top - 24}" r="${w * 0.15}" fill="${color.dim}" opacity="0.6"/><circle cx="${x + w * 0.68}" cy="${top - 34}" r="${w * 0.2}" fill="${color.dim}" opacity="0.35"/><circle cx="${x + w * 0.36}" cy="${top + h * 0.45}" r="${Math.min(8, w * 0.26)}" fill="${color.glowTop}" stroke="${color.stick}" stroke-width="2.500"/><rect x="${x - 1}" y="${foot - 9}" width="${w + 1}" height="9" rx="4" fill="${color.stickLow}"/>${wheel(x + w * 0.5, H - 9)}`;
}

/** Stops are little station houses on a platform. */
function houses(W: number, H: number, x0: number, sw: number, n: number): string {
  const foot = H - 10;
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + i * sw + 2;
    const w = sw - 4;
    s += `<rect x="${x}" y="16" width="${w}" height="${foot - 16}" rx="6" fill="${i % 2 ? RED_WOOD : LOW_WOOD}"/><path d="M${x - 2} 22L${x + w * 0.25} 3h${w * 0.5}L${x + w + 2} 22z" fill="${color.stickLow}"/><path d="M${x + w * 0.25} 4h${w * 0.5}" stroke="${color.woodLight}" stroke-width="2" stroke-linecap="round"/>`;
  }
  s += `<rect x="0" y="${foot - 4}" width="${W}" height="9" rx="4.500" fill="${color.wood}"/><path d="M8 ${foot - 2.5}h${W - 16}" stroke="${color.woodLight}" stroke-width="1.500"/>`;
  return `<svg class="shell" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
}

const SHORT: Partial<Record<Key, string>> = {
  cat: 'Button',
  bottle: 'Bottle',
  bag: 'Bag',
  roll: 'Roll',
  cupS: 'Striped',
  cupD: 'Spotted',
  cupP: 'Plain',
  cupG: 'Glass',
};

export const shortName = (k: Key): string => (isPerson(k) ? k : (SHORT[k] ?? ITEM_ART[k][0]));

export const picture = (k: Key): string => (isPerson(k) ? bust(k) : itemArt(k));

/** How a thing is called in a sentence. */
export const the = (k: Key): string =>
  isPerson(k) ? NAMES[k] : k === 'cat' ? 'Button' : `the ${ITEM_ART[k][0].toLowerCase()}`;

/** Each kind of thing stands on its own wooden shelf. */
export function trolley(night: Night, a: Held, z: Sizes, held: Key | null, bellReady: boolean): string {
  const shelves = night.rows
    .map(
      (row) =>
        `<div class="stack">${row
          .map((k) => {
            const out = a[k] !== undefined;
            return piece({
              look: `dragged tok${out ? ' out' : ''}${k === held && !out ? ' held' : ''}`,
              label: `${isPerson(k) ? NAMES[k] : ITEM_ART[k][0]}${out ? ', handed out' : ''}`,
              data: { k },
              style: `width:${z.cell}px`,
              art: `<span class="art">${picture(k)}</span><i class="shelf"></i>${z.labels ? `<span class="tag">${shortName(k)}</span>` : ''}`,
            });
          })
          .join('')}</div>`,
    )
    .join('');
  const bell = `<svg viewBox="0 0 48 44" aria-hidden="true"><circle cx="24" cy="7" r="5" fill="${color.stick}"/><path d="M6 33C6 17 13 10 24 10s18 7 18 23z" fill="${color.glowTop}"/><path d="M30 11c8 2 12 9 12 22H32c2-9 1-16-2-22z" fill="${color.glowLow}"/><path d="M13 29q0-10 8-14" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity="0.7"/><rect x="3" y="32" width="42" height="9" rx="4.500" fill="${color.stickLow}"/></svg><span>Ring</span>`;
  return `<div class="tray">${shelves}</div>${piece({ look: `bell${bellReady ? ' ready' : ''}`, label: 'Ring the bell', art: bell })}`;
}

export function slipLines(night: Night): string {
  return `<p>${night.intro}</p>${night.say
    .map(([w, words], i) => {
      const who = speaker(w);
      return `<button type="button" class="line" data-i="${i}" aria-pressed="false">${bust(who, true)}<span class="words"><b>${NAMES[who]}:</b> ${words}</span>${hapticSwitch()}</button>`;
    })
    .join('')}`;
}
