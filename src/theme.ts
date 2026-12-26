/** Ember: every color, size and motion value lives here. The build turns `color` into CSS variables. */
export const color = {
  night: '#2c0f30',
  deep: '#140619',
  dusk: '#4a1a3f',
  plum: '#6b2d4c',
  plumLow: '#4b1c3c',
  plumEdge: '#2d0f27',
  line: '#6b3553',
  glow: '#ffae1a',
  glowTop: '#ffc34d',
  glowLow: '#f58f1d',
  glowEdge: '#a84f10',
  glowInk: '#4a1a10',
  cream: '#ffe6d6',
  dim: '#c79bb0',
  label: '#ffe6d0',
  wood: '#8a4149',
  woodLow: '#33142a',
  woodLight: '#ffb59a',
  shadow: '#0a020e',
  stick: '#efc08a',
  stickLow: '#b97d4d',
  hidden: '#1f081c',
} as const;

/** Liquid colors. The order is part of the save format: never reorder, only restyle. */
export const LIQUIDS = [
  { name: 'red', hex: '#e5304c', mark: 'circle' },
  { name: 'blue', hex: '#3566f5', mark: 'triangle' },
  { name: 'yellow', hex: '#ffc929', mark: 'square' },
  { name: 'green', hex: '#6cc72f', mark: 'diamond' },
  { name: 'pink', hex: '#ff8cc0', mark: 'star' },
  { name: 'orange', hex: '#f5701a', mark: 'cross' },
  { name: 'purple', hex: '#9447f2', mark: 'ring' },
  { name: 'teal', hex: '#12b5a2', mark: 'bar' },
  { name: 'brown', hex: '#93583a', mark: 'moon' },
  { name: 'cream', hex: '#fbe9d6', mark: 'drop' },
] as const;

export type Mark = (typeof LIQUIDS)[number]['mark'];

/** Spring presets: stiffness and damping, for a mass of one. */
export const spring = {
  lift: { k: 420, d: 19 },
  squash: { k: 520, d: 15 },
  slosh: { k: 150, d: 5.2 },
  pop: { k: 480, d: 17 },
} as const;

/** Times in milliseconds. */
export const time = { reach: 230, perUnit: 150, back: 250, winCard: 850 } as const;

export function cssVariables(): string {
  const lines = Object.entries(color).map(
    ([name, value]) => `  --${name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}: ${value};`,
  );
  return `:root {\n${lines.join('\n')}\n}\n`;
}
