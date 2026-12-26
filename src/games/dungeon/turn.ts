/** The show for one turn: your move, then their strikes, then their steps. The position is already saved. */
import type { Frame } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { pop, shake } from '../../feel/motion.ts';
import { rush, sound, tone } from '../../feel/sound.ts';
import { at } from '../../lib/util.ts';
import { bodyAt, cleared, plans, target, type Move, type Plan, type Pos, type Room } from './rules.ts';
import type { Stage } from './stage.ts';
import { FELL } from './words.ts';

export interface Turn {
  readonly frame: Frame;
  readonly scene: Stage;
  readonly room: Room;
  /** Before the move, and after the whole turn. */
  readonly s: Pos;
  readonly n: Pos;
  /** After your move, and after their strikes. */
  readonly mine: Pos;
  readonly theirs: Pos;
  readonly a: Move;
  /** What the monsters meant to do. */
  readonly plan: readonly Plan[];
  /** Turns taken and turns left, and the fewest that clear the room. */
  readonly used: number;
  readonly left: number;
  readonly best: number;
  readonly tileButton: (tile: number) => HTMLElement;
  readonly burst: (m: number, tile: number) => void;
  /** Rings, dots, buttons and torches again. */
  readonly refresh: () => void;
}

const ARROW =
  '<path d="M-24 0H16" stroke="#ffb59a" stroke-width="8" stroke-linecap="round"/><path d="M14-13L36 0 14 13z" fill="#fff6ee"/>';
const KNIFE =
  '<path d="M-22 0H-4" stroke="#b97d4d" stroke-width="10" stroke-linecap="round"/><path d="M-4-11H16L34 0-4 11z" fill="#f4f1ff"/>';
const BLAZE =
  '<path d="M50 0C70 24 86 40 82 64 78 84 64 90 50 90S18 82 18 62c0-16 14-22 12-36 6 5 10 7 13 5 3-10 5-20 7-31z" fill="#ff7a22"/><path d="M52 36c12 14 18 22 15 34-3 10-9 14-17 14s-17-5-17-17 12-16 19-31z" fill="#ffd257"/>';

export function showTurn(turn: Turn): void {
  const { frame, scene, room, s, n, mine, theirs, a, plan, used, left, best, tileButton, burst, refresh } = turn;
  const kind = a[0] ?? '';
  const aim = target(room, s, a);
  const struck = bodyAt(s, aim);
  const won = cleared(n);

  // Your move. A monster you hit or move loses its turn.
  const active = plan.map((q, m) => ((kind !== 'w' && m === struck) || at(mine.hp, m) === 0 ? null : q));
  let hit = 0;
  if (kind === 'g' && struck >= 0) {
    scene.lunge('hero', s.h, aim, 46);
    hit = 130;
    sound.tick();
  } else if (kind === 'k') {
    scene.lunge('hero', s.h, aim, 46);
    hit = 130;
  } else if (kind === 'n') {
    scene.lunge('hero', s.h, aim, 18);
    scene.shoot(s.h, aim, KNIFE, 150);
    rush(0.16, 900, 1800, 0.12);
    hit = 150;
  } else if (kind === 'h') {
    scene.lunge('hero', s.h, aim, 18);
    scene.shoot(s.h, aim, '<circle r="12" fill="#cfd8ee"/>', 110);
    sound.slide();
    hit = 110;
  } else if (kind === 's') {
    sound.mix();
  }
  scene.pose(mine, kind === 's' ? 'warp' : kind === 'g' ? 'hop' : 'slide', kind === 'k' || kind === 'h' ? hit : 0);
  // A monster killed by your hit stays until the blade arrives.
  let fallen = 0;
  room.kinds.forEach((_, m) => {
    const lostHp = at(s.hp, m) - at(mine.hp, m);
    const moved = mine.p[m] !== s.p[m];
    const dead = at(s.hp, m) > 0 && at(mine.hp, m) === 0;
    if (lostHp <= 0 && !(m === struck && kind !== 'w')) return;
    if (dead) {
      fallen++;
      scene.later(hit + (moved ? 180 : 40), () => {
        burst(m, at(mine.p, m));
        if (room.pit[at(mine.p, m)]) frame.praise(tileButton(at(mine.p, m)), 'Down it goes');
      });
    } else
      scene.later(hit, () => {
        shake(scene.body(m), 10);
        sound.place();
      });
  });
  if (kind === 'g' && struck < 0)
    scene.later(200, () => {
      tone({ from: 260, to: 170, length: 0.07, loud: 0.12 });
    });
  if (kind === 'w') {
    pop(scene.body('hero'), 1.12);
    sound.drop();
  }
  scene.marks(mine, active, false);

  // Their strikes.
  let t = Math.max(230, hit + 150);
  if (active.some((q) => q && 'hit' in q)) {
    scene.later(t, () => {
      scene.strike();
      active.forEach((q, m) => {
        if (!q || !('hit' in q)) return;
        const k = at(room.kinds, m);
        const tile = at(mine.p, m);
        scene.lunge(m, tile, at(q.hit, 0), k === 'a' || k === 'w' ? -18 : 48);
        if (k === 'a') {
          const stop = q.hit.find((i) => i === mine.h || bodyAt(mine, i) >= 0) ?? at(q.hit, q.hit.length - 1);
          scene.shoot(tile, stop, ARROW, 120);
          rush(0.14, 1400, 700, 0.14);
        } else if (k === 'w') {
          for (const i of q.hit) scene.flash(i, BLAZE);
          rush(0.3, 260, 900, 0.22);
        } else tone({ from: 200, to: 90, length: 0.1, loud: 0.14, wave: 'triangle' });
      });
    });
    t += 140;
    scene.later(t, () => {
      scene.pose(theirs, 'slide');
      let friendly = 0;
      room.kinds.forEach((_, m) => {
        const lostHp = at(mine.hp, m) - at(theirs.hp, m);
        if (lostHp <= 0) return;
        if (at(theirs.hp, m) === 0) {
          friendly++;
          burst(m, at(theirs.p, m));
        } else shake(scene.body(m), 10);
      });
      if (friendly && !theirs.down)
        frame.praise(tileButton(theirs.h), fallen + friendly > 1 ? 'Two at once' : 'Friendly fire');
      if (theirs.down) {
        scene.flash(theirs.h, scene.smoke);
        feel.refuse(scene.body('hero'));
        shake(scene.part('.pick').ownerSVGElement ?? frame.stage, 9);
      }
    });
    t += 150;
  }

  // Their steps and new plans.
  scene.later(t, () => {
    scene.pose(n, 'hop');
    scene.marks(n, n.down ? [] : plans(room, n), true);
    refresh();
    if (n.down) {
      const by = active.findIndex((q) => q && 'hit' in q && q.hit.includes(n.h));
      sound.lose();
      frame.say(`${FELL[at(room.kinds, Math.max(0, by))]} Tap Undo.`);
    } else if (!won && left <= 0) {
      sound.lose();
      frame.say('The torch burned out. Tap Undo.');
    } else if (!won && left === 1) frame.say('Last turn of light.');
  });
  if (won) {
    scene.later(t + 80, () => {
      scene.open(true);
      pop(scene.body('hero'), 1.3);
      frame.win(used <= best ? `Cleared in ${used} turns, the fewest.` : `Cleared in ${used} turns. Best is ${best}.`);
    });
  }
}
