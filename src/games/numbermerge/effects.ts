/** What a merge and a match look like. Pictures only: the position is already saved. */
import { EMBERS, type Sparks } from '../../feel/sparks.ts';
import { tone } from '../../feel/sound.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { signArt } from './art.ts';
import type { Spot } from './layout.ts';
import type { Op } from './rules.ts';

/** How long two marbles take to meet. */
export const MEET = 170;

const clink = (): void => {
  tone({ from: 2350, length: 0.09, loud: 0.06 });
  tone({ from: 3520, length: 0.14, loud: 0.025, wait: 0.02 });
};

/** A tag turns over as its number appears. */
export function flip(tag: HTMLElement, delay: number): void {
  if (calmMotion()) return;
  tag.animate(
    [
      { scale: '1 1', rotate: '0deg' },
      { scale: '0.06 1.08', offset: 0.3 },
      { scale: '1.14 1.1', rotate: '-7deg', offset: 0.65 },
      { scale: '1 1', rotate: '0deg' },
    ],
    { duration: 460, delay },
  );
}

interface Pull {
  readonly stage: HTMLElement;
  readonly sparks: Sparks;
  /** The two marbles that were, already taken off the tray. */
  readonly olds: readonly HTMLElement[];
  /** Where they were seen on the screen. */
  readonly starts: readonly DOMRect[];
  readonly made: HTMLElement;
  /** Where the new marble sits, in stage pixels. */
  readonly end: Spot;
  readonly color: string;
  readonly op: Op;
}

/** Two marbles roll together, squash, and one new marble pops out. */
export function pull({ stage, sparks, olds, starts, made, end, color, op }: Pull): void {
  if (calmMotion()) return;
  const home = stage.getBoundingClientRect();
  olds.forEach((old, i) => {
    const box = at(starts, i);
    const ghost = document.createElement('div');
    ghost.className = 'marble ghost';
    ghost.innerHTML = old.innerHTML;
    ghost.querySelector('.badge')?.remove();
    Object.assign(ghost.style, {
      left: `${box.x - home.x}px`,
      top: `${box.y - home.y}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
    stage.append(ghost);
    const dx = end.x - (box.x - home.x + box.width / 2);
    const dy = end.y - (box.y - home.y + box.height / 2);
    ghost.animate(
      [
        { translate: '0 0', scale: '1 1' },
        { translate: `${dx * 0.85}px ${dy * 0.85}px`, scale: '1 1', offset: 0.6 },
        { translate: `${dx}px ${dy}px`, scale: '1.3 0.7' },
      ],
      { duration: MEET + 40, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
    ).onfinish = () => {
      ghost.remove();
    };
  });
  stampDown(stage, end, op);
  made.animate(
    [
      { scale: '0.3 0.3', opacity: 0 },
      { scale: '1.32 0.74', opacity: 1, offset: 0.3 },
      { scale: '0.88 1.14', offset: 0.62 },
      { scale: '1 1' },
    ],
    { duration: 400, delay: MEET, fill: 'backwards' },
  );
  window.setTimeout(() => {
    if (!made.isConnected) return;
    const box = stage.getBoundingClientRect();
    sparks.burst({ x: box.x + end.x, y: box.y + end.y, count: 18, colors: [color, ...EMBERS], speed: 300, size: 9 });
    clink();
  }, MEET);
}

/** The stamp that was used flies in from its place. */
function stampDown(stage: HTMLElement, end: Spot, op: Op): void {
  const stamp = [...stage.querySelectorAll<HTMLElement>('.stamp.used')].findLast((e) => e.dataset['op'] === op);
  if (!stamp) return;
  const home = stage.getBoundingClientRect();
  const from = stamp.getBoundingClientRect();
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = signArt(op);
  Object.assign(chip.style, { left: `${end.x - 22}px`, top: `${end.y - 22}px`, width: '44px', height: '44px' });
  stage.append(chip);
  const dx = from.x - home.x + from.width / 2 - end.x;
  const dy = from.y - home.y + from.height / 2 - end.y;
  chip.animate(
    [
      { translate: `${dx}px ${dy}px`, scale: 1, opacity: 1 },
      { translate: '0 0', scale: 1.25, opacity: 1, offset: 0.6 },
      { translate: '0 0', scale: 0.4, opacity: 0 },
    ],
    { duration: MEET + 130, easing: 'ease-in-out' },
  ).onfinish = () => {
    chip.remove();
  };
}
