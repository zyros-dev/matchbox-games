import { at, mix } from '../../lib/util.ts';
import { color, LIQUIDS, type Mark } from '../../theme.ts';
import {
  capacityOf,
  DIR_ANGLE,
  isHorizontal,
  stepOf,
  type Dir,
  type Level,
  type Parked,
  type Vehicle,
  type VehicleLen,
} from './rules.ts';

export const CELL = 100;
export const VISIBLE_QUEUE = 8;

const GLASS = '#251034';
const GLASS_EDGE = '#180823';
const SHINE = '#c4d2ff';
const TYRE = '#1a0820';
const SHADE = '#2a0030';
const HEADLIGHT = '#fff6cf';
const TAILLIGHT = '#ff5a52';

const MARKS: Record<Mark, string> = {
  circle: 'M10 4a6 6 0 100 12 6 6 0 000-12z',
  triangle: 'M10 3.5L17 16H3z',
  square: 'M4.5 4.5h11v11h-11z',
  diamond: 'M10 2.5L16.5 10 10 17.5 3.5 10z',
  star: 'M10 2.5l2.3 4.9 5.3.6-3.9 3.7 1 5.3-4.7-2.6L5.3 17l1-5.3L2.4 8l5.3-.6z',
  cross: 'M7.5 3.5h5v4h4v5h-4v4h-5v-4h-4v-5h4z',
  ring: 'M10 3a7 7 0 100 14 7 7 0 000-14zM10 7a3 3 0 110 6 3 3 0 010-6z',
  bar: 'M3 7.5h14v5H3z',
  moon: 'M12 3a7 7 0 100 14A9 9 0 0112 3z',
  drop: 'M10 2.5c3 4 5 6.3 5 9a5 5 0 01-10 0c0-2.7 2-5 5-9z',
};

const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, extra = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${extra}/>`;

const dot = (cx: number, cy: number, r: number, fill: string, extra = ''): string =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${extra}/>`;

export const hexOf = (c: number): string => at(LIQUIDS, c % LIQUIDS.length).hex;
export const nameOf = (c: number): string => at(LIQUIDS, c % LIQUIDS.length).name;
export const markOf = (c: number): Mark => at(LIQUIDS, c % LIQUIDS.length).mark;

export const kindName = (len: VehicleLen): string => (len === 1 ? 'mini' : len === 2 ? 'car' : 'bus');

export const dirName = (dir: Dir): string => ({ N: 'up', E: 'right', S: 'down', W: 'left' })[dir];

function markSvg(x: number, y: number, scale: number, c: number): string {
  return `<path transform="translate(${x - 10 * scale} ${y - 10 * scale}) scale(${scale})" d="${MARKS[markOf(c)]}" fill="#fff" fill-rule="evenodd" stroke="rgba(26,8,28,.75)" stroke-width="1.8" paint-order="stroke"/>`;
}

export function passengerArt(c: number, front: boolean): string {
  const hex = hexOf(c);
  const foot = mix(hex, SHADE, 0.48);
  const halo = front
    ? `<circle class="bg-front-halo" cx="30" cy="36" r="27" fill="${color.glowTop}" opacity="0.38"/>`
    : '';
  return `<svg viewBox="0 0 60 66" aria-hidden="true">
${halo}
<ellipse cx="30" cy="56" rx="18" ry="6" fill="${color.shadow}" opacity="0.45"/>
${rect(12, 30, 36, 26, 13, foot)}
${rect(12, 26, 36, 25, 13, hex)}
${rect(19, 28, 22, 4, 2, '#fff', ' opacity="0.35"')}
${markSvg(30, 41, 0.96, c)}
${dot(30, 20, 12, mix(color.cream, color.woodLow, 0.25))}
${dot(30, 18, 11.5, color.cream)}
<ellipse cx="26" cy="14" rx="4" ry="2.2" fill="#fff" opacity="0.55" transform="rotate(-20 26 14)"/>
</svg>`;
}

function mirrors(x: number, spread: number, low: string): string {
  return rect(x, -spread - 9, 11, 10, 4, low) + rect(x, spread - 1, 11, 10, 4, low);
}

