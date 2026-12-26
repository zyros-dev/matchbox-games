/** The page and input. Every move saves first and then plays its reactions. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, glideFrom, pop } from '../../feel/motion.ts';
import { sound, tone } from '../../feel/sound.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { defs, tag, thing } from './art.ts';
import { celebrate, fly, landed, sway, type Later } from './effects.ts';
import { listen, type Hands, type Input } from './input.ts';
import { LEVELS, type Level } from './levels.ts';
import {
  boardOf,
  count,
  glad,
  isPlant,
  kindsOf,
  move,
  nameOf,
  plantOf,
  raysFor,
  reach,
  shelfLeft,
  type From,
  type Rays,
} from './rules.ts';
import { read } from './save.ts';
import { arrange, backdrop, beams, drawBeam, glass, middle, type Geometry } from './scene.ts';
import { hint } from './solver.ts';
import { describe, lessons } from './words.ts';
import './terrarium.css';

const LEAVES = ['#a4e65a', '#6cc72f', '#ffd257', '#ff8cc0'];
const SHELF_NOTE = 'Pick something from the shelf first.';

function terrarium(frame: () => Frame): Rules {
  let level: Level = at(LEVELS, 0);
  let rays: Rays = [];
  let put: string[] = [];
  let past: string[] = [];
  let kinds: string[] = [];
  let sel: From | null = null;
  let geo: Geometry;
  let spots: HTMLElement[] = [];
  let slots: HTMLElement[] = [];
  let lengths = new Map<string, number>();
  let seen = new Map<number, readonly [number, number]>();
  let input: Input | null = null;
  /** Raised at each new level, so late reactions of the last one stay quiet. */
  let turn = 0;

  const later: Later = (ms, act) => {
    const mine = turn;
    setTimeout(() => {
      if (mine === turn) act();
    }, ms);
  };

  const q = (selector: string): SVGElement => {
    const found = frame().stage.querySelector<SVGElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
  };

  const slotOf = (k: string): HTMLElement => at(slots, kinds.indexOf(k));

  const gladSpots = (): Set<number> => {
    const board = boardOf(level, put);
    return new Set(board.map((_, i) => i).filter((i) => glad(board, rays, i)));
  };

  /** Grow the light and water that changed out of their source. */
  const shine = (board: readonly string[]): void => {
    const next = beams(board, rays);
    q('.beams').innerHTML = next.map((b) => drawBeam(geo, b)).join('');
    const before = lengths;
    lengths = new Map(next.map((b) => [b.key, b.len]));
    if (calmMotion()) return;
    for (const b of next) {
      const was = before.get(b.key);
      if (was === b.len) continue;
      const from = (was ?? 0) / b.len;
      const flat = b.dir % 2 === 1;
      q(`[data-key="${b.key}"]`).animate(
        { transform: [flat ? `scaleX(${from})` : `scaleY(${from})`, 'none'] },
        { duration: 380, delay: 160, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)', fill: 'backwards' },
      );
    }
  };

  /** Bring the picture in line with the state. Safe to call at any time. */
  const paint = (): void => {
    const board = boardOf(level, put);
    const left = shelfLeft(level, put);
    const turf = frame().stage.querySelectorAll<SVGElement>('.turf');
    const values = new Map<number, readonly [number, number]>();
    board.forEach((c, i) => {
      const e = at(spots, i);
      const rooted = level.b[i] !== '.';
      const plant = plantOf(c);
      const r = plant ? reach(board, rays, i) : null;
      const happy = plant !== null && glad(board, rays, i);
      const fresh = e.dataset['c'] !== c;
      if (fresh) {
        e.dataset['c'] = c;
        e.classList.remove('glad', 'sad');
        e.querySelector('svg')?.remove();
        e.insertAdjacentHTML('afterbegin', thing(c, rooted));
      }
      if (plant && r) {
        const was = fresh ? undefined : seen.get(i);
        const now = [r.l, r.v] as const;
        values.set(i, now);
        const holder = e.querySelector('.tag');
        const html = tag(plant, r.l, r.v, was ?? [0, 0]);
        // Redrawn only on a change, so a pop is not restarted.
        if (holder && (fresh || was?.[0] !== r.l || was[1] !== r.v)) holder.innerHTML = html;
        if (fresh) e.getBoundingClientRect(); // so that standing up or drooping starts from upright
      }
      e.classList.toggle('glad', happy);
      e.classList.toggle('sad', plant !== null && !happy);
      e.classList.toggle('movable', !rooted && c !== '.');
      e.classList.toggle('empty', c === '.');
      e.classList.toggle('ready', c === '.' && sel !== null);
      e.classList.toggle('on', sel?.i === i);
      at([...turf], i).classList.toggle('on', happy);
      e.setAttribute(
        'aria-label',
        `Row ${Math.floor(i / level.w) + 1}, column ${(i % level.w) + 1}: ` +
          (c === '.'
            ? 'empty'
            : c === '#'
              ? 'stone'
              : plant && r
                ? `${plant.name}, sun ${r.l} of ${plant.light}, drops ${r.v} of ${plant.water}`
                : nameOf(c)),
      );
    });
    seen = values;
    slots.forEach((e, j) => {
      const k = at(kinds, j);
      const n = left.get(k) ?? 0;
      e.classList.toggle('none', !n);
      e.classList.toggle('on', sel?.i === null && sel.k === k);
      const badge = e.querySelector('b');
      if (badge) badge.textContent = String(n);
      e.setAttribute('aria-label', `${nameOf(k)}, ${n} on the shelf`);
    });
    shine(board);
    const { happy, total } = count(level, put);
    frame().tool('undo').disabled = !past.length;
    frame().progress(total ? happy / total : 0);
    status();
  };

  const status = (): void => {
    const { happy, total } = count(level, put);
    frame().sub(`${happy} of ${total} ${total === 1 ? 'plant' : 'plants'} happy`);
  };

  /** Build the stage for the current size. */
  const layout = (): void => {
    const { stage } = frame();
    geo = arrange(stage.clientWidth, stage.clientHeight, level.w, level.b.length / level.w, kinds.length);
    const c = geo.cell;
    stage.innerHTML =
      backdrop(geo) +
      `<svg class="beams" width="${geo.width}" height="${geo.height}" aria-hidden="true"></svg><div class="spots">` +
      Array.from(level.b)
        .map((_, i) => {
          const [x, y] = middle(geo, i);
          return piece({
            look: 'spot dragged',
            label: '',
            data: { i },
            style: `left:${x - c / 2}px;top:${y - c / 2}px;width:${c}px;height:${c}px`,
          });
        })
        .join('') +
      kinds
        .map((k, j) => {
          const { x, y } = at(geo.slots, j);
          return piece({
            look: 'slot dragged',
            label: '',
            data: { k },
            art: thing(k, false) + '<b></b>',
            style: `left:${x}px;top:${y}px;width:${geo.slot}px;height:${geo.slot}px`,
          });
        })
        .join('') +
      '</div>' +
      glass(geo);
    spots = [...stage.querySelectorAll<HTMLElement>('.spot')];
    slots = [...stage.querySelectorAll<HTMLElement>('.slot')];
    lengths = new Map();
    seen = new Map();
    paint();
  };

  /** Move what changed between two positions, so nothing jumps. `dropped` is where a dragged thing was let go. */
  const travel = (before: readonly string[], dropped: DOMRect | null): void => {
    const lost = new Map<number, string>();
    before.forEach((c, i) => {
      if (c !== '.' && c !== put[i]) lost.set(i, c);
    });
    put.forEach((c, i) => {
      if (c === '.' || c === before[i]) return;
      const source = [...lost].find(([j, k]) => k === c && j !== i);
      if (source) lost.delete(source[0]);
      const from = dropped ?? (source ? at(spots, source[0]) : slotOf(c)).getBoundingClientRect();
      dropped = null;
      const e = at(spots, i);
      glideFrom(e, from, 250);
      later(calmMotion() ? 0 : 200, () => {
        if (e.dataset['c'] !== c) return;
        landed(e, c, frame().sparks);
      });
    });
    for (const [i, c] of lost) {
      const back = slotOf(c);
      const from = dropped ?? at(spots, i).getBoundingClientRect();
      dropped = null;
      fly(frame().stage, c, from, back.getBoundingClientRect());
      later(260, () => {
        pop(back, 1.12);
        sound.drop();
      });
    }
  };

  /** Answer the plants whose needs were just met, or just lost. */
  const react = (before: ReadonlySet<number>): void => {
    const now = gladSpots();
    const newly = [...now].filter((i) => !before.has(i));
    const wilted = [...before].filter((i) => !now.has(i) && isPlant(boardOf(level, put)[i] ?? ''));
    newly.forEach((i, k) => {
      later(360 + k * 170, () => {
        const e = at(spots, i);
        if (!e.classList.contains('glad')) return;
        feel.finish(e, now.size - newly.length + k, frame().sparks, LEAVES);
        sway(e);
        if (k === 1 && !frame().over) frame().praise(e, newly.length > 2 ? 'All together!' : 'Two at once!');
      });
    });
    if (wilted.length && !newly.length)
      later(300, () => {
        tone({ from: 370, to: 250, length: 0.22, loud: 0.07, wave: 'triangle' });
      });
  };

  const deselect = (): void => {
    sel = null;
    frame().say('');
    paint();
  };

  /** The one way anything moves. `to` is a space, or null for the shelf. */
  const act = (from: From, to: number | null, dropped: DOMRect | null = null): void => {
    if (frame().over) return;
    const made = move(level, put, from, to);
    if (made.outcome !== 'moved') {
      sel = null;
      paint();
      if (made.outcome === 'fixed' && to !== null) {
        const c = level.b[to] ?? '';
        feel.refuse(at(spots, to));
        frame().say(c === '#' ? 'A stone is in the way.' : `The ${nameOf(c).toLowerCase()} is rooted there.`);
      } else sound.drop();
      const home = from.i === null ? slotOf(from.k) : at(spots, from.i);
      if (dropped) fly(frame().stage, from.k, dropped, home.getBoundingClientRect());
      return;
    }
    const before = put;
    const happy = gladSpots();
    past.push(put.join(''));
    put = made.put;
    sel =
      to !== null && from.i === null && (shelfLeft(level, put).get(from.k) ?? 0) > 0 ? { k: from.k, i: null } : null;
    frame().save({ put: put.join(''), past });
    frame().say('');
    paint();
    travel(before, dropped);
    react(happy);
    const now = count(level, put);
    if (now.won) {
      sel = null;
      paint();
      frame().win(`${past.length} ${past.length === 1 ? 'move' : 'moves'}`);
      celebrate(frame().stage, level.w, spots, later);
      return;
    }
    const left = shelfLeft(level, put);
    const rest = kinds.filter((k) => (left.get(k) ?? 0) > 0);
    if (!rest.length) frame().say('Some plants still need a change.');
    else if (now.happy === now.total - rest.filter(isPlant).length && !rest.some(isPlant))
      frame().say('Everything on the shelf has to go in.');
  };

  const describeAt = (c: string, i: number): string => describe(c, reach(boardOf(level, put), rays, i));

  const tapSlot = (k: string): void => {
    const e = slotOf(k);
    if ((shelfLeft(level, put).get(k) ?? 0) === 0) {
      feel.refuse(e);
      frame().say(`No ${nameOf(k).toLowerCase()} left on the shelf.`);
      return;
    }
    sel = sel?.i === null && sel.k === k ? null : { k, i: null };
    paint();
    if (sel) feel.pick(e);
    else feel.drop();
    frame().say(sel ? describe(k, null) : '');
  };

  const tapSpot = (i: number): void => {
    const c = at(boardOf(level, put), i);
    const e = at(spots, i);
    if (c === '.') {
      if (sel) {
        act(sel, i);
        return;
      }
      const left = shelfLeft(level, put);
      const only = kinds.filter((k) => (left.get(k) ?? 0) > 0);
      if (only.length === 1) act({ k: at(only, 0), i: null }, i);
      else {
        feel.refuse(e);
        frame().say(only.length ? SHELF_NOTE : 'Tap a pot, lamp or dish to move it.');
        for (const k of only) pop(slotOf(k), 1.14);
      }
      return;
    }
    if (level.b[i] !== '.') {
      // With something in hand this was a move, and it cannot be made. Without, the player is only asking.
      if (sel) {
        act(sel, i);
        return;
      }
      paint();
      pop(e, 1.06);
      sound.drop();
      sway(e);
      frame().say(describeAt(c, i));
      return;
    }
    if (sel?.i === i) {
      act(sel, null);
      return;
    }
    sel = { i, k: c };
    paint();
    feel.pick(e);
    frame().say(isPlant(c) ? describeAt(c, i) : 'Tap a space, or tap again to remove it.');
  };

  const tap = (target: HTMLElement | null, y: number): void => {
    const k = target?.dataset['k'];
    if (k !== undefined) tapSlot(k);
    else if (target) tapSpot(Number(target.dataset['i']));
    else if (sel && sel.i !== null && y > geo.jar.bottom) act(sel, null);
    else if (sel) deselect();
  };

  const hands: Hands = {
    over: () => frame().over,
    holds: (target) => {
      const k = target.dataset['k'];
      if (k !== undefined) return (shelfLeft(level, put).get(k) ?? 0) > 0 ? { k, i: null } : null;
      const i = Number(target.dataset['i']);
      const c = at(put, i);
      return c === '.' ? null : { k: c, i };
    },
    tap,
    lift: (from) => {
      sel = from;
      paint();
      sound.pick();
      return geo.cell;
    },
    under: (x, y) => {
      const r = frame().stage.getBoundingClientRect();
      const a = Math.floor((x - r.x - geo.bx) / geo.cell);
      const b = Math.floor((y - r.y - geo.by) / geo.cell);
      return a < 0 || b < 0 || a >= geo.w || b >= geo.h ? null : b * geo.w + a;
    },
    open: (i) => level.b[i] === '.',
    drop: (from, to, dropped) => {
      sel = null;
      act(from, to, dropped);
    },
    cancel: () => {
      sel = null;
      paint();
    },
  };

  const undo = (): void => {
    const last = past.pop();
    if (last === undefined) return;
    const before = put;
    const happy = gladSpots();
    put = Array.from(last);
    sel = null;
    frame().save({ put: put.join(''), past });
    frame().say('');
    paint();
    travel(before, null);
    react(happy);
  };

  const help = (): void => {
    const h = hint(level, put);
    if (!h) return;
    act(h.from, h.to);
    if (frame().over) return;
    sel = null;
    paint();
    const e = at(spots, h.to);
    e.classList.remove('flash');
    e.getBoundingClientRect();
    e.classList.add('flash');
    const name = nameOf(h.from.k).toLowerCase();
    frame().say(
      h.kind === 'works'
        ? `The ${name} works here.`
        : h.kind === 'dead'
          ? `That was a dead end. The ${name} goes here.`
          : `Try the ${name} here.`,
    );
  };

  return {
    id: 'terrarium',
    title: 'Terrarium',
    levels: new FixedLevels(LEVELS),
    lessons: lessons(),
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: help },
    ],
    start: (n, saved) => {
      turn++;
      level = at(LEVELS, n - 1);
      rays = raysFor(level);
      kinds = kindsOf(level);
      const state = read(saved, level);
      put = Array.from(state?.put ?? '.'.repeat(level.b.length));
      past = state ? [...state.past] : [];
      sel = null;
      if (!input) {
        document.body.insertAdjacentHTML('beforeend', defs());
        input = listen(frame().stage, hands);
      }
      input.cancel();
      if (!past.length) {
        if (n === 1) frame().say('Tap the lamp, then a space by the fern.');
        if (n === 3) frame().say('Plants in clay pots can be moved.');
      }
      status(); // both lines of words change the height of the stage, so they come first
      layout();
      arrive([...spots.filter((_, i) => level.b[i] !== '.' || at(put, i) !== '.'), ...slots]);
    },
    resize: () => {
      const { stage } = frame();
      if (stage.clientWidth === geo.width && stage.clientHeight === geo.height) return;
      input?.cancel();
      layout();
      if (frame().over) {
        q('.glass').classList.add('shut');
        for (const t of frame().stage.querySelectorAll('.turf')) t.classList.add('on');
      }
    },
    solve: () => {
      put.forEach((k, i) => {
        if (k !== '.') act({ k, i }, null);
      });
      Array.from(level.s).forEach((k, i) => {
        if (k !== '.' && level.b[i] === '.') act({ k, i: null }, i);
      });
    },
  };
}

void Frame.open(terrarium);
