import { calmMotion } from '../lib/util.ts';
import { land, pop, shake } from './motion.ts';
import { sound } from './sound.ts';
import { buzz, landing } from './haptics.ts';
import type { Sparks } from './sparks.ts';

type Piece = HTMLElement | SVGElement;

export const feel = {
  pick: (piece: Piece): void => {
    pop(piece, 1.08);
    sound.pick();
    buzz(8);
  },
  over: (): void => {
    landing();
  },
  drop: (): void => {
    sound.drop();
  },
  place: (piece: Piece): void => {
    land(piece);
    sound.place();
    buzz(12);
  },
  refuse: (piece: Piece): void => {
    shake(piece);
    sound.no();
    buzz(20);
  },
  finish: (piece: Piece, nth: number, sparks: Sparks, colors: readonly string[]): void => {
    pop(piece, 1.16);
    sound.cork(nth);
    buzz(30);
    if (calmMotion()) return;
    const box = piece.getBoundingClientRect();
    sparks.burst({ x: box.x + box.width / 2, y: box.y + box.height / 2, count: 16, colors, speed: 260 });
  },
} as const;
