/** Ant colony: connects the rules, the save and the picture. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { buzz, hapticSwitch } from '../../feel/haptics.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { Board } from './board.ts';
import { listen, type Hand } from './input.ts';
import { lessons } from './lessons.ts';
import { LEVELS } from './levels.ts';
import { homeward, march, outward } from './march.ts';
import {
  allowed,
  canDig,
  fed,
  fill,
  finish,
  fresh,
  hint,
  isDug,
  isWon,
  parse,
  posted,
  route,
  step,
  used,
  type Level,
} from './rules.ts';
import { blocked, burst, reached } from './react.ts';
import { KEPT, read } from './save.ts';
import { crunch, tumble } from './sounds.ts';
import './ants.css';

interface Stroke {
  /** The tunnels before this drag, for undo. */
  readonly was: number[];
  moved: boolean;
  readonly down: number;
  dug: number;
}

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
const same = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => v === b[i]);

function ants(frame: () => Frame): Rules {
  let L: Level = parse(1);
  let board: Board | null = null;
  let par: number[] = fresh(L);
  let past: number[][] = [];
  let pen = L.nest;
  let level = 1;
  let stroke: Stroke | null = null;
  /** A drag is still going: winning in the middle of one ends it. */
  const dragging = (): boolean => stroke !== null;
  let refused = '';
  /** Set once the stage is listened to. */
  let letGo: (() => void) | null = null;
  /** Stops the walk home, while there is one. */
  let halting: (() => void) | null = null;
  /** Stops the ants that run to food just reached. */
  let visits: (() => void)[] = [];

  const view = (): Board => {
    if (!board) throw new Error('Nothing is drawn yet');
    return board;
  };
  const marching = (): boolean => halting !== null;

  const keep = (): void => {
    const changed = stroke && !same(stroke.was, par);
    frame().save({ par, past: (changed && stroke ? [...past, stroke.was] : past).slice(-KEPT) });
  };

  const counts = (): void => {
    const u = used(L, par);
    const all = allowed(L, par);
    frame().sub(
      u > all ? `${count(u - all, 'dig')} too many` : u === all ? 'No digs left' : `${count(all - u, 'dig')} left`,
    );
    frame().progress(L.foods.filter((i) => isDug(par, i)).length / L.foods.length);
    frame().tool('undo').disabled = !past.length || marching();
  };

  /** Level 1 shows the way with a row of dots until the first dig. */
  const guide = (): void => {
    const fx = view().one('.fx');
    if (!fx) return;
    fx.querySelector('.guide')?.remove();
    if (level !== 1 || used(L, par) > 0) return;
    const plan = finish(
      L,
      par.map((p) => p >= 0),
    );
    const way =
      plan &&
      route(
        L,
        par.map((p) => p >= 0),
        plan.cells,
      );
    if (!way) return;
    const d = way.map((i) => view().xy(i).join(' ')).join('L');
    fx.innerHTML = `<path class="guide" d="M${d}" fill="none" stroke="${color.cream}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0 17"/>`;
  };

  const show = (before: readonly number[] | null = null): void => {
    view().paint(par, before);
    view().scout(par, pen, before !== null);
    guide();
    counts();
  };

  const stopVisits = (): void => {
    for (const stop of visits) stop();
    visits = [];
    for (const i of L.foods) board?.thing(i)?.classList.remove('marching');
  };

  const halt = (): void => {
    halting?.();
    halting = null;
    stopVisits();
  };

  const win = (): void => {
    halt();
    frame().tool('undo').disabled = false;
    const spare = allowed(L, par) - used(L, par);
    const n = L.foods.length;
    const food = n === 1 ? 'The food is' : n === 2 ? 'Both foods are' : `All ${n} foods are`;
    frame().win(`${food} home, ${spare ? `with ${count(spare, 'dig')} to spare` : 'using every dig'}.`);
  };

  /** The walk home: ants go out along the tunnels and each brings a bite back. A tap skips it. */
  const walkHome = (): void => {
    halt();
    stroke = null;
    frame().say('');
    show(par);
    frame().tool('undo').disabled = true;
    if (calmMotion()) {
      win();
      return;
    }
    const fx = view().one('.fx');
    if (!fx) return;
    const walkers = homeward(view(), L, par);
    for (const goal of L.foods) view().thing(goal)?.classList.add('marching');
    for (let k = 0; k < 8; k++) {
      window.setTimeout(
        () => {
          if (marching()) sound.note(k);
        },
        250 + k * 210,
      );
    }
    halting = march(fx, view().S, walkers, () => {
      halting = null;
      win();
    });
  };

  /** Ants run out to food that was just reached. */
  const visit = (goal: number): void => {
    const fx = view().one('.fx');
    const thing = view().thing(goal);
    if (!fx || !thing || calmMotion()) return;
    thing.classList.add('marching');
    visits.push(
      march(fx, view().S, outward(view(), L, par, goal), () => {
        thing.classList.remove('marching');
      }),
    );
  };

  const refuse = (why: 'stone' | 'guard', c: number): void => {
    const key = `${why} ${c}`;
    if (refused === key) return;
    refused = key;
    blocked(frame(), view(), L, why, c);
  };

  /** The digging ant goes to a square next to it. */
  const go = (c: number): boolean => {
    const before = par;
    const s = step(L, par, pen, c);
    if (s.kind === 'blocked') {
      refuse(s.why, c);
      return false;
    }
    par = s.par;
    pen = s.pen;
    if (s.kind === 'moved') {
      view().scout(par, pen, true);
      return true;
    }
    keep();
    stopVisits();
    show(before);
    if (s.kind === 'back') {
      tumble();
      buzz(8);
      const filled = before.findIndex((p, i) => p >= 0 && !isDug(par, i));
      burst(frame(), view(), filled, 6);
      if (s.raided) frame().say('The red ants came back.');
    } else {
      const hard = at(L.kind, c) === '~';
      crunch(stroke ? stroke.dug++ : 0, hard);
      buzz(hard ? 16 : 9);
      burst(frame(), view(), c, hard ? 14 : 8);
      if (reached(frame(), view(), L, par, c)) visit(c);
    }
    if (isWon(L, par)) {
      close();
      walkHome();
    }
    return true;
  };

  /** A drag or a hint is over: remember it for undo. */
  const close = (): void => {
    const s = stroke;
    stroke = null;
    if (!s) return;
    if (!same(s.was, par)) {
      past = [...past, s.was].slice(-KEPT);
      keep();
    }
    counts();
    const over = used(L, par) - allowed(L, par);
    if (!marching() && fed(L, par) && over > 0) {
      frame().say(`All food reached, but ${count(over, 'dig')} too many.`);
      sound.no();
      const tray = view().one('.pips');
      if (tray) shake(tray);
    }
  };

  /** A finger lands on square c. */
  const begin = (c: number): void => {
    refused = '';
    frame().say('');
    if (isDug(par, c)) {
      stroke = { was: [...par], moved: false, down: c, dug: 0 };
      pen = c;
      view().scout(par, pen, true);
      const thing = view().thing(c);
      if (thing) pop(thing, 1.1);
      sound.tick();
      return;
    }
    const near = at(L.nb, c).filter((i) => isDug(par, i));
    if (!near.length) {
      if (at(L.kind, c) === '#') refuse('stone', c);
      else {
        frame().say('Start from the nest or a tunnel.');
        const home = view().thing(L.nest);
        if (home) pop(home, 1.25);
        sound.no();
      }
      return;
    }
    stroke = { was: [...par], moved: true, down: c, dug: 0 };
    pen = near.includes(pen) ? pen : (near.find((i) => !par.includes(i)) ?? at(near, 0));
    go(c);
  };

  const moveTo = (c: number): void => {
    if (!stroke || c === pen) return;
    if (c !== stroke.down) stroke.moved = true;
    if (at(L.nb, pen).includes(c)) {
      go(c);
      return;
    }
    const corner = at(L.nb, pen).filter((i) => at(L.nb, i).includes(c));
    const soldiers = posted(L, par);
    if (corner.length === 2 && (isDug(par, c) || canDig(L, c, soldiers))) {
      const via =
        corner.find((i) => isDug(par, i) && i !== par[pen]) ??
        corner.find((i) => !isDug(par, i) && canDig(L, i, soldiers)) ??
        corner.find((i) => isDug(par, i));
      if (via !== undefined && go(via) && dragging()) go(c);
    } else if (isDug(par, c)) {
      pen = c;
      view().scout(par, pen, true);
    }
  };

  /** A tap on a tunnel fills it in from there to its end. */
  const fillIn = (c: number): void => {
    const up = at(par, c);
    const before = par;
    const f = fill(L, par, c);
    par = f.par;
    pen = isDug(par, up) ? up : isDug(par, pen) ? pen : L.nest;
    keep();
    stopVisits();
    show(before);
    tumble();
    buzz(14);
    before.forEach((p, i) => {
      if (p >= 0 && !isDug(par, i)) burst(frame(), view(), i, 5);
    });
    if (f.raided) frame().say('The red ants came back.');
  };

  const end = (tap: boolean): void => {
    if (!stroke) return;
    if (tap && !stroke.moved) {
      const c = stroke.down;
      if (c === L.nest) frame().say('Drag from the nest to dig a tunnel.');
      else fillIn(c);
    }
    close();
  };

  const undo = (): void => {
    const back = past.at(-1);
    if (!back) return;
    halt();
    const before = par;
    past = past.slice(0, -1);
    par = back;
    pen = L.nest;
    frame().say('');
    frame().save({ par, past });
    show(before);
    tumble();
  };

  /** Dig the next tunnel of a plan that fits, or else fill in what spoils it. */
  const help = (): void => {
    if (marching()) return;
    stroke = null;
    const h = hint(L, par);
    if (!h) return;
    frame().say('');
    if (h.kind === 'dig') {
      const [first, ...rest] = h.path;
      if (first === undefined) return;
      stroke = { was: [...par], moved: true, down: first, dug: 0 };
      pen = first;
      view().scout(par, pen, false);
      for (const c of rest) if (dragging()) go(c);
      close();
      if (!marching() && !frame().over) {
        frame().say('The ants dug a tunnel that fits.');
        view().rings(rest, color.cream);
      }
      return;
    }
    const before = par;
    stroke = { was: [...par], moved: true, down: h.square, dug: 0 };
    fillIn(h.square);
    const lost = before.map((_, i) => i).filter((i) => isDug(before, i) && !isDug(par, i));
    close();
    view().rings(lost, color.glow);
    frame().say('That tunnel wastes digs, so it was filled in.');
  };

  const hand: Hand = {
    down: (x, y) => {
      if (frame().over) return false;
      if (marching()) {
        win();
        return false;
      }
      const c = view().cellAt(x, y, 0);
      if (c < 0) return false;
      begin(c);
      return true;
    },
    move: (from, [x, y]) => {
      // Follow the finger square by square, however fast it was.
      const n = Math.ceil(Math.hypot(x - from[0], y - from[1]) / (view().S * 0.2)) || 1;
      for (let k = 1; k <= n && dragging(); k++) {
        const c = view().cellAt(from[0] + ((x - from[0]) * k) / n, from[1] + ((y - from[1]) * k) / n, 0.12);
        if (c >= 0) moveTo(c);
      }
    },
    up: end,
  };

  const draw = (): void => {
    board = new Board(frame().stage, L, level);
    frame().stage.insertAdjacentHTML('beforeend', hapticSwitch()); // one for the whole board
    show();
  };

  return {
    id: 'ants',
    title: 'Ant colony',
    levels: new FixedLevels(LEVELS),
    lessons: lessons,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: help },
    ],
    start: (n, saved) => {
      halt();
      stroke = null;
      letGo?.();
      level = n;
      L = parse(level);
      pen = L.nest;
      const state = read(saved, L);
      ({ par, past } = state ?? { par: fresh(L), past: [] });
      frame().stage.classList.add('ants');
      // The line under the title first: it takes room from the stage.
      counts();
      draw();
      arrive(view().svg.querySelectorAll<SVGElement>('[data-i]'), 24);
      letGo ??= listen(frame().stage, hand);
      // A position that was won just before the game closed finishes its walk.
      if (state && isWon(L, par)) walkHome();
    },
    resize: () => {
      const walking = marching();
      halt();
      draw();
      if (walking && !frame().over) walkHome();
    },
    solve: () => {
      if (!marching()) {
        if (used(L, par) > 0) {
          par = fresh(L);
          pen = L.nest;
          show();
        }
        for (let turn = 0; turn < 30 && !marching() && !frame().over; turn++) help();
      }
      if (marching()) win();
    },
  };
}

void Frame.open(ants);
