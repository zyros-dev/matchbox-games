/** Where everything goes, and the jar, the shelves, the soil and what the lamps and dishes reach. */
import { at } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { DIRECTIONS, isFlat, isPlant, wets, type Rays } from './rules.ts';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface Board {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

export interface Geometry {
  readonly width: number;
  readonly height: number;
  readonly w: number;
  readonly h: number;
  readonly cell: number;
  /** Top left of the grid. */
  readonly bx: number;
  readonly by: number;
  readonly jar: {
    readonly x: number;
    readonly w: number;
    readonly top: number;
    readonly neck: number;
    readonly bottom: number;
  };
  readonly slot: number;
  readonly slots: readonly Spot[];
  readonly boards: readonly Board[];
}

const BOARD = 17;
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

function fit(width: number, height: number, w: number, h: number, n: number, side: boolean): Geometry {
  let cols: number;
  let rows: number;
  let slot: number;
  if (side) {
    cols = Math.ceil(n / Math.max(1, Math.floor((height - 4) / 66)));
    rows = Math.ceil(n / cols);
    slot = Math.min(80, (height - 4) / rows - BOARD);
  } else {
    cols = Math.min(n, Math.floor((width - 12) / 48));
    rows = Math.ceil(n / cols);
    cols = Math.ceil(n / rows);
    slot = clamp(Math.min((width - 12) / cols - 4, height * 0.128), 30, 74);
  }
  const rowH = slot + BOARD;
  const shelfW = side ? cols * (slot + 6) + 8 : width;
  const areaW = side ? width - shelfW - 10 : width;
  const areaH = side ? height - 4 : height - rows * rowH - 4;
  const neck = clamp((areaH - 150) * 0.09, 8, 32); // a short stage gives the room to the soil
  const rise = neck * 0.75; // room for the open cork
  const fixed = rise + neck * 2 + BOARD + 4;
  const pad = clamp((areaH - fixed) / h / 7, 5, 15);
  const cell = Math.floor(Math.min(108, (areaW - 2 * pad - 10) / w, (areaH - fixed - pad) / h));
  const jw = cell * w + 2 * pad;
  const jh = neck * 2 + cell * h + pad;
  const jarBlock = rise + jh + BOARD - 4;
  const total = side ? jarBlock : jarBlock + 6 + rows * rowH;
  const offset = Math.max(0, (height - total) / 2);
  const left = side ? Math.max(0, (width - (jw + 16 + shelfW)) / 2) + 4 : (width - jw) / 2;
  const top = offset + rise;
  const bottom = top + jh;
  const slots: Spot[] = [];
  const boards: Board[] = [{ x: left - Math.min(14, left - 2), y: bottom - 4, w: jw + 2 * Math.min(14, left - 2) }];
  const shelfTop = side ? (height - rows * rowH) / 2 : bottom + BOARD + 4;
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(cols, n - row * cols);
    const step = side ? slot + 6 : Math.min(slot + 14, (width - 12) / cols);
    const x0 = side ? left + jw + 20 : (width - step * inRow) / 2;
    const y = shelfTop + row * rowH;
    for (let k = 0; k < inRow; k++) slots.push({ x: x0 + k * step + (step - slot) / 2, y });
    const bw = step * inRow;
    const spare = Math.min(8, x0 - 2);
    boards.push({ x: x0 - spare, y: y + slot - 3, w: Math.min(bw + 2 * spare, width - x0 + spare - 2) });
  }
  return {
    width,
    height,
    w,
    h,
    cell,
    bx: left + pad,
    by: top + neck * 2,
    jar: { x: left, w: jw, top, neck, bottom },
    slot,
    slots,
    boards,
  };
}

/** The shelf goes below the jar or beside it, whichever gives larger spaces. */
export function arrange(width: number, height: number, w: number, h: number, n: number): Geometry {
  const below = fit(width, height, w, h, n, false);
  const beside = fit(width, height, w, h, n, true);
  return beside.cell > below.cell * 1.04 ? beside : below;
}

