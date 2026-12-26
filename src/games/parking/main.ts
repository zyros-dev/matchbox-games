import { Frame, type Lesson, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { rng } from '../../lib/rng.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { barriers, bodies, bodyName, ground, lessonArt, TOTAL, vehicle } from './art.ts';
import { LEVELS } from './levels.ts';
import {
  carAt,
  cellsOf,
  exits,
  fresh,
  GONE,
  gone,
  inTheWay,
  isFree,
  isWon,
  parse,
  range,
  SIZE,
  slide,
  type Level,
  type Position,
} from './rules.ts';
import { read } from './save.ts';
import { controls } from './input.ts';
import { shortest } from './solver.ts';
import { engine, knock } from './sounds.ts';
import './parking.css';

const firstWith = (test: (grid: string, gates: string) => boolean): number =>
  LEVELS.findIndex((text) => {
    const [grid = '', gates = ''] = text.split('|');
    return test(grid, gates);
  }) + 1;

const NOTES: Readonly<Record<number, string>> = {
  1: 'Drag a car out of the way.',
  [firstWith((_, gates) => gates !== 'R2')]: 'This gate is on another side.',
  [firstWith((grid) => grid.includes('Z'))]: 'All three taxis have to leave.',
};

const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Free the taxi',
    text: 'Slide cars out of the way, then drive the taxi through the gate. Cars only roll forward and back.',
    art: lessonArt('basics'),
    from: 1,
  },
  {
    id: 'trees',
    title: 'Trees',
    text: 'A tree never moves. Cars have to stop in front of it.',
    art: lessonArt('trees'),
    from: firstWith((grid) => grid.includes('#')),
  },
  {
    id: 'two',
    title: 'Two taxis',
    text: 'Every taxi has to drive out.',
    art: lessonArt('two'),
    from: firstWith((grid) => grid.includes('Y')),
  },
];

