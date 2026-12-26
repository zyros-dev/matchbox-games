/** Suitcase: drag, turn and drop the things until the lining is covered. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, pop } from '../../feel/motion.ts';
import { sound, tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { isKeyPress } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { color } from '../../theme.ts';
import { badge, footOf, type Badge } from './art.ts';
import { addLid, close } from './ending.ts';
import { glow } from './glow.ts';
import { arrange, type View } from './layout.ts';
import { lessons } from './lessons.ts';
import { draw, type Spot } from './picture.ts';
import { rustle } from './sounds.ts';
import { DRY, level, LEVELS, thing, trip, WET } from './levels.ts';
import {
  blocked,
  cellsAt,
  fill,
  fixed,
  load,
  makeCase,
  shape,
  turnSpot,
  type Case,
  type Pos,
  type Why,
} from './rules.ts';
import { read } from './save.ts';
import { drawBack } from './scene.ts';
import { hint } from './solver.ts';
import './suitcase.css';

const SPRING = 'cubic-bezier(0.3, 1.6, 0.5, 1)';

interface Item {
  r: number;
  x: number;
  y: number;
}

interface Drag {
  readonly i: number;
  readonly id: number;
  readonly sx: number;
  readonly sy: number;
  readonly touch: boolean;
  /** From the finger to the middle of the thing. */
  dx: number;
  dy: number;
  on: boolean;
  /** Middle of the held thing. */
  cx: number;
  cy: number;
  readonly before: Pos[];
  readonly from: Pos;
  spot: { x: number; y: number } | null;
  bad: Why;
}