function jarPath(g: Geometry): string {
  const { x, w, top, neck, bottom } = g.jar;
  const r = x + w;
  const cx = x + w / 2;
  const half = w * 0.22;
  const round = Math.min(g.cell * 0.45, 28);
  const full = top + neck * 2;
  return `M${cx - half} ${top}V${top + neck * 0.7}C${cx - half} ${top + neck * 1.35} ${x} ${top + neck * 0.9} ${x} ${full + 4}V${bottom - round}Q${x} ${bottom} ${x + round} ${bottom}H${r - round}Q${r} ${bottom} ${r} ${bottom - round}V${full + 4}C${r} ${top + neck * 0.9} ${cx + half} ${top + neck * 1.35} ${cx + half} ${top + neck * 0.7}V${top}`;
}

const svg = (g: Geometry, look: string, body: string): string =>
  `<svg class="${look}" width="${g.width}" height="${g.height}" viewBox="0 0 ${g.width} ${g.height}" aria-hidden="true">${body}</svg>`;

const plank = ({ x, y, w }: Board): string =>
  `<rect x="${x + 4}" y="${y + 9}" width="${w - 8}" height="${BOARD - 2}" rx="7" fill="rgb(10 2 14 / 0.4)"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${BOARD - 2}" rx="7.5" fill="url(#tr-wood)"/>` +
  `<path d="M${x + 10} ${y + 2.5}H${x + w - 10}" stroke="${color.woodLight}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>`;

/** A few leaves growing in the air above the soil. */
function sprigs({ by, cell, jar: { x, w, neck } }: Geometry): string {
  const tall = Math.min(neck * 1.5, cell * 0.6);
  return [0.09, 0.15, 0.22, 0.78, 0.86, 0.92]
    .map((at0, k) => {
      const len = tall * (k % 3 === 1 ? 1 : 0.68);
      const half = len * 0.28;
      return `<path transform="translate(${x + w * at0} ${by - 3}) rotate(${(at0 - 0.5) * 60})" d="M0 0C${-half} ${-len * 0.3} ${-half} ${-len * 0.7} 0 ${-len}C${half} ${-len * 0.7} ${half} ${-len * 0.3} 0 0Z" fill="url(#tr-${k % 2 ? 'leaf' : 'leafdark'})"/>`;
    })
    .join('');
}

/** Behind everything: shelves, the inside of the jar, and the sunken soil cells with their moss. */
export function backdrop(g: Geometry): string {
  const { cell: c, bx, by, w, h } = g;
  const { x, w: jw, bottom } = g.jar;
  const d = jarPath(g);
  let cells = '';
  for (let i = 0; i < w * h; i++) {
    const X = bx + (i % w) * c;
    const Y = by + Math.floor(i / w) * c;
    const m = Math.max(2, c * 0.04);
    const s = c - 2 * m;
    const round = c * 0.22;
    cells +=
      `<rect x="${X + m}" y="${Y + m + 1.5}" width="${s}" height="${s}" rx="${round}" fill="#a0605a" opacity="0.55"/>` +
      `<rect x="${X + m}" y="${Y + m}" width="${s}" height="${s}" rx="${round}" fill="#1a0612"/>` +
      `<rect x="${X + m + 1.5}" y="${Y + m + 5}" width="${s - 3}" height="${s - 6}" rx="${round * 0.85}" fill="url(#tr-soil)"/>` +
      `<path d="M${X + c * 0.24} ${Y + c * 0.34}v.1M${X + c * 0.7} ${Y + c * 0.26}v.1M${X + c * 0.56} ${Y + c * 0.6}v.1M${X + c * 0.22} ${Y + c * 0.68}v.1M${X + c * 0.8} ${Y + c * 0.7}v.1" stroke="#7a4048" stroke-width="${Math.max(3, c * 0.05)}" stroke-linecap="round" opacity="0.7"/>` +
      `<g class="turf"><rect x="${X + m + 1.5}" y="${Y + m + 2}" width="${s - 3}" height="${s - 3}" rx="${round}" fill="url(#tr-leafdark)"/><path d="M${X + c * 0.14} ${Y + c * 0.32}q${c * 0.05} ${-c * 0.16} ${c * 0.1} 0M${X + c * 0.74} ${Y + c * 0.26}q${c * 0.05} ${-c * 0.16} ${c * 0.1} 0M${X + c * 0.78} ${Y + c * 0.66}q${c * 0.05} ${-c * 0.16} ${c * 0.1} 0M${X + c * 0.14} ${Y + c * 0.7}q${c * 0.05} ${-c * 0.16} ${c * 0.1} 0" fill="none" stroke="#a4e65a" stroke-width="${Math.max(3, c * 0.04)}" stroke-linecap="round"/></g>`;
  }
  const bed = by - c * 0.02;
  let moss = `M${x} ${bed}`;
  const bumps = Math.max(5, Math.round(jw / 30));
  for (let k = 0; k < bumps; k++) moss += `q${jw / bumps / 2} ${-7 - (k % 3) * 3} ${jw / bumps} 0`;
  return svg(
    g,
    'backdrop',
    `<defs><clipPath id="tr-jar"><path d="${d}Z"/></clipPath><linearGradient id="tr-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color.wood}"/><stop offset="0.35" stop-color="#5c2738"/><stop offset="1" stop-color="${color.woodLow}"/></linearGradient></defs>` +
      g.boards.map(plank).join('') +
      `<ellipse cx="${x + jw / 2}" cy="${bottom}" rx="${jw / 2 + 2}" ry="5" fill="#0a020e" opacity="0.55"/>` +
      `<path d="${d}Z" fill="rgb(14 3 20 / 0.5)"/><g clip-path="url(#tr-jar)">` +
      `<rect x="${x}" y="${bed}" width="${jw}" height="${bottom - bed}" fill="#4a2430"/>` +
      `<path d="${moss}V${bed + 8}H${x}Z" fill="url(#tr-leaf)"/>` +
      cells +
      `</g>` +
      sprigs(g),
  );
}

