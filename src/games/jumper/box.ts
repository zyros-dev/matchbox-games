import { FOOT, offset, wrap } from './physics.ts';

export type Kind = 'plain' | 'burn' | 'move' | 'pad' | 'safe';

export interface Box {
  readonly id: number;
  readonly layer: number;
  readonly kind: Kind;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly swing: number;
  readonly rate: number;
  readonly phase: number;
  readonly strength: number;
  lives: number;
  gone: number;
}

export interface Drop {
  readonly x: number;
  readonly y: number;
}

export type Power = 'rocket' | 'spring' | 'lantern' | 'moth';

export const POWERS: readonly Power[] = ['spring', 'lantern', 'rocket', 'moth'];

export interface Item {
  readonly kind: Power;
  readonly x: number;
  readonly y: number;
}

export const placeOf = (box: Box, clock: number): number =>
  box.swing ? wrap(box.x + box.swing * Math.sin(box.phase + clock * box.rate)) : box.x;

export const holds = (box: Box, x: number, clock: number): boolean =>
  box.lives > 0 && Math.abs(offset(placeOf(box, clock), x)) <= box.w / 2 + FOOT;
