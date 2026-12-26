/** How the earth, the food and the red ants answer a dig. */
import type { Frame } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { pop } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { at } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { CRUMBS } from './art.ts';
import type { Board } from './board.ts';
import { fed, GIFT, isDug, type Level, type Par } from './rules.ts';

const PRAISE = ['Yum!', 'Found it!', 'Tasty!', 'Nice dig!'] as const;

/** Loose bits fly out of a square. */
export function burst(frame: Frame, board: Board, i: number, n: number, colors: readonly string[] = CRUMBS): void {
  const [x, y] = board.screen(i);
  const size = board.S * 0.14;
  frame.sparks.burst({ x, y, count: n, colors, look: 'drop', speed: 150, life: 0.55, size, gravity: 700 });
}

/** What a newly dug square does. True when it was food, so that ants can run to it. */
export function reached(frame: Frame, board: Board, L: Level, par: Par, i: number): boolean {
  const k = at(L.kind, i);
  const thing = board.thing(i);
  if (!thing) return false;
  const got = L.foods.filter((f) => isDug(par, f)).length;
  if (k === 'o') {
    feel.finish(thing, got - 1, frame.sparks, EMBERS);
    frame.say('');
    if (!fed(L, par)) frame.praise(thing, at(PRAISE, (got - 1) % PRAISE.length));
    return true;
  }
  if (k === '+') {
    feel.finish(thing, got, frame.sparks, EMBERS);
    frame.praise(thing, `${GIFT} more digs`);
    frame.say(`Honeydew: ${GIFT} more digs.`);
  } else if (k === 's') {
    pop(thing, 1.25);
    sound.unlock();
    buzz(30);
    frame.say('The soldiers chased the red ants off.');
    for (const r of L.rivals) burst(frame, board, r, 8, [color.cream, at(CRUMBS, 0)]);
  }
  return false;
}

/** Stone or a guarded square: the thing in the way shakes, and one line says why. */
export function blocked(frame: Frame, board: Board, L: Level, why: 'stone' | 'guard', c: number): void {
  let thing = board.thing(c);
  if (why === 'guard') {
    // Shake the red ant that watches this square.
    const rival = L.rivals.find((r) => r === c || at(L.nb, r).includes(c));
    thing = rival === undefined ? thing : board.thing(rival);
    frame.say(L.soldier < 0 ? 'The red ants guard that square.' : 'Reach the soldiers to clear the red ants.');
  } else frame.say("Ants can't dig through stone.");
  if (thing) feel.refuse(thing);
}