function lamps(half: number, wide: number, backBig: boolean): string {
  const ly = wide - 22;
  const fh = 15;
  const bh = backBig ? 15 : 13;
  return (
    rect(half - 8, -ly, 8, fh, 3.5, HEADLIGHT) +
    rect(half - 8, ly - fh, 8, fh, 3.5, HEADLIGHT) +
    rect(half - 4, -ly + 2, 4, fh - 4, 2, '#fff', ' opacity="0.9"') +
    rect(half - 4, ly - fh + 2, 4, fh - 4, 2, '#fff', ' opacity="0.9"') +
    rect(-half, -ly + 1, 6, bh, 3, TAILLIGHT) +
    rect(-half, ly - bh - 1, 6, bh, 3, TAILLIGHT)
  );
}

function bodyShell(
  half: number,
  bw: number,
  bh: number,
  r: number,
  hex: string,
  foot: string,
  wheelXs: readonly number[],
): string {
  const tyreW = bw < 100 ? 22 : 28;
  const wheels = wheelXs
    .map((wx) => rect(wx, -bh / 2 - 7, tyreW, 13, 5, TYRE) + rect(wx, bh / 2 - 6, tyreW, 13, 5, TYRE))
    .join('');
  return (
    rect(-half + 3, -bh / 2 + 13, bw - 2, bh - 2, r, color.shadow, ' opacity="0.46"') +
    wheels +
    rect(-half, -bh / 2 + 8, bw, bh, r, foot) +
    rect(-half, -bh / 2, bw, bh, r, hex) +
    rect(-half, -bh / 2, bw, bh, r, 'url(#bg-gloss)') +
    rect(-half + 12, -bh / 2 + 3.5, bw - 24, 4, 2, '#fff', ' opacity="0.44"')
  );
}

function windscreen(x: number, w: number, bh: number, front: boolean): string {
  const gh = bh - 18;
  const gy = -gh / 2;
  const r = front ? 9 : 7;
  return (
    rect(x, gy, w, gh, r, GLASS_EDGE) +
    rect(x + 1.5, gy + 1.5, w - 3, gh - 3, Math.max(3, r - 1), GLASS) +
    (front
      ? rect(x + w - 8, gy + 6, 4.5, gh * 0.44, 2, SHINE, ' opacity="0.72"') +
        rect(x + w - 13, gy + 7, 2.5, gh * 0.28, 1.2, SHINE, ' opacity="0.38"')
      : rect(x + 3.5, gy + 6, 3.8, gh * 0.36, 1.8, SHINE, ' opacity="0.48"'))
  );
}