function parking(frame: () => Frame): Rules {
  let L: Level = parse(at(LEVELS, 0));
  let now: Position = fresh(L);
  let names: string[] = [];
  let sel = -1;
  let hinted: [number, number] | null = null;
  let listening = false;
  const leaving = new Map<number, number>();
  /** Reactions still to come. A new level cancels them. */
  const later = new Set<number>();
  const soon = (act: () => void, ms: number): void => {
    const t = window.setTimeout(() => {
      later.delete(t);
      act();
    }, ms);
    later.add(t);
  };
  /** Taxis whose clear run was already praised on this level. */
  const praised = new Set<number>();
  /** Filled cells in front of each taxi at the start, for the match. */
  let blocked: number[] = [];

  const el = (i: number): HTMLElement => at([...frame().stage.querySelectorAll<HTMLElement>('.car')], i);
  const layer = (): HTMLElement => at([...frame().stage.querySelectorAll<HTMLElement>('.cars')], 0);
  const svgPart = (id: string): SVGElement | null => frame().stage.querySelector<SVGElement>(`#${id}`);

  const put = (i: number, p: number): void => {
    const c = at(L.cars, i);
    const e = el(i);
    e.style.setProperty('--x', String(c.hor ? p : c.line));
    e.style.setProperty('--y', String(c.hor ? c.line : p));
  };
  /** Where a taxi ends up after driving out. */
  const away = (i: number): number => (at(L.cars, i).gate?.low ? -3.4 : at(L.cars, i).end + 3.4);

  const marks = (): string => {
    let out = '';
    const spot = (i: number, k: number): [number, number] => {
      const c = at(L.cars, i);
      return c.hor ? [k * 100, c.line * 100] : [c.line * 100, k * 100];
    };
    if (sel >= 0) {
      const [a, b] = range(L, now.pos, sel);
      const { len } = at(L.cars, sel);
      const p = at(now.pos, sel);
      for (let k = a; k < b + len; k++)
        if (k < p || k >= p + len) {
          const [x, y] = spot(sel, k);
          out += `<circle class="spot" cx="${x + 50}" cy="${y + 50}" r="17"/>`;
        }
    }
    if (hinted) {
      const [i, to] = hinted;
      const c = at(L.cars, i);
      const p = to === GONE ? (c.gate?.low ? 0 : c.end) : to;
      const [x, y] = spot(i, p);
      const long = c.len * 100 - 14;
      out += `<rect class="target" x="${x + 7}" y="${y + 7}" width="${c.hor ? long : 86}" height="${c.hor ? 86 : long}" rx="28"/>`;
    }
    return out;
  };

  /** Bring the picture in line with the state. Safe to call at any time. */
  const show = (): void => {
    L.cars.forEach((c, i) => {
      const e = el(i);
      const out = gone(now.pos, i);
      const rolling = leaving.has(i);
      if (!input.holds(i)) put(i, out ? away(i) : at(now.pos, i));
      e.hidden = out && !rolling;
      e.classList.toggle('leaving', rolling);
      e.classList.toggle('sel', i === sel);
      e.classList.toggle('hint', hinted?.[0] === i);
      e.classList.toggle('lit', c.taxi && (rolling || isFree(L, now.pos, i)));
    });
    L.gates.forEach((g, k) => {
      const open = L.cars.some((c, i) => c.gate === g && (leaving.has(i) || isFree(L, now.pos, i)));
      svgPart(`gate${k}`)?.classList.toggle('open', open);
      svgPart(`way${k}`)?.classList.toggle('open', open);
    });
    const m = svgPart('marks');
    if (m) m.innerHTML = marks();
    const n = now.hist.length;
    frame().sub(`${n} ${n === 1 ? 'move' : 'moves'}. Best is ${L.par}.`);
    frame().tool('undo').disabled = !n;
    let part = 0;
    let taxis = 0;
    L.cars.forEach((c, i) => {
      if (!c.taxi) return;
      taxis++;
      const start = at(blocked, i);
      if (gone(now.pos, i)) part++;
      else if (start) part += 0.6 * Math.max(0, 1 - inTheWay(L, now.pos, i) / start);
    });
    frame().progress(part / taxis);
  };

  /** A car tips on its springs after a knock. */
  const rock = (i: number, push: number): void => {
    if (calmMotion()) return;
    const c = at(L.cars, i);
    const tip = c.len === 3 ? 3.2 : 5.5;
    const shift = (v: number): string => (c.hor ? `${v}px 0px` : `0px ${v}px`);
    el(i)
      .querySelector('svg')
      ?.animate(
        [0, 1, -0.65, 0.35, 0].map((k) => ({ rotate: `${k * tip * push}deg`, translate: shift(k * 4 * push) })),
        { duration: 360, composite: 'add' },
      );
  };

  /** Knock whatever stands at one end of a lane. */
  const knockInto = (i: number, side: number, span: readonly [number, number]): void => {
    const c = at(L.cars, i);
    const k = side < 0 ? span[0] - 1 : span[1] + c.len;
    knock();
    rock(i, side);
    if (k < 0 || k >= SIZE) return;
    const cell = c.hor ? c.line * SIZE + k : k * SIZE + c.line;
    const other = carAt(L, now.pos, cell);
    if (other >= 0) rock(other, -side);
    const tree = svgPart(`tree${L.walls.indexOf(cell)}`);
    if (tree) shake(tree, 8);
  };

  const rollOut = (i: number): void => {
    engine();
    const gate = at(L.cars, i).gate;
    const lamp = gate ? svgPart(`gate${L.gates.indexOf(gate)}`)?.querySelector('.bulb') : null;
    leaving.set(
      i,
      window.setTimeout(() => {
        leaving.delete(i);
        show();
      }, 760),
    );
    if (lamp && !calmMotion()) {
      const box = lamp.getBoundingClientRect();
      frame().sparks.burst({
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        count: 18,
        colors: EMBERS,
        speed: 280,
      });
    }
    // Those beside its lane rock as it passes.
    const c = at(L.cars, i);
    L.cars.forEach((o, k) => {
      if (k === i || gone(now.pos, k)) return;
      const beside = cellsOf(L, k, at(now.pos, k)).some(
        (cell) => Math.abs((c.hor ? Math.floor(cell / SIZE) : cell % SIZE) - c.line) === 1,
      );
      if (beside) rock(k, o.line % 2 ? 0.5 : -0.5);
    });
  };

  /** The one way a vehicle ever moves: taps, drags, keys and solve() all end here. */
  const move = (i: number, to: number): void => {
    if (frame().over) return;
    const next = slide(L, now, i, to);
    if (!next) {
      show();
      return;
    }
    now = next;
    sel = -1;
    hinted = null;
    frame().say('');
    frame().save(now); // the state first, then the show
    const out = gone(now.pos, i);
    if (out) rollOut(i);
    else {
      const e = el(i);
      soon(() => {
        feel.place(e);
      }, 130);
    }
    show();
    if (isWon(L, now.pos)) {
      const n = now.hist.length;
      frame().win(n <= L.par ? `${n} moves. The fewest possible.` : `${n} moves. Best is ${L.par}.`);
      return;
    }
    L.cars.forEach((c, k) => {
      if (!c.taxi || praised.has(k) || !isFree(L, now.pos, k)) return;
      praised.add(k);
      const nth = praised.size - 1;
      soon(() => {
        const e = el(k);
        if (!isFree(L, now.pos, k)) return;
        feel.finish(e, nth, frame().sparks, EMBERS);
        frame().praise(e, 'Clear!');
      }, 200);
    });
  };

  const unselect = (): void => {
    if (sel >= 0) feel.drop();
    sel = -1;
    show();
  };

  /** A short touch without movement: on a vehicle, or on an empty cell of the lot. */
  const tap = (i: number, [x, y]: readonly [number, number]): void => {
    if (frame().over) return;
    if (i < 0) {
      if (sel >= 0) {
        const c = at(L.cars, sel);
        const [a, b] = range(L, now.pos, sel);
        const along = c.hor ? x : y;
        const p = along < at(now.pos, sel) ? along : along - c.len + 1;
        const reach = (p >= a && p <= b) || (exits(L, sel, p) && exits(L, sel, Math.max(a, Math.min(b, p))));
        if ((c.hor ? y : x) === c.line && reach) {
          move(sel, p);
          return;
        }
      }
      unselect();
      return;
    }
    if (i === sel) {
      unselect();
      return;
    }
    const c = at(L.cars, i);
    const [a, b] = range(L, now.pos, i);
    hinted = null;
    if (c.gate && exits(L, i, c.gate.low ? a : b)) {
      move(i, GONE);
      return;
    }
    if (a === b) {
      sel = -1;
      show();
      feel.refuse(el(i));
      frame().say(`${at(names, i)} has no room to move.`);
      return;
    }
    frame().say('');
    if (b - a === 1) {
      move(i, at(now.pos, i) === a ? b : a);
      return;
    }
    sel = i;
    show();
    feel.pick(el(i));
  };

  const input = controls({
    frame,
    level: () => L,
    places: () => now.pos,
    layer,
    car: el,
    put,
    move,
    tap,
    knockInto,
    name: (i) => at(names, i),
    started: () => {
      sel = -1;
      hinted = null;
      frame().say('');
      show();
    },
    settle: () => {
      show();
    },
  });

  const stop = (): void => {
    for (const t of leaving.values()) window.clearTimeout(t);
    leaving.clear();
    for (const t of later) window.clearTimeout(t);
    later.clear();
    input.cancel();
    sel = -1;
    hinted = null;
  };

  const fit = (): void => {
    const { stage } = frame();
    const lot = stage.querySelector<HTMLElement>('.lot');
    if (!lot) return;
    const side = Math.max(160, Math.min(stage.clientWidth - 12, stage.clientHeight - 10, 760));
    lot.classList.add('still');
    lot.style.width = lot.style.height = `${side}px`;
    lot.style.setProperty('--cell', `${(side / TOTAL) * 100}px`);
    lot.getBoundingClientRect();
    lot.classList.remove('still');
  };

  return {
    id: 'parking',
    title: 'Parking jam',
    levels: new FixedLevels(LEVELS),
    lessons: LESSONS,
    tools: [
      {
        id: 'undo',
        label: 'Undo',
        icon: 'undo',
        act: () => {
          input.cancel();
          const hist = [...now.hist];
          const last = hist.pop();
          if (!last) return;
          const [i, p] = last;
          window.clearTimeout(leaving.get(i));
          leaving.delete(i);
          const back = gone(now.pos, i);
          now = { pos: now.pos.map((v, k) => (k === i ? p : v)), hist };
          sel = -1;
          hinted = null;
          frame().say('');
          frame().save(now);
          if (back) {
            // Start outside the gate, so it backs in.
            const e = el(i);
            e.hidden = false;
            put(i, away(i));
            e.getBoundingClientRect();
          }
          sound.slide();
          show();
        },
      },
      {
        id: 'hint',
        label: 'Hint',
        icon: 'hint',
        main: true,
        act: () => {
          input.cancel();
          const first = shortest(L, now.pos)?.[0];
          if (!first) return;
          const [i, to] = first;
          const c = at(L.cars, i);
          const from = at(now.pos, i);
          hinted = [i, to];
          sel = -1;
          show();
          feel.pick(el(i));
          const way = c.hor ? (to > from ? 'right' : 'left') : to > from ? 'down' : 'up';
          const n = Math.abs(to - from);
          frame().say(
            to === GONE
              ? 'Drive the taxi out of the gate.'
              : `Move the ${at(names, i).toLowerCase().replace('the ', '')} ${way} ${n}.`,
          );
        },
      },
    ],
    start: (level, saved) => {
      stop();
      praised.clear();
      L = parse(at(LEVELS, level - 1));
      const kept = read(saved, level);
      now = kept && !isWon(L, kept.pos) ? kept : fresh(L);
      const begin = fresh(L).pos;
      blocked = L.cars.map((_, i) => inTheWay(L, begin, i));
      L.cars.forEach((c, i) => {
        if (c.taxi && isFree(L, now.pos, i)) praised.add(i);
      });

      const random = rng(level + 500);
      const looks = bodies(L, random.shuffle);
      names = looks.map((l) => bodyName(l.type, l.paint.name.charAt(0).toUpperCase() + l.paint.name.slice(1)));
      const cars = L.cars.map((c, i) => {
        const { type, paint } = at(looks, i);
        // A taxi points at its gate. The others face either way.
        const back = c.gate ? c.gate.low : random() < 0.5;
        const turn = c.hor ? (back ? 180 : 0) : back ? 270 : 90;
        return piece({
          look: 'dragged car',
          label: at(names, i),
          data: { i },
          style: `--w:${c.hor ? c.len : 1};--h:${c.hor ? 1 : c.len}`,
          art: vehicle(type, c.len, turn, paint.hex),
        });
      });
      const view = `viewBox="-44 -44 ${TOTAL} ${TOTAL}" aria-hidden="true"`;
      const { stage } = frame();
      stage.innerHTML = `<div class="lot still"><svg ${view}>${ground(L)}</svg><div class="cars">${cars.join('')}</div><svg class="over" ${view}>${barriers(L)}</svg></div>`;
      if (!listening) {
        input.listen(stage);
        listening = true;
      }
      fit();
      stage.querySelector('.lot')?.classList.add('still');
      show();
      stage.getBoundingClientRect();
      stage.querySelector('.lot')?.classList.remove('still');
      arrive(stage.querySelectorAll<SVGSVGElement>('.car:not([hidden]) > svg'), 26);
      const note = NOTES[level];
      if (note !== undefined && !now.hist.length) frame().say(note);
    },
    resize: () => {
      fit();
    },
    solve: async () => {
      for (const [i, p] of shortest(L, now.pos) ?? []) {
        move(i, p);
        await new Promise((r) => setTimeout(r, 10));
      }
    },
  };
}

void Frame.open(parking);
