import { SLEEVE } from '../../components/game.ts';
import { color } from '../../theme.ts';
import { mix } from '../../lib/util.ts';

export const night = {
  roofSky: '#1b1450',
  roofGlow: '#6a2a63',
  starSky: '#070a26',
  starGlow: '#241a5c',
  house: '#1a0a24',
  houseNear: '#27102e',
  lit: '#ffc34d',
  star: '#fff3cf',
  moon: '#ffedc4',
  moonShade: '#e8c892',
  tray: '#e3a96b',
  trayLow: '#9c6236',
  striker: '#4a2230',
  grit: '#b06f62',
} as const;

const RUN = [SLEEVE.red, SLEEVE.amber, SLEEVE.green, SLEEVE.teal, SLEEVE.blue, SLEEVE.violet] as const;
const EACH = 7;

export interface Paint {
  readonly top: string;
  readonly edge: string;
  readonly left: string;
  readonly right: string;
  readonly tray: string;
  readonly trayShade: string;
}

const paints = new Map<number, Paint>();

export function paintOf(level: number): Paint {
  const known = paints.get(level);
  if (known) return known;
  const spot = level / EACH;
  const from = RUN[Math.floor(spot) % RUN.length] ?? SLEEVE.red;
  const to = RUN[(Math.floor(spot) + 1) % RUN.length] ?? SLEEVE.red;
  const base = mix(from, to, spot % 1);
  const paint = {
    top: mix(base, '#ffffff', 0.07),
    edge: mix(base, '#ffffff', 0.48),
    left: mix(base, color.shadow, 0.14),
    right: mix(base, color.shadow, 0.36),
    tray: mix(night.tray, color.shadow, 0.08),
    trayShade: night.trayLow,
  };
  paints.set(level, paint);
  return paint;
}
