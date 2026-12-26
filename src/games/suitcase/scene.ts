/** The leather suitcase, its lid and the luggage labels, and the tray the loose things lie on. */
import { color } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import { WORN } from './art.ts';
import { trip } from './levels.ts';
import type { View } from './layout.ts';
import type { Case } from './rules.ts';

const { RED, BLUE, YELLOW, GREEN, ORANGE, CREAM, SKY, TAN, TEAL, PINK } = WORN;
const LEATHER = mix(color.wood, TAN, 0.55);
const LEATHER_TOP = mix(LEATHER, color.woodLight, 0.28);
const LEATHER_LOW = mix(LEATHER, color.shadow, 0.22);
const LEATHER_EDGE = mix(LEATHER, color.shadow, 0.55);

const rect = (x: number, y: number, w: number, h: number, r: number, f: string, more = ''): string =>
  `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="${f}" ${more}/>`;
const circ = (x: number, y: number, r: number, f: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d: string, f: string): string => `<path d="${d}" fill="${f}"/>`;
const line = (d: string, c: string, w: number, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const stitched = (x: number, y: number, w: number, h: number, r: number, c: string): string =>
  `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 6"/>`;

const SHADE = `<defs><linearGradient id="sc-leather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LEATHER_TOP}"/><stop offset="0.3" stop-color="${LEATHER}"/><stop offset="1" stop-color="${LEATHER_LOW}"/></linearGradient><linearGradient id="sc-plum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color.plum}"/><stop offset="1" stop-color="${color.plumLow}"/></linearGradient></defs>`;

/** Little pictures for the labels, on a card 120 wide and 62 high. */
const SCENES: Readonly<Record<string, readonly [sky: string, picture: string]>> = {
  sun: [ORANGE, circ(60, 36, 19, YELLOW) + path('M0 44H120V62H0Z', BLUE) + line('M42 52H78', CREAM, 5)],
  peaks: [SKY, path('M0 62L36 18L56 42L80 10L120 62Z', BLUE) + path('M26 30L36 18L46 32ZM68 25L80 10L92 26Z', CREAM)],
  boat: [YELLOW, path('M56 8V40H24Z', RED) + path('M62 14V40H92Z', CREAM) + path('M20 44H100L86 58H34Z', BLUE)],
  tower: [SKY, path('M54 6H66L70 36L84 62H72Q60 42 48 62H36L50 36Z', RED) + line('M49 36H71', CREAM, 5)],
  palm: [
    PINK,
    circ(92, 18, 11, YELLOW) +
      line('M58 62Q68 42 58 22', TAN, 8) +
      line('M58 22Q40 10 26 26M58 22Q76 8 92 28M58 22Q42 24 38 40M58 22Q76 24 80 40', GREEN, 8),
  ],
  bridge: [YELLOW, path('M0 28H120V62H104A16 18 0 0072 62H60A16 18 0 0028 62H0Z', RED) + line('M0 28H120', BLUE, 7)],
  train: [
    GREEN,
    rect(20, 18, 38, 32, 5, RED) +
      rect(52, 28, 48, 22, 9, BLUE) +
      rect(28, 24, 16, 12, 3, CREAM) +
      [34, 62, 88].map((x) => circ(x, 52, 9, color.night)).join(''),
  ],
  columns: [TEAL, path('M18 24L60 6L102 24V30H18Z', CREAM) + line('M32 34V54M60 34V54M88 34V54', CREAM, 11)],
  lighthouse: [BLUE, path('M50 22H70L78 62H42Z', CREAM) + path('M47 36H73L75 48H45Z', RED) + circ(60, 16, 10, YELLOW)],
  pyramids: [ORANGE, circ(24, 17, 9, YELLOW) + path('M34 62L72 12L110 62Z', TAN) + path('M4 62L30 32L56 62Z', CREAM)],
};

/** A luggage label, centred on 0,0, 120 by 92 units. */
export function label(n: number): string {
  const { city, scene } = trip(n);
  const [sky, picture] = SCENES[scene] ?? [ORANGE, ''];
  return `<g transform="translate(-60 -46)">${rect(-4, -1, 128, 98, 12, 'rgb(10 2 14 / 0.4)') + rect(-4, -4, 128, 98, 12, color.label) + rect(0, 0, 120, 62, 8, sky) + picture}<text x="60" y="84" text-anchor="middle" font-size="${city.length > 9 ? 17 : 21}" font-weight="900" fill="${color.glowInk}">${city}</text></g>`;
}

/** Tray, lid, handle, shell, lining and pockets. */
export function drawBack(box: Case, v: View, n: number, W: number, H: number): string {
  const { c, pad, gx, gy, shell, tray, lid } = v;
  const { x, y, w, h } = shell;
  const mid = x + w / 2;
  let s = SHADE;
  // a wooden tray for what is still to pack
  s +=
    rect(tray.x, tray.y + 6, tray.w, tray.h, 24, mix(color.woodLow, color.shadow, 0.4)) +
    rect(tray.x, tray.y, tray.w, tray.h, 24, color.woodLow) +
    rect(tray.x + 14, tray.y + 1, tray.w - 28, 2, 1, color.woodLight, 'opacity="0.25"');
  if (lid) {
    const top = y - lid;
    const k = Math.min(16, w * 0.05);
    const shape = (i: number, d: number): string =>
      `M${x + 6 + i} ${y + 8}L${x + k + i} ${top + d + 14}Q${x + k + i + 2} ${top + d} ${x + k + i + 18} ${top + d}H${x + w - k - i - 18}Q${x + w - k - i - 2} ${top + d} ${x + w - k - i} ${top + d + 14}L${x + w - 6 - i} ${y + 8}Z`;
    let inner =
      path(shape(0, 1), 'url(#sc-leather)') +
      path(shape(9, 10), color.plumLow) +
      line(shape(14, 15), color.dim, 2, 'stroke-dasharray="5 6" opacity="0.7"');
    // labels from the last trips, held by a strap
    const lh = Math.min(lid * 0.66, 70);
    const room = w - 2 * k - 40;
    const count = Math.max(0, Math.min(n - 1, 4, Math.floor(room / (lh * 1.42))));
    if (lh > 30)
      for (let i = 0; i < count; i++) {
        const m = n - count + i;
        const step = Math.min(lh * 1.55, room / Math.max(count, 1));
        inner += `<g transform="translate(${mid + (i - (count - 1) / 2) * step} ${top + lid * 0.52}) rotate(${[-6, 4, -3, 6][m % 4] ?? 0}) scale(${lh / 92})">${label(m)}</g>`;
      }
    const sy = top + lid * 0.78;
    inner +=
      rect(x + k + 8, sy, w - 2 * k - 16, Math.max(5, lid * 0.08), 3, color.wood) +
      rect(mid - 9, sy - 2, 18, Math.max(5, lid * 0.08) + 4, 4, YELLOW);
    s += `<g class="sc-openlid" style="transform-origin:${mid}px ${y + 8}px">${inner}</g>`;
  }
  // handle under the front edge
  const grip = v.handle;
  s += line(
    `M${mid - c * 0.75} ${y + h}v${grip * 0.4}q0 ${grip * 0.45} ${grip * 0.6} ${grip * 0.45}h${c * 1.5 - grip * 1.2}q${grip * 0.6} 0 ${grip * 0.6} ${-grip * 0.45}v${-grip * 0.4}`,
    LEATHER_EDGE,
    Math.max(6, c * 0.14),
  );
  // the shell
  s +=
    rect(x, y + 7, w, h, pad + 10, 'rgb(10 2 14 / 0.5)') +
    rect(x, y + 5, w, h, pad + 8, LEATHER_EDGE) +
    rect(x, y, w, h, pad + 8, 'url(#sc-leather)') +
    rect(x + pad + 4, y + 1.5, w - 2 * pad - 8, 2, 1, color.woodLight) +
    stitched(x + 4.5, y + 4.5, w - 9, h - 9, pad + 4, color.stick);
  // plum lining, one soft sunk square for each space
  s += rect(gx - 5, gy - 5, box.w * c + 10, box.h * c + 10, 12, 'url(#sc-plum)');
  for (let b = 0; b < box.h; b++)
    for (let a = 0; a < box.w; a++) {
      const px = gx + a * c;
      const py = gy + b * c;
      if (at(box.grid, b * box.w + a) === -2)
        // a sewn-in leather pocket
        s +=
          rect(px + 2, py + 2, c - 4, c - 4, c * 0.2, LEATHER_EDGE) +
          rect(px + 2, py + 2, c - 4, c - 8, c * 0.2, LEATHER) +
          stitched(px + c * 0.14, py + c * 0.14, c * 0.72, c * 0.68, c * 0.12, color.stick) +
          circ(px + c / 2, py + c * 0.46, c * 0.11, color.stick);
      else
        s +=
          rect(px + 2, py + 2, c - 4, c - 4, c * 0.2, 'rgb(10 2 14 / 0.42)') +
          rect(px + c * 0.2, py + c - 3, c * 0.6, 1.5, 0.75, color.dim, 'opacity="0.2"');
    }
  if (box.hinge) {
    const hx = gx + box.hinge * c;
    const hw = Math.max(8, c * 0.16);
    s += rect(hx - hw / 2, gy - 6, hw, box.h * c + 12, hw / 2, LEATHER_EDGE);
    for (let b = 0; b < box.h; b++) s += rect(hx - hw / 2, gy + b * c + c * 0.28, hw, c * 0.44, 3, YELLOW);
  }
  return `<svg width="${W}" height="${H}" aria-hidden="true">${s}<g class="sc-spot"></g></svg>`;
}

/** The lid once it is shut, with its two clasps open and this trip's label waiting. */
export function drawLid(v: View, n: number): string {
  const { c, shell, pad } = v;
  const { w, h } = shell;
  const band = (u: number): string => rect(w * u - c * 0.17, 0, c * 0.34, h, 3, LEATHER_EDGE);
  const clasp = (u: number): string => {
    const cw = Math.max(20, c * 0.62);
    const ch = Math.max(18, c * 0.55);
    const px = w * u - cw / 2;
    return (
      rect(px, h - ch * 0.55, cw, ch * 0.7, 6, mix(YELLOW, color.shadow, 0.35)) +
      `<g class="sc-clasp" style="transform-origin:${w * u}px ${h - ch * 0.8}px">${rect(px + 3, h - ch * 0.95, cw - 6, ch, 6, YELLOW) + rect(px + cw * 0.3, h - ch * 0.35, cw * 0.4, ch * 0.18, 2, color.glowInk) + rect(px + 7, h - ch * 0.9, cw - 14, 2.5, 1, CREAM)}</g>`
    );
  };
  const size = Math.min(w * 0.56, h * 0.72) / 128;
  return `<svg width="${w}" height="${h + 12}" viewBox="0 0 ${w} ${h + 12}" aria-hidden="true">${SHADE}${
    rect(0, 6, w, h, pad + 8, LEATHER_EDGE) +
    rect(0, 0, w, h, pad + 8, 'url(#sc-leather)') +
    band(0.16) +
    band(0.84) +
    rect(pad + 4, 2, w - 2 * pad - 8, 2.5, 1, color.woodLight) +
    stitched(5, 5, w - 10, h - 10, pad + 3, color.stick)
  }<g transform="translate(${w / 2} ${h * 0.47})"><g class="sc-label"><g transform="rotate(-6) scale(${size})">${label(n)}</g></g></g>${clasp(0.16) + clasp(0.84)}</svg>`;
}
