/** Page and input. A clock runs only while something on the board moves. */
import { Frame, type Lesson, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { animatePresses, isKeyPress } from '../../feel/touch.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { at } from '../../lib/util.ts';
import { ART } from './art.ts';
import * as draw from './draw.ts';
import { generator } from './generate.ts';
import { LEVELS } from './levels.ts';
import { dist, makeBoard, toSegment, type Board, type Level, type Move, type Point } from './rules.ts';
import { read } from './save.ts';
import { Scene, type Drag } from './scene.ts';
import { route } from './solver.ts';
import './knots.css';

const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Untangle the ropes',
    text: 'Move the ends until no ropes touch. Tap an end and then an empty hole, or drag it there.',
    art: ART.basics,
    from: 1,
  },
  { id: 'bolted', title: 'Iron plates', text: 'An end on an iron plate cannot move.', art: ART.bolted, from: 5 },
  {
    id: 'rest',
    title: 'No resting',
    text: "A rope cannot rest on another rope's end. A ring marks that end.",
    art: ART.rest,
    from: 7,
  },
  { id: 'short', title: 'Short ropes', text: 'A short rope only reaches nearby holes.', art: ART.short, from: 9 },
];

/** As long as an end takes to glide. */
const GLIDE = 280;

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

function knots(frame: () => Frame, levels: LevelSource<Level>): Rules {
  let board: Board = makeBoard(levels.get(1));
  let pos: number[] = [];
  let past: Move[] = [];
  let plan: readonly Move[] = [];
  let held: number | null = null;
  let drag: Drag | null = null;
  let hint: Move | null = null;
  let wasFree: boolean[] = [];
  const scene = new Scene(() => ({ board, pos, held, drag, hint }));
  let listening = false;

  const hole = (c: number): Point => at(board.level.c, c);
  const endAt = (c: number): number => pos.indexOf(c);
  const buttons = (): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>('.hole')];
  const button = (c: number): HTMLElement => at(buttons(), c);

  const resize = (): void => {
    const { stage } = frame();
    scene.resize(stage.clientWidth, stage.clientHeight);
    const size = Math.max(28, Math.min(48, scene.view.k * 12));
    buttons().forEach((b, c) => {
      const [x, y] = draw.toStage(scene.view, hole(c));
      b.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    });
  };

  /* ---------- State on screen ---------- */

  const show = (): void => {
    const contacts = board.measure(pos).pairs;
    const free = board.free(pos);
    frame().sub(`${plural(contacts, 'crossing')}, ${plural(past.length, 'move')}`);
    frame().tool('undo').disabled = !past.length;
    frame().progress(free.filter(Boolean).length / free.length);
    scene.light(free);
    buttons().forEach((b, c) => {
      const e = endAt(c);
      const what = e < 0 ? 'empty' : `rope ${(e >> 1) + 1} end${board.bolted.has(e) ? ', on an iron plate' : ''}`;
      b.setAttribute('aria-label', `Hole ${c + 1}, ${what}`);
      b.setAttribute('aria-pressed', String(e >= 0 && e === held));
    });
  };

  const select = (e: number | null): void => {
    held = e;
    scene.lift(e);
    show();
    scene.kick();
  };

  const refuse = (e: number, why: string): void => {
    scene.shake(e);
    feel.refuse(button(at(pos, e)));
    frame().say(why);
    scene.kick();
  };

  /* ---------- Moves ---------- */

  /** The ropes that have just come free light up, one note higher each. */
  const celebrate = (moved: number): void => {
    const free = board.free(pos);
    const fresh = free.map((_, i) => i).filter((i) => at(free, i) && !at(wasFree, i));
    let count = wasFree.filter((f, i) => f && at(free, i)).length;
    wasFree = free;
    fresh.forEach((i, k) => {
      const nth = count++;
      window.setTimeout(
        () => {
          if (frame().over) return;
          scene.flash(i);
          scene.swing(i, 70);
          const end = at(pos, 2 * i);
          feel.finish(button(end), nth, frame().sparks, [draw.ropeColor(i), ...EMBERS]);
          // the free rope hums, a step higher than the last one
          const note = 196 * 2 ** (nth / 6);
          tone({ from: note, to: note * 1.5, length: 0.55, loud: 0.07, wait: 0.05 });
          tone({ from: note * 2, to: note * 3, length: 0.55, loud: 0.02, wait: 0.05 });
          scene.kick();
        },
        GLIDE + k * 130,
      );
    });
    if (fresh.length > 1 && free.some((f) => !f))
      frame().praise(button(at(pos, moved)), fresh.length > 2 ? 'All those at once!' : 'Two at once!');
  };

  const place = (e: number, to: number, from = hole(at(pos, e))): void => {
    past.push([e, at(pos, e)]);
    pos[e] = to;
    const next = plan[0];
    plan = next?.[0] === e && next[1] === to ? plan.slice(1) : [];
    hint = null;
    frame().say('');
    const won = !board.measure(pos).pairs;
    frame().save({ p: pos.slice(), h: past.slice() }); // the state first, then the show
    scene.travel(e, from);
    feel.place(button(to));
    select(null);
    celebrate(e);
    if (!won) return;
    const n = past.length;
    const best = board.level.m;
    frame().win(n <= best ? `${plural(n, 'move')}, the fewest possible` : `${n} moves. It can be done in ${best}.`);
    // the last free ropes still get their light, though the level is over
    board.level.r.forEach((_, i) => {
      scene.flash(i, GLIDE + i * 70);
    });
    scene.kick();
  };

  const hold = (e: number): void => {
    select(e);
    feel.pick(button(at(pos, e)));
    const n = board.moves(pos).filter((m) => m[0] === e).length;
    frame().say(n ? 'Lit holes are within reach.' : 'No empty hole is within reach.');
  };

  const tapHole = (c: number): void => {
    if (frame().over) return;
    const e = endAt(c);
    if (e < 0) {
      if (held === null) {
        frame().say('Tap a rope end first.');
        feel.drop();
        return;
      }
      if (!board.reaches(pos, held, c)) {
        refuse(held, 'This rope is too short to reach there.');
        return;
      }
      place(held, c);
      return;
    }
    if (board.bolted.has(e)) {
      hint = null;
      select(null);
      refuse(e, 'This end is on an iron plate.');
      return;
    }
    if (held === e) {
      hint = null;
      select(null);
      feel.drop();
      frame().say('');
    } else {
      if (hint && hint[0] !== e) hint = null;
      hold(e);
    }
  };

  const undo = (): void => {
    const move = past.pop();
    if (!move) return;
    const [e, to] = move;
    const from = hole(at(pos, e));
    pos[e] = to;
    plan = [];
    hint = null;
    frame().say('');
    frame().save({ p: pos.slice(), h: past.slice() });
    scene.travel(e, from);
    wasFree = board.free(pos);
    feel.place(button(to));
    select(null);
  };

  /** The next moves to a win from here. */
  const ahead = (): Move => {
    if (!plan.length) plan = route(board, pos, past);
    return at(plan, 0);
  };

  const showHint = (): void => {
    const move = ahead();
    hint = move;
    hold(move[0]);
    feel.pick(button(move[1]));
    frame().say('Move this end to the lit hole.');
  };

  /* ---------- Pointer ---------- */

  const listen = (stage: HTMLElement): void => {
    animatePresses('.hole');
    const point = (ev: PointerEvent): Point => {
      const box = stage.getBoundingClientRect();
      return draw.toBoard(scene.view, ev.clientX - box.x, ev.clientY - box.y);
    };
    const nearest = (p: Point, r: number, ok: (c: number) => boolean = () => true): number => {
      let best = -1;
      let d = Math.max(r, 22 / scene.view.k);
      board.level.c.forEach((c, i) => {
        const x = dist(c, p);
        if (x < d && ok(i)) {
          d = x;
          best = i;
        }
      });
      return best;
    };
    stage.addEventListener('pointerdown', (ev) => {
      if (frame().over || drag || ev.button !== 0) return;
      const p = point(ev);
      const c = nearest(p, 11);
      if (c < 0) {
        const rope = board.level.r.findIndex(
          (_, i) => toSegment(p, hole(at(pos, 2 * i)), hole(at(pos, 2 * i + 1))) < 5,
        );
        hint = null;
        select(null);
        frame().say(rope < 0 ? '' : 'Pick a rope up by one of its ends.');
        if (rope >= 0) {
          scene.swing(rope, 80);
          feel.drop();
          scene.kick();
        }
        return;
      }
      const e = endAt(c);
      if (e < 0 || board.bolted.has(e)) {
        tapHole(c);
        return;
      }
      drag = { end: e, id: ev.pointerId, x: ev.clientX, y: ev.clientY, was: held === e, point: null, raw: p, over: -1 };
      if (held !== e) {
        if (hint && hint[0] !== e) hint = null;
        hold(e);
      }
      stage.setPointerCapture(ev.pointerId);
    });
    stage.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== drag?.id) return;
      if (!drag.point && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 8) return;
      // the loose end follows the finger as far as the rope allows
      const raw = point(ev);
      const other = hole(at(pos, drag.end ^ 1));
      const d = dist(raw, other);
      const far = at(board.level.r, drag.end >> 1)[2];
      const p: Point =
        d > far ? [other[0] + ((raw[0] - other[0]) * far) / d, other[1] + ((raw[1] - other[1]) * far) / d] : raw;
      scene.trail(drag.end >> 1, drag.point ?? hole(at(pos, drag.end)), p);
      drag.raw = raw;
      drag.point = p;
      const end = drag.end;
      const over = nearest(raw, 12, (c) => c === pos[end] || (endAt(c) < 0 && board.reaches(pos, end, c)));
      if (over !== drag.over && over >= 0 && over !== pos[end]) {
        tone({ from: 880, length: 0.05, loud: 0.03 });
        feel.over();
      }
      drag.over = over;
      scene.kick();
    });
    const drop = (ev: PointerEvent): void => {
      if (ev.pointerId !== drag?.id) return;
      const d = drag;
      drag = null;
      if (frame().over) return;
      const lifted = ev.type === 'pointerup';
      if (!d.point) {
        if (d.was && lifted) {
          hint = null;
          select(null);
          feel.drop();
          frame().say('');
        }
        return;
      }
      if (lifted && d.over >= 0 && d.over !== pos[d.end]) {
        place(d.end, d.over, d.point);
        return;
      }
      const from = d.point;
      hint = null;
      select(null);
      scene.travel(d.end, from);
      frame().say('');
      if (lifted && d.over < 0) {
        const c = nearest(d.raw, 12);
        refuse(
          d.end,
          c < 0
            ? 'Drop the end on an empty hole.'
            : endAt(c) >= 0
              ? 'That hole is taken.'
              : 'This rope is too short to reach there.',
        );
      } else feel.drop();
      scene.kick();
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);
    stage.addEventListener('lostpointercapture', drop);
    stage.addEventListener('click', (e) => {
      // keyboards and screen readers; touches were answered on pointerdown
      if (!isKeyPress(e) || !(e.target instanceof Element)) return;
      const c = e.target.closest<HTMLElement>('.hole')?.dataset['c'];
      if (c !== undefined) tapHole(Number(c));
    });
  };

  return {
    id: 'knots',
    title: 'Knots',
    levels,
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: showHint },
    ],
    start: (level, saved) => {
      board = makeBoard(levels.get(level));
      const state = read(saved, board.level);
      pos = state?.p ?? board.start.slice();
      past = state?.h ?? [];
      plan = [];
      held = hint = null;
      drag = null;
      const { stage } = frame();
      stage.innerHTML = board.level.c
        .map((_, c) => piece({ look: 'hole', label: `Hole ${c + 1}`, data: { c } }))
        .join('');
      stage.prepend(scene.canvas);
      if (!listening) {
        listen(stage);
        listening = true;
      }
      wasFree = board.free(pos);
      scene.reset(wasFree);
      resize();
      show();
      if (level === 3) frame().say('Ropes can take a few moves to clear.');
      scene.kick();
    },
    resize,
    solve: () => {
      while (!frame().over) {
        const [e, to] = ahead();
        select(null);
        tapHole(at(pos, e));
        tapHole(to);
      }
    },
  };
}

const levels = new EndlessLevels(LEVELS, generator, new LevelWorker<Level>('knots'));
void Frame.open((frame) => knots(frame, levels));