/** The glass over everything, with its lip and cork. */
export function glass(g: Geometry): string {
  const { x, w, top, neck, bottom } = g.jar;
  const cx = x + w / 2;
  const half = w * 0.22;
  const cw = half * 1.6;
  const ch = neck * 1.1;
  const lip = Math.max(8, neck * 0.36);
  const streak = Math.max(3, Math.min(5, w * 0.012));
  return svg(
    g,
    'glass',
    `<defs><linearGradient id="tr-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe3d0"/><stop offset="0.35" stop-color="#e9a7b5"/><stop offset="0.7" stop-color="#b77a9c"/><stop offset="1" stop-color="#ffd9c4"/></linearGradient><linearGradient id="tr-lip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#8f5a78"/><stop offset="0.25" stop-color="#ecc9c6"/><stop offset="0.55" stop-color="#bd899f"/><stop offset="1" stop-color="#7c4a69"/></linearGradient><linearGradient id="tr-cork" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#a9683d"/><stop offset="0.3" stop-color="#f0b981"/><stop offset="0.65" stop-color="#cf8a55"/><stop offset="1" stop-color="#81482f"/></linearGradient></defs>` +
      `<path class="halo" d="${jarPath(g)}" fill="none" stroke="#ffc34d" stroke-width="10"/>` +
      `<path d="${jarPath(g)}" fill="none" stroke="url(#tr-edge)" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M${x + 6} ${top + neck * 2 + g.cell * 0.55}V${bottom - g.cell * 0.9}" stroke="#fff" stroke-width="${streak}" stroke-linecap="round" opacity="0.32"/>` +
      `<path d="M${x + 7} ${top + neck * 2 + 6}Q${x + 10} ${top + neck * 1.35} ${x + w * 0.14} ${top + neck * 1.25}" fill="none" stroke="#fff" stroke-width="${streak}" stroke-linecap="round" opacity="0.6"/>` +
      `<g class="cork"><path d="M${cx - cw / 2} ${top - ch * 0.45 + 4}q0 -4 4 -4H${cx + cw / 2 - 4}q4 0 4 4L${cx + cw / 2 - cw * 0.07} ${top + ch * 0.55}H${cx - cw / 2 + cw * 0.07}Z" fill="url(#tr-cork)"/><ellipse cx="${cx}" cy="${top - ch * 0.45 + 3}" rx="${cw / 2 - 2}" ry="${Math.max(2.5, ch * 0.11)}" fill="#ffd9a8"/></g>` +
      `<rect x="${cx - half - 6}" y="${top - lip * 0.35}" width="${2 * half + 12}" height="${lip}" rx="${lip / 2}" fill="url(#tr-lip)"/>` +
      `<path d="M${cx - half + 2} ${top - lip * 0.35 + 2.5}h${half * 0.7}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.6"/>`,
  );
}

