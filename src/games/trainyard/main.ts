/** The page and the input. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, glideFrom, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { onTap } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { paint } from './art.ts';
import { board } from './board.ts';
import { lessons } from './lessons.ts';
import { cruise, whereAt } from './motion.ts';
import { measure, type Layout } from './layout.ts';
import { LEVELS } from './levels.ts';
import {
  bolted,
  carriages,
  freshBits,
  freshOrder,
  parse,
  simulate,
  turn,
  type Bits,
  type Route,
  type Switch,
  type Yard,
} from './rules.ts';
import { packed, read, type State } from './save.ts';
import { nearest, swapFor } from './solver.ts';
import { clack, wheel, whistle } from './sounds.ts';
import './trainyard.css';

/** Milliseconds for one row of track. */
const STEP = 400;
const PLAY = '<path d="M-6 -9L9 0L-6 9Z" fill="currentColor"/>';
const STOP = '<path d="M-7 -7H7V7H-7Z" fill="currentColor"/>';

interface Run {
  /** Switch settings as the carriages change them. */
  readonly live: Bits;
  readonly want: string;
  readonly routes: readonly Route[];
  /** What happens at which time, in rows of track. */
  readonly events: [number, () => void][];
  /** Carriages arrived, by lane. */
  readonly got: Map<number, number>;
  readonly done: () => void;
  t: number;
  last: number;
  speed: number;
  /** Set once the train has stopped for good: all home, or a wrong station. */
  frozen: number | null;
}

interface Trace {
  readonly lanes: readonly number[];
  readonly color: string;
}

