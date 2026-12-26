/**
 * How things feel. Every game answers the same event in the same way: movement, sound and touch together.
 * Call these. Do not build your own reactions unless the game has an event that is not here.
 */
import { calmMotion } from '../lib/util.ts';
import { land, pop, shake } from './motion.ts';
import { sound } from './sound.ts';
import { buzz, landing } from './haptics.ts';
import type { Sparks } from './sparks.ts';

type Piece = HTMLElement | SVGElement;

export const feel = {
  /** A piece is picked up or chosen. */
  pick: (piece: Piece): void => {
    pop(piece, 1.08);
    sound.pick();
    buzz(8);
  },
  /** A dragged piece passes over a place where it can land. Call it once for each new place. */
  over: (): void => {
    landing();
  },
  /** A piece is put back without a move. */
  drop: (): void => {
    sound.drop();
  },
  /** A piece reaches a new place. */
  place: (piece: Piece): void => {
    land(piece);
    sound.place();
    buzz(12);
  },
  /** The move is not possible. Say why with `frame.say` if it is not obvious. */
  refuse: (piece: Piece): void => {
    shake(piece);
    sound.no();
    buzz(20);
  },
  /** A real step forward: a part of the level is finished. `nth` counts from 0 and raises the note. */
  finish: (piece: Piece, nth: number, sparks: Sparks, colors: readonly string[]): void => {
    pop(piece, 1.16);
    sound.cork(nth);
    buzz(30);
    if (calmMotion()) return;
    const box = piece.getBoundingClientRect();
    sparks.burst({ x: box.x + box.width / 2, y: box.y + box.height / 2, count: 16, colors, speed: 260 });
  },
} as const;