/** One arm of light or water from a source. `len` is in cells, measured from the middle of the source. */
export interface Beam {
  readonly key: string;
  readonly kind: 'light' | 'mint' | 'water';
  readonly from: number;
  readonly dir: number;
  readonly len: number;
  /** The space of the tall thing that stops a lamp's light. */
  readonly stop: number | null;
}

export function beams(board: readonly string[], rays: Rays): Beam[] {
  const out: Beam[] = [];
  board.forEach((ch, i) => {
    at(rays, i).forEach((ray, dir) => {
      if (ch === 'L') {
        let len = 0.5;
        let stop: number | null = null;
        for (const j of ray) {
          const c = at(board, j);
          if (isFlat(c)) len++;
          else {
            len += isPlant(c) ? 0.4 : 0.02;
            stop = j;
            break;
          }
        }
        out.push({ key: `L${i}-${dir}`, kind: 'light', from: i, dir, len: Math.min(len, ray.length + 0.5), stop });
      }
      const next = ray[0];
      if (next === undefined || board[next] === '#') return;
      if (ch === 'g') out.push({ key: `g${i}-${dir}`, kind: 'mint', from: i, dir, len: 1.1, stop: next });
      if (wets(ch)) out.push({ key: `w${i}-${dir}`, kind: 'water', from: i, dir, len: 1, stop: next });
    });
  });
  return out;
}

export function middle(g: Geometry, i: number): readonly [number, number] {
  return [g.bx + ((i % g.w) + 0.5) * g.cell, g.by + (Math.floor(i / g.w) + 0.5) * g.cell];
}

const band = (
  x: number,
  y: number,
  dx: number,
  dy: number,
  len: number,
  wide: number,
  fill: string,
  o: number,
): string =>
  `<rect x="${Math.min(x, x + dx * len) - (dy ? wide / 2 : 0)}" y="${Math.min(y, y + dy * len) - (dx ? wide / 2 : 0)}" width="${dx ? len : wide}" height="${dy ? len : wide}" rx="${wide / 2}" fill="${fill}" opacity="${o}"/>`;

/** The group is scaled from the source when it grows, so its origin is set there. */
export function drawBeam(g: Geometry, b: Beam): string {
  const c = g.cell;
  const [x, y] = middle(g, b.from);
  const [dx, dy] = at(DIRECTIONS, b.dir);
  const len = b.len * c;
  let body: string;
  if (b.kind === 'light') {
    body =
      band(x, y, dx, dy, len, c * 0.52, '#ffae1a', 0.22) +
      band(x, y, dx, dy, len, c * 0.3, '#ffc34d', 0.36) +
      band(x, y, dx, dy, len, c * 0.1, '#fff3b8', 0.7);
    if (b.stop !== null)
      body += `<circle cx="${x + dx * len}" cy="${y + dy * len}" r="${c * 0.3}" fill="url(#tr-sun)"/>`;
  } else if (b.kind === 'mint') {
    body = band(x, y, dx, dy, len, c * 0.46, '#62f0d0', 0.4) + band(x, y, dx, dy, len, c * 0.14, '#d6fff2', 0.65);
  } else {
    const [tx, ty] = middle(g, b.stop ?? b.from);
    body =
      `<ellipse cx="${tx}" cy="${ty + c * 0.1}" rx="${c * 0.48}" ry="${c * 0.42}" fill="url(#tr-blue)"/>` +
      band(x, y, dx, dy, len, c * 0.2, '#3f97ff', 0.85) +
      band(x, y, dx, dy, len, c * 0.07, '#bfe6ff', 0.9) +
      `<path d="M${tx - c * 0.24} ${ty + c * 0.14}q${c * 0.08} ${-c * 0.07} ${c * 0.16} 0t${c * 0.16} 0t${c * 0.16} 0" fill="none" stroke="#d8f0ff" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `<g data-key="${b.key}" style="transform-origin:${x}px ${y}px">${body}</g>`;
}
