import { mix } from '../lib/util.ts';

export const RED = '#e5304c';
export const AMBER = '#ffae1a';
export const TEAL = '#12b5a2';
export const BLUE = '#3566f5';
export const VIOLET = '#9447f2';
export const GREEN = '#5fb82a';
export const DARK = '#4b1c3c';
export const WHITE = '#ffffff';
export const WOOD = '#b97d4d';

export const dot = (x: number, y: number, r: number, f: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
export const ball = (x: number, y: number, r: number, f: string): string =>
  dot(x, y, r, mix(f, '#2a0030', 0.22)) +
  dot(x, y - r * 0.08, r * 0.92, f) +
  `<ellipse cx="${x - r * 0.3}" cy="${y - r * 0.45}" rx="${r * 0.3}" ry="${r * 0.18}" fill="#fff" opacity=".55" transform="rotate(-30 ${x - r * 0.3} ${y - r * 0.45})"/>`;
export const flat = (x: number, y: number, w: number, h: number, f: string, r = 4): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
export const block = (x: number, y: number, w: number, h: number, f: string, r = 6): string =>
  flat(x, y, w, h, mix(f, '#2a0030', 0.3), r) +
  flat(x, y, w, h - 4, f, r) +
  flat(x + r, y + 1.6, w - r * 2, 1.8, 'rgba(255,255,255,.5)', 1);
export const line = (d: string, s: string, w = 5): string =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const shape = (d: string, f: string): string => `<path d="${d}" fill="${f}"/>`;
export const letter = (x: number, y: number, s: string, f: string, size = 26): string =>
  `<text x="${x}" y="${y}" font-family="Nunito" font-weight="900" font-size="${size}" fill="${f}" text-anchor="middle">${s}</text>`;
export const turn = (angle: number, x: number, y: number, inner: string): string =>
  `<g transform="rotate(${angle} ${x} ${y})">${inner}</g>`;
