import { Frame, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { Drag, type Finger, type Release } from '../../feel/drag.ts';
import { feel } from '../../feel/feel.ts';
import { tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { animatePresses, isKeyPress } from '../../feel/touch.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { at } from '../../lib/util.ts';
import { info } from './info.ts';
import * as draw from './draw.ts';
import { generator } from './generate.ts';
import { LEVELS } from './levels.ts';
import { LESSONS } from './lessons.ts';
import { Play } from './play.ts';
import { dist, toSegment, type Level, type Move, type Point } from './rules.ts';
import { Scene, type Held } from './scene.ts';
import './knots.css';

const GLIDE = 280;
const TOO_SHORT = 'This rope is too short to reach there.';

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

function knots(frame: () => Frame, levels: LevelSource<Level>): Rules {
  let play = new Play(levels.get(1), null);
  let held: number | null = null;
  let drag: Drag<Held> | null = null;
  let hint: Move | null = null;
  let wasFree: readonly boolean[] = [];
  const scene = new Scene(() => ({ board: play.board, pos: play.pos, held, drag: drag?.held ?? null, hint }));

  const buttons = (): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>('.hole')];
  const button = (c: number): HTMLElement => at(buttons(), c);
  const buttonOf = (end: number): HTMLElement => button(play.holeOf(end));

  const resize = (): void => {
    const { stage } = frame();
    scene.resize(stage.clientWidth, stage.clientHeight);
    const size = Math.max(28, Math.min(48, scene.view.k * 12));
    buttons().forEach((b, c) => {
      const [x, y] = draw.toStage(scene.view, play.hole(c));
      b.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    });
  };

  const show = (): void => {
    const { free } = play;
    frame().sub(`${plural(play.crossings, 'crossing')}, ${plural(play.moves, 'move')}`);
    frame().tool('undo').disabled = !play.moves;
    frame().progress(free.filter(Boolean).length / free.length);
    scene.light(free);
    buttons().forEach((b, c) => {
      const e = play.endAt(c);
      const what = e < 0 ? 'empty' : `rope ${(e >> 1) + 1} end${play.board.bolted.has(e) ? ', on an iron plate' : ''}`;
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
    feel.refuse(buttonOf(e));
    frame().say(why);
    scene.kick();
  };

  const celebrate = (moved: number): void => {
    const playing = play;
    const { free } = playing;
    const fresh = free.map((_, i) => i).filter((i) => at(free, i) && !at(wasFree, i));
    let count = wasFree.filter((f, i) => f && at(free, i)).length;
    wasFree = free;
    fresh.forEach((i, k) => {
      const nth = count++;
      window.setTimeout(
        () => {
          if (frame().over || play !== playing) return;
          scene.flash(i);
          scene.swing(i, 70);
          feel.finish(buttonOf(2 * i), nth, frame().sparks, [draw.ropeColor(i), ...EMBERS]);
          const note = 196 * 2 ** (nth / 6);
          tone({ from: note, to: note * 1.5, length: 0.55, loud: 0.07, wait: 0.05 });
          tone({ from: note * 2, to: note * 3, length: 0.55, loud: 0.02, wait: 0.05 });
          scene.kick();
        },
        GLIDE + k * 130,
      );
    });
    if (fresh.length > 1 && free.some((f) => !f))
      frame().praise(buttonOf(moved), fresh.length > 2 ? 'All those at once!' : 'Two at once!');
  };

  const place = (e: number, to: number, from = play.hole(play.holeOf(e))): void => {
    play.move(e, to);
    hint = null;
    frame().say('');
    frame().save(play.state);
    scene.travel(e, from);
    feel.place(button(to));
    select(null);
    celebrate(e);
    if (play.crossings) return;
    const n = play.moves;
    const best = play.board.level.m;
    frame().win(n <= best ? `${plural(n, 'move')}, the fewest possible` : `${n} moves. It can be done in ${best}.`);
    play.board.level.r.forEach((_, i) => {
      scene.flash(i, GLIDE + i * 70);
    });
    scene.kick();
  };

  const hold = (e: number): void => {
    select(e);
    feel.pick(buttonOf(e));
    frame().say(play.canMove(e) ? 'Lit holes are within reach.' : 'No empty hole is within reach.');
  };

  const tapHole = (c: number): void => {
    if (frame().over) return;
    const e = play.endAt(c);
    if (e < 0) {
      if (held === null) {
        frame().say('Tap a rope end first.');
        feel.drop();
        return;
      }
      if (!play.reaches(held, c)) {
        refuse(held, TOO_SHORT);
        return;
      }
      place(held, c);
      return;
    }
    if (play.board.bolted.has(e)) {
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
    const { p: pos } = play.state;
    const move = play.undo();
    if (!move) return;
    const [e, to] = move;
    const from = play.hole(at(pos, e));
    hint = null;
    frame().say('');
    frame().save(play.state);
    scene.travel(e, from);
    wasFree = play.free;
    feel.place(button(to));
    select(null);
  };

  const showHint = (): void => {
    const move = play.next();
    hint = move;
    hold(move[0]);
    feel.pick(button(move[1]));
    frame().say('Move this end to the lit hole.');
  };

  const point = (finger: Finger): Point => {
    const box = frame().stage.getBoundingClientRect();
    return draw.toBoard(scene.view, finger.x - box.x, finger.y - box.y);
  };

  const nearest = (p: Point, r: number, ok: (c: number) => boolean = () => true): number => {
    let best = -1;
    let d = Math.max(r, 22 / scene.view.k);
    play.board.level.c.forEach((c, i) => {
      const x = dist(c, p);
      if (x < d && ok(i)) {
        d = x;
        best = i;
      }
    });
    return best;
  };

  const letGo = (): void => {
    hint = null;
    select(null);
  };

  const touchRope = (p: Point): void => {
    const rope = play.board.level.r.findIndex(
      (_, i) => toSegment(p, play.hole(play.holeOf(2 * i)), play.hole(play.holeOf(2 * i + 1))) < 5,
    );
    letGo();
    frame().say(rope < 0 ? '' : 'Pick a rope up by one of its ends.');
    if (rope < 0) return;
    scene.swing(rope, 80);
    feel.drop();
    scene.kick();
  };

  const grab = (_: Element, finger: Finger): Held | null => {
    if (frame().over) return null;
    const p = point(finger);
    const c = nearest(p, 11);
    if (c < 0) {
      touchRope(p);
      return null;
    }
    const e = play.endAt(c);
    if (e < 0 || play.board.bolted.has(e)) {
      tapHole(c);
      return null;
    }
    const was = held === e;
    if (!was) {
      if (hint && hint[0] !== e) hint = null;
      hold(e);
    }
    return { end: e, was, point: null, raw: p, over: -1 };
  };

  const pull = (h: Held, finger: Finger): void => {
    const raw = point(finger);
    const home = play.holeOf(h.end);
    const other = play.hole(play.holeOf(h.end ^ 1));
    const d = dist(raw, other);
    const far = at(play.board.level.r, h.end >> 1)[2];
    const p: Point =
      d > far ? [other[0] + ((raw[0] - other[0]) * far) / d, other[1] + ((raw[1] - other[1]) * far) / d] : raw;
    scene.trail(h.end >> 1, h.point ?? play.hole(home), p);
    h.raw = raw;
    h.point = p;
    const over = nearest(raw, 12, (c) => c === home || (play.endAt(c) < 0 && play.reaches(h.end, c)));
    if (over !== h.over && over >= 0 && over !== home) {
      tone({ from: 880, length: 0.05, loud: 0.03 });
      feel.over();
    }
    h.over = over;
    scene.kick();
  };

  const drop = (h: Held, _: Finger, { lifted }: Release): void => {
    if (frame().over) return;
    const from = h.point;
    if (!from) {
      if (!h.was || !lifted) return;
      letGo();
      feel.drop();
      frame().say('');
      return;
    }
    if (lifted && h.over >= 0 && h.over !== play.holeOf(h.end)) {
      place(h.end, h.over, from);
      return;
    }
    letGo();
    scene.travel(h.end, from);
    frame().say('');
    if (lifted && h.over < 0) {
      const c = nearest(h.raw, 12);
      const taken = c >= 0 && play.endAt(c) >= 0;
      refuse(h.end, c < 0 ? 'Drop the end on an empty hole.' : taken ? 'That hole is taken.' : TOO_SHORT);
    } else feel.drop();
    scene.kick();
  };

  const listen = (stage: HTMLElement): Drag<Held> => {
    animatePresses('.hole');
    stage.addEventListener('click', (e) => {
      if (!isKeyPress(e) || !(e.target instanceof Element)) return;
      const c = e.target.closest<HTMLElement>('.hole')?.dataset['c'];
      if (c !== undefined) tapHole(Number(c));
    });
    return new Drag(stage, { grab, move: pull, drop });
  };

  return {
    info,
    levels,
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: showHint },
    ],
    start: (level, saved) => {
      play = new Play(levels.get(level), saved);
      held = hint = null;
      const { stage } = frame();
      drag ??= listen(stage);
      drag.forget();
      stage.innerHTML = play.board.level.c
        .map((_, c) => piece({ look: 'hole', label: `Hole ${c + 1}`, data: { c } }))
        .join('');
      stage.prepend(scene.canvas);
      wasFree = play.free;
      scene.reset(wasFree);
      resize();
      show();
      if (level === 3) frame().say('Ropes can take a few moves to clear.');
      scene.kick();
    },
    resize,
    solve: () => {
      while (!frame().over) {
        const [e, to] = play.next();
        select(null);
        tapHole(play.holeOf(e));
        tapHole(to);
      }
    },
  };
}

const levels = new EndlessLevels(LEVELS, generator, new LevelWorker<Level>('knots'));
void Frame.open((frame) => knots(frame, levels));
