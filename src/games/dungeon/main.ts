/** One-room dungeon: connects the rules, the save and the picture. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { feel } from '../../feel/feel.ts';
import { pop } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { TINT } from './art.ts';
import { LESSONS } from './lessons.ts';
import { LEVELS } from './levels.ts';
import {
  bodyAt,
  cleared,
  health,
  ITEMS,
  legal,
  movesOf,
  plans,
  play,
  target,
  type Item,
  type Move,
  type Pos,
} from './rules.ts';
import { begin, read, type Position, type State } from './save.ts';
import { board, fit, listen } from './view.ts';
import { nextMove, solveRoom, type Solved } from './solver.ts';
import { Stage } from './stage.ts';
import { advice, ITEM, NAME, NUDGE, TIP } from './words.ts';
import { showTurn } from './turn.ts';
import './dungeon.css';

function dungeon(frame: () => Frame): Rules {
  let at0: Position = begin(1);
  let stage: Stage | null = null;
  /** The item in your hand, and the move the hint points at. */
  let held: Item | null = null;
  let tip: Move | null = null;
  let solved: Solved | null = null;
  let kills = 0;
  let listening = false;

  const show = (): Stage => {
    if (!stage) throw new Error('No room yet');
    return stage;
  };
  const now = (): Pos => at(at0.past, at0.past.length - 1);
  const left = (): number => at0.turns - at0.moves.length;
  const lost = (): boolean => now().down || (left() <= 0 && !cleared(now()));
  const find = (selector: string): HTMLElement | null => frame().stage.querySelector<HTMLElement>(selector);
  const tileButton = (i: number): HTMLElement => find(`[data-i="${i}"]`) ?? frame().stage;
  const record = (): State => ({ m: at0.moves });

  const name = (i: number): string => {
    const { room } = at0;
    const s = now();
    const m = bodyAt(s, i);
    if (i === s.h) return 'you';
    if (m >= 0) return NAME[at(room.kinds, m)];
    return room.wall[i] ? 'pillar' : room.pit[i] ? 'pit' : 'floor';
  };

  /** Rings for what can be tapped, and dots where you can step. */
  const choices = (): void => {
    const { room } = at0;
    const s = now();
    const list = left() > 0 && !cleared(s) ? movesOf(room, s).filter((a) => a.startsWith(held ?? 'g')) : [];
    let rings = '';
    let dots = '';
    const spot = (i: number): string => `translate(${(i % room.w) * 100} ${Math.floor(i / room.w) * 100})`;
    const ring = (i: number): string =>
      `<g transform="${spot(i)}"><rect x="4" y="4" width="92" height="90" rx="20" fill="none" stroke="var(--night)" stroke-width="16"/><rect x="4" y="4" width="92" height="90" rx="20" fill="none" stroke="var(--glow)" stroke-width="9"/></g>`;
    if (tip !== null && tip !== 'w') rings += ring(target(room, s, tip));
    else
      for (const a of list) {
        const i = target(room, s, a);
        if (held) rings += ring(i);
        else if (bodyAt(s, i) < 0)
          dots += `<circle transform="${spot(i)}" cx="50" cy="50" r="9" fill="var(--cream)" opacity=".6"/>`;
      }
    if (tip === 'w') rings += ring(s.h);
    show().part('.pick').innerHTML = rings;
    show().part('.dots').innerHTML = dots;
  };

  /** Turns, torches, buttons and progress. */
  const status = (): void => {
    const s = now();
    const { room, turns, moves } = at0;
    const n = Math.max(0, left());
    frame().sub(`${n} ${n === 1 ? 'turn' : 'turns'} of light`);
    show().light(n, turns, s.down);
    const total = room.kinds.reduce((sum, k) => sum + health(k), 0);
    const still = s.hp.reduce((sum, h) => sum + Math.max(0, h), 0);
    frame().progress((total - still) / total);
    frame().tool('undo').disabled = !moves.length;
    frame().tool('undo').classList.toggle('call', lost());
    frame()
      .tool('wait')
      .classList.toggle('tip', tip === 'w');
    for (const b of frame().stage.querySelectorAll<HTMLButtonElement>('.item')) {
      const k = b.dataset['k'] as Item;
      const uses = at(s.t, ITEMS.indexOf(k));
      b.disabled = !uses;
      b.setAttribute('aria-pressed', String(held === k));
      b.setAttribute('aria-label', `${ITEM[k].name}, ${uses ? `${uses} left` : 'used'}`);
      const count = b.querySelector('b');
      if (count) count.textContent = String(uses);
    }
    for (const b of frame().stage.querySelectorAll<HTMLElement>('.tile'))
      b.setAttribute(
        'aria-label',
        `Row ${Math.floor(Number(b.dataset['i']) / room.w) + 1}, column ${(Number(b.dataset['i']) % room.w) + 1}: ${name(Number(b.dataset['i']))}`,
      );
  };

  /** Jump to the real position, without any waiting. */
  const settle = (): void => {
    show().hurry();
    const s = now();
    show().pose(s, 'slide');
    show().marks(s, s.down ? [] : plans(at0.room, s), false);
    choices();
    status();
  };

  const refresh = (): void => {
    choices();
    status();
  };

  const burst = (m: number, tile: number): void => {
    pop(show().part('.light'), 1.12);
    feel.finish(tileButton(tile), kills++, frame().sparks, [TINT[at(at0.room.kinds, m)], ...EMBERS]);
  };

  const stuck = (): void => {
    const s = now();
    if (s.down) frame().say('You are down. Tap Undo.');
    else frame().say('The torch is out. Tap Undo.');
    feel.refuse(frame().tool('undo'));
  };

  const act = (a: Move): void => {
    if (frame().over) return;
    show().hurry();
    if (lost()) {
      stuck();
      return;
    }
    const { room, past, moves } = at0;
    const s = now();
    if (!legal(room, s, a)) return;
    const scene = show();
    const film: Pos[] = [];
    const plan = plans(room, s);
    const n = play(room, s, a, film);
    const [mine, theirs] = [at(film, 0), at(film, 1)];
    held = tip = null;
    past.push(n);
    moves.push(a);
    frame().save(record()); // the state first, then the show
    frame().say('');
    scene.part('.pick').innerHTML = '';
    scene.part('.dots').innerHTML = '';
    status();

    showTurn({
      frame: frame(),
      scene,
      room,
      s,
      n,
      mine,
      theirs,
      a,
      plan,
      used: moves.length,
      left: left(),
      best: at0.best,
      tileButton,
      burst,
      refresh,
    });
  };

  const hold = (k: Item): void => {
    if (frame().over) return;
    tip = null;
    settle();
    if (lost()) {
      stuck();
      return;
    }
    const button = find(`[data-k="${k}"]`);
    if (held === k) {
      held = null;
      feel.drop();
      frame().say('');
    } else if (movesOf(at0.room, now()).some((a) => a.startsWith(k))) {
      held = k;
      if (button) feel.pick(button);
      frame().say(ITEM[k].ask);
    } else {
      held = null;
      if (button) feel.refuse(button);
      frame().say(ITEM[k].none);
    }
    choices();
    status();
  };

  const tapTile = (i: number): void => {
    if (frame().over) return;
    show().hurry();
    if (lost()) {
      stuck();
      return;
    }
    const { room } = at0;
    const s = now();
    const move = movesOf(room, s).find((a) => a.startsWith(held ?? 'g') && target(room, s, a) === i);
    if (move !== undefined) {
      act(move);
      return;
    }
    tip = null;
    const m = bodyAt(s, i);
    const what = m >= 0 ? show().body(m) : i === s.h ? show().body('hero') : null;
    if (held) {
      held = null;
      feel.refuse(what ?? tileButton(i));
      frame().say('That is out of reach.');
    } else if (m >= 0) {
      feel.pick(show().body(m));
      frame().say(TIP[at(room.kinds, m)]);
    } else {
      if (what) feel.refuse(what);
      else {
        feel.refuse(show().body('hero'));
      }
      frame().say(
        i === s.h
          ? 'That is you. Press Wait to stay.'
          : room.pit[i]
            ? 'You cannot cross a pit.'
            : room.wall[i]
              ? 'A pillar blocks walking and arrows.'
              : 'Only one step at a time.',
      );
    }
    choices();
    status();
  };

  /** A swipe steps, or uses the item in your hand, that way. */
  const swipe = (d: number): void => {
    if (frame().over) return;
    show().hurry();
    const a = `${held && held !== 's' ? held : 'g'}${d}`;
    if (lost()) stuck();
    else if (legal(at0.room, now(), a)) act(a);
    else {
      feel.refuse(show().body('hero'));
      frame().say('You cannot go that way.');
    }
  };

  const undo = (): void => {
    if (!at0.moves.length || frame().over) return;
    show().hurry();
    at0.past.pop();
    at0.moves.pop();
    held = tip = null;
    frame().save(record());
    frame().say('');
    show().open(false);
    settle();
    sound.drop();
  };

  const solution = (): Solved | null => (solved ??= solveRoom(at0.room, at0.room.start, at0.turns));
  const winning = (s: Pos, turns: number): Move | null => {
    const found = solution();
    return found ? nextMove(found, s, turns) : null;
  };

  const hint = (): void => {
    held = tip = null;
    settle();
    const { room, moves, past } = at0;
    const s = now();
    const a = lost() ? null : winning(s, left());
    if (a === null) {
      let k = 1;
      while (k < moves.length && winning(at(past, past.length - 1 - k), left() + k) === null) k++;
      frame().tool('undo').classList.add('call');
      feel.pick(frame().tool('undo'));
      frame().say(`No way from here. Undo ${k} ${k === 1 ? 'turn' : 'turns'}.`);
      return;
    }
    const d = Number(a[1]);
    const m = bodyAt(s, target(room, s, a));
    tip = a;
    const kind = a[0] ?? '';
    if (kind !== 'g' && kind !== 'w') held = kind as Item;
    choices();
    status();
    sound.pick();
    pop(m >= 0 ? show().body(m) : kind === 'w' ? frame().tool('wait') : show().body('hero'), 1.14);
    frame().say(advice(kind, d, m >= 0 ? NAME[at(room.kinds, m)] : null));
  };

  const layout = (): void => {
    fit(frame().stage, at0.room);
  };

  return {
    id: 'dungeon',
    title: 'One-room dungeon',
    levels: new FixedLevels(LEVELS),
    lessons: LESSONS,
    tools: [
      {
        id: 'wait',
        label: 'Wait',
        icon: 'wait',
        act: () => {
          act('w');
        },
      },
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      stage?.drop();
      held = tip = solved = null;
      at0 = read(saved, level) ?? begin(level);
      kills = 0;
      const { room, moves } = at0;
      frame().stage.innerHTML = board(room, level);
      const svg = frame().stage.querySelector('svg.room');
      if (!(svg instanceof SVGSVGElement)) throw new Error('No room drawn');
      stage = new Stage(svg, room);
      if (!listening) {
        listen(frame().stage, tapTile, swipe, hold);
        listening = true;
      }
      layout();
      settle();
      if (lost()) stuck();
      else if (!moves.length) {
        frame().say(NUDGE[level] ?? '');
        if (!calmMotion()) drop();
      }
      // A save from just before the last blow landed.
      if (cleared(now())) {
        const scene = stage;
        scene.later(0, () => {
          frame().win('');
        });
      }
    },
    resize: layout,
    solve: async () => {
      while (!cleared(now()) && !frame().over) {
        show().hurry();
        const a = lost() ? null : winning(now(), left());
        if (a === null) {
          if (!at0.moves.length) throw new Error('No way to win');
          undo();
          continue;
        }
        if (a === 'w') act(a);
        else {
          if (!a.startsWith('g')) hold(a[0] as Item);
          tapTile(target(at0.room, now(), a));
        }
        await new Promise((resolve) => setTimeout(resolve, 5));
      }
      show().hurry();
    },
  };

  /** Everybody drops into the room at the start. */
  function drop(): void {
    const scene = show();
    const all = [scene.body('hero'), ...at0.room.kinds.map((_, m) => scene.body(m))];
    all.forEach((e, i) => {
      scene.play(
        e,
        [
          { translate: '0 -60px', opacity: 0 },
          { opacity: 1, offset: 0.4 },
          { translate: '0 0', opacity: 1 },
        ],
        360,
        {
          delay: i * 60,
          easing: 'cubic-bezier(0.3, 1.7, 0.5, 1)',
        },
      );
    });
  }
}

void Frame.open(dungeon);
