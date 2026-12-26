/** The bookcase as HTML: a bay, plank and tags for each shelf, the cat on top and the books in their places. */
import { piece } from '../../components/piece.ts';
import { at } from '../../lib/util.ts';
import { bookArt, cat, chip, lamp, picture, state } from './art.ts';
import type { Layout } from './layout.ts';
import { colorName, type Book, type Level, type Order, type Rule } from './rules.ts';

const box = (x: number, y: number, width: number, height: number): string =>
  `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;

const label = (b: Book): string =>
  `${colorName(b.c)} book, height ${b.h} of 5${b.n ? `, number ${b.n}` : ''}${b.fixed ? ', chained' : ''}`;

function tag(rule: Rule, s: number, r: number, single: boolean): string {
  const art =
    rule.id === 'only'
      ? `<span>Only</span>${rule.set.map(chip).join('')}`
      : `${single && rule.id !== 'num' ? picture(rule.id) : ''}<span>${rule.name}</span>`;
  return piece({ look: 'tag', label: rule.name, data: { s, r }, art: state() + art });
}

/** Shrink the words of a row of tags until they fit under their shelf. */
export function fit(row: HTMLElement): void {
  const over = (): boolean => row.scrollWidth > row.clientWidth;
  for (let size = 15; size > 13 && over(); size--) row.style.fontSize = `${size - 1}px`;
  if (over()) row.classList.add('tight');
}

export function scene(level: Level, order: Order, geo: Layout): string {
  const { board, bays, places, room, w, tall, lift } = geo;
  const shelves = bays
    .map((b, i) => {
      const { rules } = at(level.shelves, i);
      const lines = [1, 2, 3, 4, 5]
        .map((h) => `<i class="line" style="bottom:${Math.round(tall * (0.52 + 0.12 * (h - 1)))}px"></i>`)
        .join('');
      return (
        `<div class="bay" style="${box(b.x, b.y, b.w, b.h)}">${lines}<div class="cone"></div>${b.h > 60 ? lamp() : ''}</div>` +
        `<div class="shine" style="${box(b.x, b.y, b.w, b.h)}"></div>` +
        `<div class="shelf" style="left:${b.x - 3}px;top:${b.y + b.h - 3}px;width:${b.w + 6}px"></div>` +
        `<div class="tags" style="${box(b.x, b.y + b.h + geo.under - geo.tag, b.w, geo.tag)}">${rules.map((r, j) => tag(r, i, j, rules.length < 2)).join('')}</div>`
      );
    })
    .join('');

  const height = Math.min(54, geo.over - 2);
  const width = (height * 130) / 60;
  const sleeper =
    height > 30
      ? `<div class="cat" style="${box(board.x + board.w - width - 18, board.y - height + 2, width, height)}">${cat()}</div>`
      : '';

  const books = order
    .map((id, p) => {
      const b = at(level.books, id);
      const spot = at(places, p);
      return piece({
        look: `bk dragged${b.fixed ? ' chained' : ''}`,
        label: label(b),
        data: { b: id },
        art: bookArt(b, w, room, tall),
        style: `width:${w}px;height:${room}px;left:${spot.x}px;top:${spot.y}px`,
        tick: false,
      });
    })
    .join('');

  return `<div class="case" style="${box(board.x, board.y, board.w, board.h)}"></div><div class="books" style="--lift:${lift}px">${shelves}${sleeper}${books}</div>`;
}