function trainyard(frame: () => Frame): Rules {
  let yard: Yard = parse(1);
  let data: State = { bits: [], order: [], runs: 0, past: [] };
  let g: Layout;
  let lead: SVGPathElement;
  let run: Run | null = null;
  let trace: Trace | null = null;
  let wrong = -1;
  let picked = -1;
  let ringSwitches: number[] = [];
  let ringCars: number[] = [];
  let listening = false;

  const stage = (): HTMLElement => frame().stage;
  const one = (selector: string): SVGElement => {
    const found = stage().querySelector<SVGElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
  };
  const carEl = (id: number): SVGElement => one(`.car[data-id="${id}"] > .pop`);
  const switchEl = (id: number): SVGElement => one(`.sw[data-id="${id}"] > .pop`);
  const houseEl = (lane: number): SVGElement => one(`.house[data-lane="${lane}"] > .pop`);

  const save = (): void => {
    frame().save(packed(data));
  };

  const pathOf = (lanes: readonly number[]): string =>
    lanes
      .slice(1)
      .map((to, r) => g.edge(r, at(lanes, r), to))
      .join('');

  // ---- drawing

  const draw = (): void => {
    // The words above the stage first: they take room from it.
    words();
    const root = stage();
    const { clientWidth: w, clientHeight: h } = root;
    g = measure(yard, w, h);
    root.innerHTML = board(yard, data.order, g);
    lead = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    lead.setAttribute('d', g.lead);
    show();
  };

  const place = (id: number, x: number, y: number, deg: number, lean = 0): void => {
    const e = one(`.car[data-id="${id}"]`);
    e.setAttribute('transform', `translate(${x} ${y})`);
    e.querySelector('.body')?.setAttribute('transform', `rotate(${deg})`);
    e.querySelector('.roof')?.setAttribute('transform', `translate(0 ${lean})`);
  };

  const setArms = (bits: Readonly<Bits>): void => {
    for (const s of yard.switches) {
      const arm = switchEl(s.id).querySelector<SVGElement>('.arm');
      if (arm) arm.style.rotate = `${g.angle(at(s.dirs, at(bits, s.id)))}deg`;
    }
  };

  const setLamps = (): void => {
    for (const house of stage().querySelectorAll<SVGElement>('.house')) {
      const got = run?.got.get(Number(house.dataset['lane'])) ?? 0;
      const lamps = house.querySelectorAll('.lamp');
      lamps.forEach((l, i) => l.classList.toggle('lit', i < got));
      house.classList.toggle('full', got === lamps.length);
    }
  };

  /** Everything that changes between taps. During a run the frame loop moves the carriages. */
  const show = (): void => {
    setArms(run ? run.live : data.bits);
    one('#lit').setAttribute('d', run || trace ? '' : g.lead + pathOf(at(simulate(yard, data.bits, 1), 0).lanes));
    const dashes = one('#trace');
    dashes.setAttribute('d', trace && !run ? pathOf(trace.lanes) : '');
    if (trace) dashes.setAttribute('stroke', paint(trace.color).hex);
    for (const s of yard.switches) switchEl(s.id).classList.toggle('hint', ringSwitches.includes(s.id));
    data.order.forEach((id, i) => {
      const e = carEl(id);
      if (!run) {
        const [x, y] = g.parked(i);
        place(id, x, y - (i === picked ? 6 : 0), g.wide ? 90 : 0);
        one(`.car[data-id="${id}"]`).style.opacity = '1';
      }
      e.classList.toggle('picked', i === picked);
      e.classList.toggle('hint', ringCars.includes(i));
      e.classList.toggle('bad', !run && i === wrong);
    });
    stage()
      .querySelectorAll<HTMLElement>('[data-at]')
      .forEach((b) => {
        const i = Number(b.dataset['at']);
        b.setAttribute('aria-label', `${paint(yard.train.charAt(at(data.order, i))).name} carriage, number ${i + 1}`);
      });
    one('#couplers').style.display = run ? 'none' : '';
    stage()
      .querySelector<SVGElement>('.front')
      ?.style.setProperty('display', run ? 'none' : '');
    if (run) animate();
    else setLamps();
    words();
  };

  const words = (): void => {
    const n = yard.train.length;
    const kind = yard.loose ? 'loose ' : '';
    frame().sub(
      `${n} ${kind}carriage${n > 1 ? 's' : ''}` + (data.runs ? `, ${data.runs} run${data.runs > 1 ? 's' : ''}` : ''),
    );
    const moving = run?.frozen === null;
    const go = frame().tool('go');
    const icon = go.querySelector('.icon');
    if (icon) icon.innerHTML = moving ? STOP : PLAY;
    go.setAttribute('aria-label', moving ? 'Stop' : 'Go');
    frame().tool('undo').disabled = !data.past.length || run !== null;
    frame().tool('hint').disabled = run !== null;
  };

  // ---- running the train

  /** Move each carriage to where it is at this moment of the run. */
  const animate = (): void => {
    if (!run) return;
    const t = calmMotion() && run.frozen === null ? Math.floor(run.t * 2) / 2 : run.t;
    const places = whereAt(g, lead, run.routes, yard.grid.length, t);
    data.order.forEach((id, i) => {
      const spot = at(places, i);
      place(id, spot.x, spot.y, spot.deg, calmMotion() ? 0 : spot.lean);
      one(`.car[data-id="${id}"]`).style.opacity = spot.inside ? '0' : '1';
    });
    setLamps();
  };

  const dispatch = (speed = 1): Promise<void> => {
    if (run || frame().over) return Promise.resolve();
    clearMarks();
    data.runs++;
    save();
    frame().say('');
    const want = carriages(yard, data.order);
    const routes = simulate(yard, data.bits, want.length);
    const bad = routes.findIndex((r, i) => r.end !== want[i]);
    const events: [number, () => void][] = [];
    const wait = lead.getTotalLength() / cruise(g);
    const depth = yard.grid.length;
    routes.forEach((route, i) => {
      events.push([wait + i, wheel]);
      for (const s of route.passed)
        events.push([
          wait + i + s.row + 0.5,
          () => {
            if (!run) return;
            turn(run.live, s);
            setArms(run.live);
            clack();
            pop(switchEl(s.id), 1.12);
            if (s.mate !== null) pop(switchEl(s.mate), 1.12);
          },
        ]);
      const end = wait + i + depth;
      if (i === bad)
        events.push([
          end - 0.42,
          () => {
            fail(i, route);
          },
        ]);
      else
        events.push([
          end,
          () => {
            home(i, route);
          },
        ]);
    });
    events.sort((a, b) => a[0] - b[0]);
    let done = (): void => undefined;
    const promise = new Promise<void>((resolve) => (done = resolve));
    const me: Run = {
      live: data.bits.slice(),
      want,
      routes,
      events,
      got: new Map(),
      done,
      t: 0,
      last: performance.now(),
      speed,
      frozen: null,
    };
    run = me;
    frame().progress(0);
    whistle();
    show();
    const tick = (now: number): void => {
      if (run !== me) return;
      me.t += (Math.max(0, Math.min(now - me.last, 100)) * me.speed) / STEP;
      me.last = now;
      // An event can end the run, so look again after each one.
      const due = (): (() => void) | undefined =>
        run === me && me.frozen === null && (me.events[0]?.[0] ?? Infinity) <= me.t
          ? me.events.shift()?.[1]
          : undefined;
      for (let act = due(); act; act = due()) act();
      if (run !== me) return;
      if (me.frozen !== null) me.t = me.frozen;
      animate();
      if (me.frozen === null) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return promise;
  };

  const home = (i: number, route: Route): void => {
    if (!run) return;
    const lane = at(route.lanes, route.lanes.length - 1);
    const got = (run.got.get(lane) ?? 0) + 1;
    run.got.set(lane, got);
    setLamps();
    const house = houseEl(lane);
    const letter = yard.ends.charAt(lane);
    const full = got === Array.from(yard.train).filter((t) => t === letter).length;
    sound.note(i);
    frame().progress((i + 1) / run.want.length);
    if (full) {
      const nth = Array.from(run.got).filter(
        ([l, c]) => c === Array.from(yard.train).filter((t) => t === yard.ends[l]).length,
      ).length;
      feel.finish(house, nth - 1, frame().sparks, [paint(letter).hex, ...EMBERS]);
    } else pop(house, 1.14);
    if (i < run.want.length - 1) return;
    const finished = run.done;
    run.frozen = run.t + 1;
    run.t = run.frozen;
    animate();
    words();
    const n = yard.train.length;
    if (n > 1 && data.runs === 1) frame().praise(house, 'First try!');
    frame().win(
      n === 1
        ? 'The carriage is home.'
        : `${n === 2 ? 'Both' : `All ${n}`} carriages home on ${data.runs === 1 ? 'the first run' : `run ${data.runs}`}.`,
    );
    finished();
  };

  const fail = (i: number, route: Route): void => {
    const me = run;
    if (!me) return;
    me.frozen = me.t;
    const lane = at(route.lanes, route.lanes.length - 1);
    shake(carEl(at(data.order, i)), 8);
    feel.refuse(houseEl(lane));
    frame().say(`Carriage ${i + 1} went to the ${paint(route.end).name} station.`);
    words();
    setTimeout(() => {
      if (run !== me) return;
      trace = { lanes: route.lanes, color: me.want.charAt(i) };
      wrong = i;
      halt();
    }, 1200);
  };

  /** Bring the train back to the siding. */
  const halt = (): void => {
    if (!run) return;
    const { done, routes, want } = run;
    // A wrong run that is cut short still shows where it went wrong.
    if (run.frozen !== null) {
      const i = routes.findIndex((r, k) => r.end !== want[k]);
      if (i >= 0) {
        trace = { lanes: at(routes, i).lanes, color: want.charAt(i) };
        wrong = i;
      }
    }
    const before = data.order.map((id) => carEl(id).getBoundingClientRect());
    run = null;
    frame().progress(0);
    done();
    show();
    data.order.forEach((id, i) => {
      glideFrom(carEl(id), at(before, i), 320);
    });
  };

  // ---- taps

  const clearMarks = (): void => {
    ringSwitches = [];
    ringCars = [];
    picked = -1;
    wrong = -1;
    trace = null;
  };

  const remember = (): void => {
    data.past.push([data.bits.slice(), data.order.slice()]);
  };

  /** A change to the yard: save it, then show it, with the carriages gliding to their new places. */
  const changed = (): void => {
    const before = data.order.map((id) => carEl(id).getBoundingClientRect());
    clearMarks();
    frame().say('');
    save();
    show();
    data.order.forEach((id, i) => {
      const was = at(before, i);
      const now = carEl(id).getBoundingClientRect();
      if (Math.abs(was.x - now.x) + Math.abs(was.y - now.y) > 8) glideFrom(carEl(id), was);
    });
  };

  const tapSwitch = (s: Switch): void => {
    if (run || frame().over) return;
    if (bolted(s)) {
      feel.refuse(switchEl(s.id));
      frame().say('That switch is bolted in place.');
      return;
    }
    remember();
    turn(data.bits, s);
    changed();
    feel.place(switchEl(s.id));
    clack();
    if (s.mate !== null) feel.place(switchEl(s.mate));
  };

  const tapCar = (i: number): void => {
    if (run || frame().over) return;
    const id = at(data.order, i);
    if (!yard.loose) {
      feel.refuse(carEl(id));
      frame().say('This train is coupled, so its order is fixed.');
      return;
    }
    ringCars = [];
    if (picked < 0 || picked === i) {
      picked = picked === i ? -1 : i;
      frame().say(picked < 0 ? '' : 'Now tap a carriage to swap with.');
      show();
      if (picked < 0) feel.drop();
      else feel.pick(carEl(id));
      return;
    }
    const other = at(data.order, picked);
    remember();
    data.order[picked] = id;
    data.order[i] = other;
    changed();
    feel.place(carEl(id));
  };

  const hint = (): void => {
    if (run) return;
    clearMarks();
    const goal = nearest(yard, data.bits);
    if (!goal) return;
    const s = yard.switches.find((x) => goal.bits[x.id] !== data.bits[x.id]);
    if (s) {
      ringSwitches = s.mate === null ? [s.id] : [s.id, s.mate];
      frame().say(s.mate === null ? 'Tap the ringed switch.' : 'Tap either ringed switch.');
    } else {
      const swap = swapFor(carriages(yard, data.order), goal.ends);
      if (swap) ringCars = swap;
      frame().say(swap ? 'Swap the two ringed carriages.' : 'Everything is set. Press Go.');
    }
    show();
    for (const id of ringSwitches) pop(switchEl(id), 1.22);
    for (const i of ringCars) pop(carEl(at(data.order, i)), 1.18);
    if (!ringSwitches.length && !ringCars.length) pop(frame().tool('go'), 1.2);
    sound.pick();
  };

  const listen = (): void => {
    onTap(stage(), '.piece', (e) => {
      const { sw, at: spot } = e.dataset;
      // A tap while a wrong run is showing skips to the end of it, and then counts.
      if (run?.frozen !== null) halt();
      if (sw !== undefined) tapSwitch(at(yard.switches, Number(sw)));
      else if (spot !== undefined) tapCar(Number(spot));
    });
    // Tapping the board while the train runs hurries it along.
    stage().addEventListener('pointerdown', () => {
      if (run?.frozen === null) run.speed = Math.max(run.speed, 3);
    });
    listening = true;
  };

  return {
    id: 'trainyard',
    title: 'Train yard',
    levels: new FixedLevels(LEVELS),
    lessons: lessons(),
    tools: [
      {
        id: 'undo',
        label: 'Undo',
        icon: 'undo',
        act: () => {
          if (run) return;
          const last = data.past.pop();
          if (!last) return;
          [data.bits, data.order] = last;
          changed();
          clack();
        },
      },
      { id: 'hint', label: 'Hint', icon: 'hint', act: hint },
      {
        id: 'go',
        label: 'Go',
        icon: 'next',
        main: true,
        act: () => {
          if (!run) void dispatch();
          else if (run.frozen === null) {
            halt();
            frame().say('Stopped. The train is back at the start.');
          } else halt();
        },
      },
    ],
    start: (level, saved) => {
      run?.done();
      run = null;
      clearMarks();
      yard = parse(level);
      data = read(saved, yard) ?? { bits: freshBits(yard), order: freshOrder(yard), runs: 0, past: [] };
      if (!listening) listen();
      draw();
      arrive(
        data.order.map((id) => carEl(id)),
        24,
      );
      arrive(stage().querySelectorAll<SVGElement>('.house > .pop'), 20);
    },
    resize: () => {
      if (stage().clientWidth !== g.width || stage().clientHeight !== g.height) draw();
    },
    solve: async () => {
      if (run) halt();
      const goal = nearest(yard, data.bits);
      if (!goal) return;
      for (const s of yard.switches) if (goal.bits[s.id] !== data.bits[s.id]) tapSwitch(s);
      for (;;) {
        const swap = swapFor(carriages(yard, data.order), goal.ends);
        if (!swap) break;
        picked = -1;
        tapCar(swap[0]);
        tapCar(swap[1]);
      }
      await dispatch(14);
    },
  };
}

void Frame.open(trainyard);
