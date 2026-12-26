export const PAINT: Readonly<Record<string, string>> = {
  r: '#f2495f',
  o: '#ff8a2a',
  y: '#ffd23f',
  g: '#6cc72f',
  t: '#19bfa9',
  b: '#4a7cff',
  v: '#a45cf5',
  p: '#ff8cc0',
  w: '#fbe9d6',
  n: '#b0714a',
};

const tile = (x: number, y: number, on: boolean): string =>
  on
    ? `<rect x="${x}" y="${y}" width="26" height="26" rx="6" fill="#f58f1d"/><rect x="${x}" y="${y}" width="26" height="22" rx="6" fill="#ffc34d"/>`
    : `<rect x="${x}" y="${y}" width="26" height="26" rx="6" fill="#1f081c"/>`;

const number = (x: number, y: number, text: string): string =>
  `<text x="${x}" y="${y}" font-family="Nunito" font-weight="900" font-size="21" fill="#ffe6d6" text-anchor="end">${text}</text>`;

const example = (y: number, clue: string, row: string): string =>
  number(62, y + 20, clue) + Array.from(row, (c, i) => tile(76 + i * 30, y, c === '#')).join('');

export const lessonArt = (): string =>
  `<svg viewBox="0 0 240 110" aria-hidden="true">${example(8, '3', '.###.')}${example(44, '2 1', '##..#')}${example(80, '1 1 1', '#.#.#')}</svg>`;

export const modeArt = (): string =>
  `<span class="halves"><span class="half fill"><svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="3" width="22" height="22" rx="6"/></svg></span><span class="half cross"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M7 7L21 21M21 7L7 21"/></svg></span></span>`;
