/** Line icons, drawn around 0,0 in a 28 unit box. */
const PATHS = {
  undo: 'M-3 -8L-10 -1L-3 6M-10 -1H4a6.5 6.5 0 010 13H-1',
  hint: 'M-4 7H4M-2.5 11H2.5M-4 3c0-3.5-4-4.5-4-9a8 8 0 0116 0c0 4.500-4 5.500-4 9',
  menu: 'M-8 -6H8M-8 0H8M-8 6H8',
  plus: 'M0 -9V9M-9 0H9',
  restart: 'M8 0a8 8 0 11-2.500 -5.800L9 -3M9 -9V-3H3',
  home: 'M-9 0L0 -8L9 0M-6 -2V8H6V-2',
  back: 'M4 -8L-4 0L4 8',
  check: 'M-9 1L-3 7L9 -6',
  rotate: 'M-8 0a8 8 0 0113 -6.200L8 -3M8 -9V-3H2M8 1a8 8 0 01-8 7',
  clear: 'M-7 -7L7 7M7 -7L-7 7',
  wait: 'M0 -9a9 9 0 100 18a9 9 0 000 -18M0 -5V0L4 2',
  next: 'M-4 -8L4 0L-4 8',
} as const;

export type Icon = keyof typeof PATHS;

export function icon(name: Icon): string {
  return `<svg class="icon" viewBox="-14 -14 28 28" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
}
