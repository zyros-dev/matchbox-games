import { mix } from '../../lib/util.ts';

export const ART = {
  unlit: '#3d1533',
  warm: '#7c2f2c',
  hot: '#d0621f',
  glow: '#ff7a22',
  flame: '#ff9a3c',
  core: '#ffd257',
  white: '#fff3cf',
  wax: '#ffe6d0',
  waxLow: '#d9a98f',
  wick: '#33142a',
} as const;

export const EMBERS = [ART.core, ART.flame, ART.glow, ART.white] as const;

export const heatOf = (part: number): string => mix(ART.warm, ART.hot, part ** 2);

export const glowDefs = (): string =>
  `<defs><radialGradient id="bf-halo"><stop offset="0" stop-color="${ART.core}" stop-opacity=".85"/>` +
  `<stop offset=".4" stop-color="${ART.glow}" stop-opacity=".4"/>` +
  `<stop offset="1" stop-color="${ART.glow}" stop-opacity="0"/></radialGradient></defs>`;

const flame = (s: number, fill: string): string =>
  `<path d="M0 ${-s}C${s * 0.25} ${-s * 0.55} ${s * 0.68} ${-s * 0.3} ${s * 0.62} ${s * 0.18}` +
  `C${s * 0.58} ${s * 0.72} ${-s * 0.58} ${s * 0.72} ${-s * 0.62} ${s * 0.18}` +
  `C${-s * 0.66} ${-s * 0.2} ${-s * 0.3} ${-s * 0.25} ${-s * 0.28} ${-s * 0.55}` +
  `Q${-s * 0.08} ${-s * 0.4} 0 ${-s}Z" fill="${fill}"/>`;

const ray = (angle: number, c: number): string =>
  `<path class="bf-ray" d="M0 ${-c * 0.37}V${-c * 0.49}" transform="rotate(${angle})" stroke="${ART.white}" stroke-width="3" stroke-linecap="round"/>`;

export const spark = (c: number): string =>
  `<circle r="${c * 0.75}" fill="url(#bf-halo)"/>` +
  `<circle r="${c * 0.27}" fill="${ART.wick}" opacity=".7"/>` +
  `<g class="bf-rays">${[-70, -20, 45, 130, 215].map((a) => ray(a, c)).join('')}</g>` +
  `<g class="bf-flame">${flame(c * 0.4, ART.flame)}<g transform="translate(0 ${c * 0.07})">${flame(c * 0.25, ART.core)}</g>` +
  `<circle cy="${c * 0.12}" r="${c * 0.09}" fill="${ART.white}"/></g>`;

export const candle = (c: number): string =>
  `<ellipse cy="${c * 0.3}" rx="${c * 0.29}" ry="${c * 0.08}" fill="${ART.waxLow}"/>` +
  `<rect x="${-c * 0.17}" y="${-c * 0.1}" width="${c * 0.34}" height="${c * 0.4}" rx="${c * 0.07}" fill="${ART.wax}"/>` +
  `<rect x="${c * 0.05}" y="${-c * 0.08}" width="${c * 0.12}" height="${c * 0.36}" rx="${c * 0.05}" fill="${ART.waxLow}"/>` +
  `<path d="M0 ${-c * 0.1}v${-c * 0.1}" stroke="${ART.wick}" stroke-width="3" stroke-linecap="round"/>` +
  `<g class="bf-lit"><circle cy="${-c * 0.28}" r="${c * 0.45}" fill="url(#bf-halo)"/>` +
  `<g transform="translate(0 ${-c * 0.29})">${flame(c * 0.16, ART.core)}</g></g>`;

export const lessonArt = (withCandle: boolean): string =>
  `<svg viewBox="0 0 150 66" width="180" height="79" aria-hidden="true">${glowDefs()}` +
  [0, 1, 2]
    .map(
      (i) => `<rect x="${9 + i * 45}" y="12" width="42" height="42" rx="11" fill="${i < 2 ? ART.warm : ART.unlit}"/>`,
    )
    .join('') +
  `<path d="M30 33H75" stroke="${ART.flame}" stroke-width="12" stroke-linecap="round"/>` +
  `<path d="M30 33H75" stroke="${ART.core}" stroke-width="5" stroke-linecap="round"/>` +
  `<g transform="translate(75 33)">${spark(42)}</g>` +
  (withCandle
    ? `<g transform="translate(120 35)">${candle(42)}</g>`
    : `<circle cx="120" cy="33" r="4" fill="${ART.waxLow}"/>`) +
  '</svg>';
