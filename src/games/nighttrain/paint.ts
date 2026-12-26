/** Ember colors for the drawings: three tones of each piece color, and small shared shapes. */
import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';

export interface Tones {
  readonly top: string;
  readonly base: string;
  readonly low: string;
}

export const tones = (hex: string): Tones => ({
  top: mix(hex, color.cream, 0.34),
  base: hex,
  low: mix(hex, color.plumEdge, 0.36),
});

const liquid = (i: number): Tones => tones(at(LIQUIDS, i).hex);

export const RED = liquid(0);
export const BLUE = liquid(1);
export const YELLOW = liquid(2);
export const GREEN = liquid(3);
export const PINK = liquid(4);
export const ORANGE = liquid(5);
export const PURPLE = liquid(6);
export const TEAL = liquid(7);
export const BROWN = liquid(8);
export const CREAM: Tones = { top: '#fffaf2', base: color.label, low: mix(color.label, color.dim, 0.6) };
export const DARK: Tones = tones(mix(color.plum, color.night, 0.45));

export const fill = (d: string, c: string): string => `<path d="${d}" fill="${c}"/>`;
export const line = (d: string, c: string, w: number): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const dot = (x: number, y: number, r: number, c: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const oval = (x: number, y: number, rx: number, ry: number, c: string): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
export const box = (x: number, y: number, w: number, h: number, r: number, c: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
/** The one soft highlight. */
export const shine = (d: string): string =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity="0.55"/>`;