function suitcase(frame: () => Frame): Rules {
  let n = 1;
  let box: Case = makeCase(['.'], 0, 1);
  let ids: string[] = [];
  let known: Pos[] = [];
  let items: Item[] = [];
  let past: Pos[][] = [];
  let view: View | null = null;
  let things: HTMLElement[] = [];
  let board: HTMLElement | null = null;
  let drag: Drag | null = null;
  let closing = false;
  let run = 0;

  const item = (i: number): Item => at(items, i);
  const id = (i: number): string => at(ids, i);
  const el = (i: number): HTMLElement => at(things, i);
  const packed = (i: number): boolean => item(i).x >= 0;
  const snap = (): Pos[] => items.map((p): Pos => [p.r, p.x, p.y]);
  const full = (): boolean => !box.grid.includes(-1);
  const name = (i: number): string => thing(id(i)).name;
  const part = (sel: string): HTMLElement | SVGElement | null =>
    frame().stage.querySelector<HTMLElement | SVGElement>(sel);

  const store = (): void => {
    frame().save({ now: snap(), past: past.slice(-40) });
  };

  const badgeOf = (i: number): Badge | null => {
    if (fixed(box, id(i))) return 'up';
    if (!box.wet) return null;
    return WET.includes(id(i)) ? 'wet' : DRY.includes(id(i)) ? 'dry' : null;
  };

  const tools = (): void => {
    frame().tool('undo').disabled = !past.length || closing;
    frame().tool('empty').disabled = !items.some((p) => p.x >= 0) || closing;
    frame().tool('hint').disabled = closing;
    const open = box.grid.filter((v) => v !== -2);
    frame().progress(open.filter((v) => v >= 0).length / open.length);
  };

  /** Where a thing belongs now: its middle and the size of a square. */
  const spot = (i: number): Spot => {
    const v = view;
    if (!v) return { cx: 0, cy: 0, cell: 10 };
    const p = item(i);
    const { w, h } = shape(id(i), p.r);
    // the held thing rides a little above the squares it will fill, so their glow shows
    if (drag?.on && drag.i === i) return { cx: drag.cx, cy: drag.cy - v.c * 0.3, cell: v.c };
    if (p.x >= 0) return { cx: v.gx + (p.x + w / 2) * v.c, cy: v.gy + (p.y + h / 2) * v.c, cell: v.c };
    const s = at(v.slots, i);
    return { cx: s.x + s.w / 2, cy: s.y + s.h / 2 - 2, cell: v.t };
  };

  /** Put a thing's picture where it belongs. With `fly`, it travels there from where it was. */
  const put = (i: number, fly = 0): void => {
    if (view) draw(el(i), id(i), item(i).r, spot(i), fly);
  };

  const show = (fly = 0): void => {
    items.forEach((_, i) => {
      put(i, fly);
    });
  };

  const clearSpot = (): void => {
    const g = part('.sc-spot');
    if (!g) return;
    g.innerHTML = '';
    g.removeAttribute('data-at');
  };

  const layout = (): void => {
    const { stage } = frame();
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    view = arrange(box, ids, W, H);
    const back = part('.sc-back');
    if (!view || !back) return;
    back.innerHTML = drawBack(box, view, n, W, H);
    part('.sc-lid')?.remove();
    if (closing && board) addLid(board, view, n, true);
    show();
  };

  /** Everything is in: the lid comes down, the clasps snap, the label goes on. */
  const shut = (): void => {
    closing = true;
    tools();
    frame().say('');
    const mine = ++run;
    if (view && board) close(frame(), board, view, n, () => mine === run);
  };

  /** A change has been made: remember it first, then show it. */
  const moved = (before: Pos[], fly: number): void => {
    past.push(before);
    store();
    show(fly);
    tools();
    if (full()) shut();
  };

  /** The sound and light of a thing going into the case. */
  const settled = (i: number, wait: number): void => {
    const mine = run;
    const count = items.filter((p) => p.x >= 0).length;
    window.setTimeout(
      () => {
        if (mine !== run || !packed(i)) return;
        const e = el(i);
        feel.place(e);
        rustle();
        sound.note(count - 1);
        const b = e.getBoundingClientRect();
        frame().sparks.burst({
          x: b.x + b.width / 2,
          y: b.y + b.height * 0.8,
          count: 8,
          colors: [color.cream, color.dim],
          speed: 150,
          life: 0.5,
          size: 6,
        });
        const half = halfFull(i);
        if (half) {
          feel.finish(e, count - 1, frame().sparks, EMBERS);
          if (!full()) frame().praise(e, 'Half packed');
        }
      },
      calmMotion() ? 0 : wait,
    );
  };

  /** True when this thing filled up its side of the hinge. */
  const halfFull = (i: number): boolean => {
    if (!box.hinge || full()) return false;
    const left = item(i).x < box.hinge;
    return box.grid.every((v, k) => k % box.w < box.hinge !== left || v !== -1);
  };

  const take = (i: number): void => {
    const p = item(i);
    if (p.x >= 0) fill(box, id(i), p.r, p.x, p.y, -1);
    p.x = p.y = -1;
  };
  const set = (i: number, [r, x, y]: Pos): void => {
    const p = item(i);
    p.r = r;
    p.x = x;
    p.y = y;
    if (x >= 0) fill(box, id(i), r, x, y, i);
  };

  const why = (code: Why, i: number): string => {
    if (code === 'hinge') return 'Nothing can lie across the hinge.';
    if (code.startsWith('wet')) {
      const o = Number(code.slice(4));
      const [w, d] = WET.includes(id(i)) ? [i, o] : [o, i];
      return `The wet ${name(w)} would soak the ${name(d)}.`;
    }
    return `The ${name(i)} won't fit there.`;
  };

  const spring = (i: number): void => {
    const picture = el(i).firstElementChild;
    if (!picture || calmMotion()) return;
    picture.animate([{ rotate: '-90deg' }, { rotate: '0deg' }], { duration: 340, easing: SPRING });
  };

  /** A tap turns a thing, in the case if there is room near by. */
  const turn = (i: number): void => {
    if (fixed(box, id(i))) {
      feel.refuse(el(i));
      frame().say(`The ${name(i)} has to stay upright.`);
      return;
    }
    const before = snap();
    const from = at(before, i);
    let to: Pos = [(from[0] + 1) % 4, -1, -1];
    if (packed(i)) {
      take(i);
      const found = turnSpot(box, ids, i, from);
      if (!found) {
        set(i, from);
        feel.refuse(el(i));
        frame().say(`There is no room to turn the ${name(i)}.`);
        return;
      }
      to = found;
    }
    set(i, to);
    frame().say('');
    moved(before, 0);
    spring(i);
    sound.slide(0.12);
    tone({ from: 700, to: 1100, length: 0.08, loud: 0.05, wait: 0.05 });
  };

  /** Which thing is under this point: by squares in the case, by slot outside it. */
  const find = (x: number, y: number): number => {
    const v = view;
    if (!v) return -1;
    const a = Math.floor((x - v.gx) / v.c);
    const b = Math.floor((y - v.gy) / v.c);
    if (a >= 0 && b >= 0 && a < box.w && b < box.h) return Math.max(-1, at(box.grid, b * box.w + a));
    return v.slots.findIndex((s, i) => !packed(i) && x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
  };

  const point = (e: PointerEvent): [number, number] => {
    const r = frame().stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const down = (e: PointerEvent): void => {
    if (frame().over || closing || drag || !view || e.button !== 0) return;
    const [x, y] = point(e);
    const i = find(x, y);
    if (i < 0) return;
    e.preventDefault();
    board?.setPointerCapture(e.pointerId);
    const before = snap();
    const { cx, cy, cell } = spot(i);
    drag = {
      i,
      id: e.pointerId,
      sx: x,
      sy: y,
      touch: e.pointerType === 'touch',
      // keep the grabbed part under the pointer
      dx: (cx - x) * (view.c / cell),
      dy: (cy - y) * (view.c / cell),
      on: false,
      cx,
      cy,
      before,
      from: at(before, i),
      spot: null,
      bad: '',
    };
    el(i).classList.add('held');
    pop(el(i), 1.06);
  };

  /** A finger hides what is under it, so the thing rides above it, but never so high that the case is out of reach. */
  const raise = (d: Drag, v: View): void => {
    if (!d.touch) return;
    const half = (shape(id(d.i), item(d.i).r).h * v.c) / 2;
    const bottom = frame().stage.getBoundingClientRect().top + v.gy + box.h * v.c;
    const reach = innerHeight - bottom + half - 12;
    d.dy = -Math.max(24, Math.min(half + 34, reach));
    d.dx = Math.max(-v.c / 2, Math.min(v.c / 2, d.dx));
  };

  /** The nearest legal place to where the thing is held, and the glow that shows it. */
  const aim = (d: Drag, v: View): void => {
    const r = item(d.i).r;
    const { w, h } = shape(id(d.i), r);
    const fx = (d.cx - v.gx) / v.c - w / 2;
    const fy = (d.cy - v.gy) / v.c - h / 2;
    let best: { q: number; x: number; y: number } | null = null;
    for (let y = Math.floor(fy); y <= Math.ceil(fy); y++)
      for (let x = Math.floor(fx); x <= Math.ceil(fx); x++) {
        const q = Math.hypot(x - fx, y - fy);
        if (q < 0.8 && (!best || q < best.q) && !blocked(box, ids, d.i, r, x, y)) best = { q, x, y };
      }
    const nx = Math.round(fx);
    const ny = Math.round(fy);
    const inside = nx >= 0 && ny >= 0 && nx + w <= box.w && ny + h <= box.h;
    const changed = best?.x !== d.spot?.x || best?.y !== d.spot?.y;
    d.spot = best;
    d.bad = !best && inside ? blocked(box, ids, d.i, r, nx, ny) : '';
    const g = part('.sc-spot');
    if (!g) return;
    const where = best ? [best.x, best.y] : d.bad ? [nx, ny] : null;
    glow(g, v, where ? cellsAt(id(d.i), r, where[0] ?? 0, where[1] ?? 0) : [], !!best);
    if (changed && best) {
      tone({ from: 880, length: 0.04, loud: 0.025 });
      feel.over();
    }
  };

  const move = (e: PointerEvent): void => {
    const d = drag;
    const v = view;
    if (!d || !v || e.pointerId !== d.id) return;
    const [x, y] = point(e);
    const first = !d.on;
    if (first) {
      if (Math.hypot(x - d.sx, y - d.sy) < 8) return;
      d.on = true;
      take(d.i);
      raise(d, v);
      frame().say('');
      feel.pick(el(d.i));
    }
    d.cx = x + d.dx;
    d.cy = y + d.dy;
    put(d.i, first ? 160 : 0);
    aim(d, v);
  };

  /** Let go of the thing and leave it where it was. */
  const home = (d: Drag, fly: number): void => {
    el(d.i).classList.remove('held');
    clearSpot();
    if (d.on) {
      take(d.i);
      set(d.i, d.from);
      put(d.i, fly);
    }
  };
  const cancel = (): void => {
    const d = drag;
    if (!d) return;
    drag = null;
    home(d, 0);
  };

  const up = (e: PointerEvent): void => {
    const d = drag;
    if (e.pointerId !== d?.id) return;
    drag = null;
    el(d.i).classList.remove('held');
    if (!d.on) {
      turn(d.i);
      return;
    }
    clearSpot();
    const r = item(d.i).r;
    if (d.spot) {
      set(d.i, [r, d.spot.x, d.spot.y]);
      settled(d.i, 190);
      if (d.from[1] === d.spot.x && d.from[2] === d.spot.y) {
        put(d.i, 200);
        tools();
      } else moved(d.before, 200);
    } else if (d.bad) {
      home(d, 260);
      feel.refuse(el(d.i));
      frame().say(why(d.bad, d.i));
    } else {
      // dropped outside: back to the tray
      sound.drop();
      if (d.from[1] >= 0) moved(d.before, 280);
      else put(d.i, 280);
    }
  };

  const giveHint = (): void => {
    if (closing) return;
    cancel();
    const h = hint(box, ids, snap(), known);
    if (!h) return;
    const before = snap();
    take(h.i);
    if (h.kind === 'put') {
      set(h.i, [h.r, h.x, h.y]);
      frame().say(`The ${name(h.i)} ${thing(id(h.i)).many ? 'go' : 'goes'} here.`);
      settled(h.i, 360);
      moved(before, 380);
    } else {
      frame().say(`The ${name(h.i)} ${thing(id(h.i)).many ? 'were' : 'was'} in the wrong place.`);
      sound.drop();
      moved(before, 380);
    }
    pop(el(h.i), 1.14);
  };

  const undo = (): void => {
    const last = past.pop();
    if (closing || !last) return;
    cancel();
    load(box, ids, last);
    last.forEach(([r, x, y], i) => {
      Object.assign(item(i), { r, x, y });
    });
    frame().say('');
    store();
    show(260);
    tools();
    sound.slide();
  };

  const emptyCase = (): void => {
    if (closing || !items.some((p) => p.x >= 0)) return;
    cancel();
    const before = snap();
    items.forEach((_, i) => {
      take(i);
    });
    frame().say('');
    sound.slide(0.3);
    moved(before, 320);
  };

  const listen = (b: HTMLElement): void => {
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', cancel);
    b.addEventListener('lostpointercapture', cancel);
    // keyboards and screen readers turn the focused thing
    b.addEventListener('click', (e) => {
      const t = e.target instanceof Element ? e.target.closest<HTMLElement>('.sc-thing') : null;
      if (!isKeyPress(e) || !t || frame().over || closing) return;
      turn(Number(t.dataset['i']));
    });
  };

  return {
    id: 'suitcase',
    title: 'Suitcase',
    levels: new FixedLevels(LEVELS),
    lessons,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'empty', label: 'Empty the case', icon: 'clear', act: emptyCase },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: giveHint },
    ],
    start: (num, saved) => {
      run++;
      drag = null;
      closing = false;
      n = num;
      const l = level(n);
      box = makeCase(l.rows, l.hinge, n);
      ids = l.things.map((t) => t.id);
      known = l.things.map((t): Pos => [t.r, t.x, t.y]);
      const state = read(saved, n);
      const now = state?.now ?? l.things.map((t): Pos => [t.r0, -1, -1]);
      items = now.map(([r, x, y]) => ({ r, x, y }));
      past = state?.past ?? [];
      load(box, ids, now);
      // before measuring: the line under the title takes height from the stage
      frame().sub(`Packing for ${trip(n).city}`);
      const { stage } = frame();
      stage.innerHTML = `<div class="sc-board" role="group" aria-label="An open suitcase with things to pack"><div class="sc-back"></div>${ids
        .map((thingId, i) => {
          const b = badgeOf(i);
          const rule = b === 'up' ? ', stays upright' : b === 'wet' ? ', wet' : b === 'dry' ? ', must stay dry' : '';
          return piece({
            look: 'dragged sc-thing',
            label: `${thing(thingId).name}${rule}`,
            data: { i },
            style: `--foot:${footOf(thingId)}`,
            art: `<span class="sc-art"></span>${b ? `<span class="sc-badge">${badge(b)}</span>` : ''}`,
          });
        })
        .join('')}</div>`;
      board = stage.firstElementChild instanceof HTMLElement ? stage.firstElementChild : null;
      if (board) listen(board);
      things = [...stage.querySelectorAll<HTMLElement>('.sc-thing')];
      layout();
      tools();
      frame().say(n === 1 ? 'Drag everything into the case.' : n === 2 ? 'Cover every square.' : '');
      if (full()) shut();
      else
        arrive(
          things.filter((_, i) => !packed(i)),
          24,
        );
    },
    resize: () => {
      cancel();
      layout();
    },
    solve: async () => {
      const before = snap();
      items.forEach((_, i) => {
        take(i);
      });
      past.push(before);
      for (const [i, p] of known.entries()) {
        const was = snap();
        set(i, p);
        moved(was, 0);
        await new Promise((r) => setTimeout(r, 15));
      }
    },
  };
}

void Frame.open(suitcase);