function directionChevron(x: number): string {
  const d = `M${x - 10} -10L${x + 2} 0L${x - 10} 10`;
  return (
    `<path d="${d}" fill="none" stroke="rgba(20,6,24,.72)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

function carRoofDetails(len: VehicleLen, half: number, bw: number, bh: number, hex: string): string {
  const top = mix(hex, '#ffffff', 0.26);
  const low = mix(hex, color.night, 0.36);
  const cabin = mix(hex, '#ffffff', 0.14);

  if (len === 1) {
    return (
      mirrors(6, bh / 2, low) +
      lamps(half, bh / 2 + 12, false) +
      windscreen(half - 32, 16, bh, true) +
      windscreen(-half + 10, 12, bh - 4, false) +
      rect(-half + 20, -bh / 2 + 12, bw - 48, bh - 24, 10, top) +
      rect(-half + 25, -bh / 2 + 16, bw - 58, 5, 2.5, '#fff', ' opacity="0.36"') +
      directionChevron(half - 11)
    );
  }

  if (len === 2) {
    const hoodX = half - 46;
    const rearX = -half + 18;
    return (
      mirrors(22, bh / 2, low) +
      lamps(half, bh / 2 + 14, false) +
      rect(hoodX, -bh / 2 + 12, 34, bh - 24, 10, cabin, ' opacity="0.55"') +
      rect(hoodX + 7, -15, 20, 3, 1.5, low, ' opacity="0.35"') +
      rect(hoodX + 7, 12, 20, 3, 1.5, low, ' opacity="0.35"') +
      rect(rearX, -bh / 2 + 10, 106, bh - 20, 12, GLASS_EDGE) +
      rect(rearX + 4, -bh / 2 + 13, 98, bh - 26, 9, GLASS) +
      windscreen(14, 29, bh, true) +
      windscreen(-half + 18, 22, bh - 2, false) +
      rect(-44, -bh / 2 + 11, 62, bh - 22, 12, top) +
      rect(-36, -bh / 2 + 15, 46, 7, 3.5, '#fff', ' opacity="0.36"') +
      rect(4, -bh / 2 + 13, 3, bh - 26, 1.5, low, ' opacity="0.2"') +
      directionChevron(hoodX + 18)
    );
  }

  const roofX = -half + 12;
  const roofW = bw - 48;
  const sideWin = [-half + 26, -half + 74, -half + 122, -half + 170]
    .map(
      (wx) =>
        rect(wx, -bh / 2 + 2, 34, 8.5, 3, GLASS) +
        rect(wx + 4, -bh / 2 + 3.5, 10, 2.5, 1, SHINE, ' opacity="0.45"') +
        rect(wx, bh / 2 - 10.5, 34, 8.5, 3, GLASS) +
        rect(wx + 4, bh / 2 - 9, 10, 2.5, 1, SHINE, ' opacity="0.35"'),
    )
    .join('');
  const acUnit = (x: number): string =>
    rect(x, -16, 40, 32, 7, mix(color.cream, low, 0.2)) +
    rect(x + 4, -12, 32, 24, 5, color.cream) +
    rect(x + 10, -8, 6, 16, 2.5, low, ' opacity="0.45"') +
    rect(x + 22, -8, 6, 16, 2.5, low, ' opacity="0.45"');
  return (
    mirrors(half - 34, bh / 2, low) +
    lamps(half, bh / 2 + 14, true) +
    windscreen(half - 34, 24, bh, true) +
    rect(-half + 6, -bh / 2 + 12, 8, bh - 24, 4, GLASS) +
    rect(roofX, -bh / 2 + 8, roofW, bh - 16, 13, top) +
    rect(roofX + 10, -bh / 2 + 12, roofW - 20, 6, 3, '#fff', ' opacity="0.36"') +
    sideWin +
    acUnit(-half + 34) +
    acUnit(half - 114) +
    directionChevron(half - 46)
  );
}

const DEFS = `<defs><linearGradient id="bg-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${color.deep}" stop-opacity=".28"/></linearGradient></defs>`;

export function vehicleArt(v: Pick<Vehicle, 'len' | 'dir' | 'color'>): string {
  const flat = isHorizontal(v.dir);
  const L = v.len * CELL;
  const vw = flat ? L : CELL;
  const vh = flat ? CELL : L;
  const hex = hexOf(v.color);
  const foot = mix(hex, SHADE, 0.52);
  const pad = v.len === 1 ? 8 : 7;
  const bw = L - pad * 2;
  const bh = v.len === 3 ? 78 : 74;
  const half = bw / 2;
  const r = v.len === 3 ? 20 : 23;
  const wheelXs = v.len === 1 ? [-12] : v.len === 3 ? [half - 48, -half + 20] : [half - 42, -half + 16];
  const cx = vw / 2;
  const cy = vh / 2;
  const angle = DIR_ANGLE[v.dir];
  const badgeScale = v.len === 1 ? 0.78 : 0.94;
  const shiftBack = v.len === 1 ? -14 : v.len === 2 ? -14 : -10;
  const [dx, dy] = stepOf(v.dir);
  const bx = cx + dx * shiftBack;
  const by = cy + dy * shiftBack;

  const inner = bodyShell(half, bw, bh, r, hex, foot, wheelXs) + carRoofDetails(v.len, half, bw, bh, hex);
  const badge = dot(bx, by, v.len === 1 ? 11.5 : 13.5, mix(hex, SHADE, 0.42)) + markSvg(bx, by, badgeScale, v.color);

  return `<svg viewBox="0 0 ${vw} ${vh}" aria-hidden="true">${DEFS}<g transform="translate(${cx} ${cy}) rotate(${angle})">${inner}</g>${badge}</svg>`;
}

function seatDots(len: VehicleLen, filled: number, hex: string, x0: number, y0: number, w: number, h: number): string {
  const cap = capacityOf(len);
  const cols = len;
  const rows = 2;
  const gapX = w / (cols + 0.35);
  const gapY = h / (rows + 0.35);
  const r = Math.min(gapX, gapY) * 0.38;
  const emptyFill = mix(hex, SHADE, 0.65);
  let out = '';
  for (let i = 0; i < cap; i++) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    const cx = x0 + (col + 0.68) * gapX;
    const cy = y0 + (row + 0.68) * gapY;
    if (i < filled) {
      out +=
        dot(cx, cy + 1.5, r * 1.04, mix(hex, SHADE, 0.35)) +
        dot(cx, cy, r * 1.04, color.cream) +
        dot(cx, cy - r * 0.1, r * 0.56, mix(hex, '#ffffff', 0.22));
    } else {
      out += dot(cx, cy, r, emptyFill) + dot(cx, cy - r * 0.22, r * 0.36, color.deep, ' opacity="0.4"');
    }
  }
  return out;
}

export function parkedArt(p: Parked): string {
  const len: VehicleLen = p.cap === 2 ? 1 : p.cap === 4 ? 2 : 3;
  const hex = hexOf(p.color);
  const foot = mix(hex, SHADE, 0.52);
  const low = mix(hex, color.night, 0.35);
  const top = mix(hex, '#ffffff', 0.22);
  const w = 144;
  const h = 94;
  const bodyW = len === 1 ? 102 : len === 2 ? 122 : 132;
  const bodyX = (w - bodyW) / 2;
  const bodyY = 8;
  const bodyH = 64;
  const roofW = bodyW - 34;
  const full = p.filled >= p.cap;
  const badgeX = bodyX + bodyW - 18;
  const badgeY = bodyY + bodyH / 2;
  const seats = seatDots(len, p.filled, hex, bodyX + 10, bodyY + 12, roofW - 14, bodyH - 24);
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${DEFS}
${rect(bodyX + 2, bodyY + 10, bodyW - 2, bodyH - 2, 18, color.shadow, ' opacity="0.44"')}
${rect(bodyX + 14, bodyY - 5, 22, 11, 4, TYRE)}
${rect(bodyX + bodyW - 36, bodyY - 5, 22, 11, 4, TYRE)}
${rect(bodyX + 14, bodyY + bodyH - 6, 22, 11, 4, TYRE)}
${rect(bodyX + bodyW - 36, bodyY + bodyH - 6, 22, 11, 4, TYRE)}
${rect(bodyX + bodyW - 28, bodyY - 7, 10, 8, 3, low)}
${rect(bodyX + bodyW - 28, bodyY + bodyH - 1, 10, 8, 3, low)}
${rect(bodyX, bodyY + 7, bodyW, bodyH, 18, foot)}
${rect(bodyX, bodyY, bodyW, bodyH, 18, full ? mix(hex, color.glowTop, 0.3) : hex)}
${rect(bodyX, bodyY, bodyW, bodyH, 18, 'url(#bg-gloss)')}
${rect(bodyX + bodyW - 6, bodyY + 10, 6, 12, 2.5, HEADLIGHT)}
${rect(bodyX + bodyW - 6, bodyY + bodyH - 22, 6, 12, 2.5, HEADLIGHT)}
${rect(bodyX + 12, bodyY + 3, bodyW - 24, 4, 2, '#fff', ' opacity="0.42"')}
${rect(bodyX + bodyW - 30, bodyY + 9, 20, bodyH - 18, 7, GLASS)}
${rect(bodyX + bodyW - 18, bodyY + 14, 4, 15, 2, SHINE, ' opacity="0.65"')}
${rect(bodyX + 7, bodyY + 8, roofW, bodyH - 16, 10, top)}
${seats}
${dot(badgeX, badgeY, 13.5, mix(hex, SHADE, 0.4))}
${markSvg(badgeX, badgeY, 0.96, p.color)}
${rect(w / 2 - 24, h - 22, 48, 20, 10, mix(color.plumEdge, color.deep, 0.5))}
<text x="${w / 2}" y="${h - 7}" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="14" fill="${color.cream}">${p.filled}/${p.cap}</text>
</svg>`;
}

function planterArt(x: number, y: number): string {
  return (
    dot(x + 3, y + 12, 36, color.shadow, ' opacity="0.42"') +
    dot(x, y + 7, 35, color.woodLow) +
    dot(x, y, 35, color.wood) +
    dot(x, y, 26, color.woodLow) +
    dot(x - 10, y - 8, 18, '#3f7d55') +
    dot(x + 11, y - 7, 17, '#3f7d55') +
    dot(x + 7, y + 10, 17, '#3f7d55') +
    dot(x - 11, y + 9, 15, '#3f7d55') +
    dot(x - 2, y - 5, 16, '#5ea36a') +
    dot(x - 7, y - 10, 6, '#9bd08a')
  );
}

export function lotBoardArt(L: Level): string {
  const vw = L.w * CELL;
  const vh = L.h * CELL;
  let cells = '';
  for (let y = 0; y < L.h; y++) {
    for (let x = 0; x < L.w; x++) {
      cells += rect(x * CELL + 5, y * CELL + 5, CELL - 10, CELL - 10, 18, color.shadow, ' opacity="0.46"');
    }
  }
  const cornerLamps = [
    [10, 10],
    [vw - 10, 10],
    [10, vh - 10],
    [vw - 10, vh - 10],
  ]
    .map(([x = 0, y = 0]) => dot(x, y, 5, color.glowTop, ' opacity="0.7"'))
    .join('');
  const walls = L.walls
    .map((cell) => {
      const cx = (cell % L.w) * CELL + CELL / 2;
      const cy = Math.floor(cell / L.w) * CELL + CELL / 2;
      return planterArt(cx, cy);
    })
    .join('');
  return `<svg viewBox="0 0 ${vw} ${vh}" aria-hidden="true">${cells}${cornerLamps}${walls}</svg>`;
}

export function lessonArt(kind: 'basics' | 'buses' | 'planters'): string {
  if (kind === 'basics') {
    const p1 = `<svg x="20" y="10" width="60" height="66" viewBox="0 0 60 66">${passengerArt(0, true).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const p2 = `<svg x="82" y="14" width="54" height="60" viewBox="0 0 60 66">${passengerArt(1, false).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const c1 = `<svg x="182" y="10" width="140" height="70" viewBox="0 0 200 100">${vehicleArt({ len: 2, dir: 'E', color: 0 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const arrow = `<path d="M148 45h24m-8-9l9 9-9 9" fill="none" stroke="${color.glow}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<svg viewBox="0 0 340 90" width="220" aria-hidden="true">${p1}${p2}${arrow}${c1}</svg>`;
  }
  if (kind === 'buses') {
    const mini = `<svg x="8" y="12" width="66" height="66" viewBox="0 0 100 100">${vehicleArt({ len: 1, dir: 'N', color: 2 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const car = `<svg x="82" y="12" width="110" height="66" viewBox="0 0 200 100">${vehicleArt({ len: 2, dir: 'E', color: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    const bus = `<svg x="198" y="12" width="140" height="66" viewBox="0 0 300 100">${vehicleArt({ len: 3, dir: 'E', color: 0 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    return `<svg viewBox="0 0 346 90" width="230" aria-hidden="true">${mini}${car}${bus}</svg>`;
  }
  const tree = `<svg x="148" y="8" width="74" height="74" viewBox="0 0 100 100">${planterArt(50, 50)}</svg>`;
  const left = `<svg x="18" y="14" width="120" height="60" viewBox="0 0 200 100">${vehicleArt({ len: 2, dir: 'N', color: 0 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  const right = `<svg x="228" y="14" width="120" height="60" viewBox="0 0 200 100">${vehicleArt({ len: 2, dir: 'E', color: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  return `<svg viewBox="0 0 366 90" width="220" aria-hidden="true">${left}${tree}${right}</svg>`;
}
