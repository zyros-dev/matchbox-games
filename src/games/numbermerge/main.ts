/** Number merge: glass marbles on a wooden tray. Merge them until every hanging tag is lit. */
import { Frame, type Rules as Game } from '../../components/frame.ts';
import { icon } from '../../components/icons.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { onTap } from '../../feel/touch.ts';
import { hapticSwitch } from '../../feel/haptics.ts';
import { at } from '../../lib/util.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { dragging } from './drag.ts';
import { flip, MEET, pull } from './effects.ts';
import { LESSONS, NAME, TIP, topic } from './words.ts';
import { glass, marbleArt, marbleColor, signArt } from './art.ts';
import { generator } from './generate.ts';
import { arrange, places, weight, type Layout, type Spot } from './layout.ts';
import { FIXED } from './levels.ts';
import { furnish, put } from './scene.ts';
import {
  calc,
  filled,
  isOp,
  isWon,
  merge,
  SIGN,
  type Level,
  type Marble,
  type Move,
  type Op,
  type Position,
} from './rules.ts';
import { read } from './save.ts';
import { solve } from './solver.ts';
import './numbermerge.css';

function numbermerge(frame: () => Frame, levels: LevelSource<Level>): Game {
  let level: Level = levels.get(1);
  let pos: Position = level;
  let wanted: readonly number[] = [];
  /** Every stamp of the level keeps its place, used or not. */
  let slots: Op[] = [];
  let kind: Op | '' = '';
  let past: Move[] = [];
  let first = 2;
  let picked: number | null = null;
  let hint: readonly number[] = [];
  let layout: Layout | null = null;
  let listening = false;

  const find = (selector: string): HTMLElement | null => frame().stage.querySelector<HTMLElement>(selector);
  const all = (selector: string): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>(selector)];
  const node = (id: number): HTMLElement | null => find(`.marble[data-id="${id}"]`);
  const marble = (id: number): Marble | undefined => pos.marbles.find((m) => m.id === id);

  /* ---------- drawing ---------- */
  const lay = (): Layout => {
    const { stage } = frame();
    layout = arrange(stage.clientWidth, stage.clientHeight, wanted.length, slots.length);
    return layout;
  };

  /** Where a marble sits and how big it is. */
  const seat = (m: Marble): Spot & { d: number } => {
    const { spots, size } = places(first, (layout ?? lay()).tray);
    const spot = at(spots, m.id);
    return { ...spot, d: size * weight(m.v) };
  };

  const place = (): void => {
    furnish(frame().stage, lay());
  };

  /** Bring the picture in line with the position. Safe to call at any time. */
  const show = (): void => {
    for (const e of all('.marble'))
      if (!marble(Number(e.dataset['id']))) {
        e.remove();
      }
    for (const m of pos.marbles) {
      let e = node(m.id);
      if (!e) {
        frame().stage.insertAdjacentHTML(
          'beforeend',
          piece({
            look: 'marble dragged',
            label: `Marble ${m.v}`,
            data: { id: m.id },
          }),
        );
        e = node(m.id);
      }
      if (!e) continue;
      if (e.dataset['v'] !== String(m.v)) {
        e.dataset['v'] = String(m.v);
        e.innerHTML = marbleArt(m.id, m.v) + '<span class="badge"></span>' + hapticSwitch();
        e.setAttribute('aria-label', `Marble ${m.v}`);
      }
      const s = seat(m);
      put(e, s.x - s.d / 2, s.y - s.d / 2, s.d, s.d);
      e.style.setProperty('--glow-of', marbleColor(m.id));
      e.classList.toggle('picked', picked === m.id);
      e.classList.toggle('hint', hint.includes(m.id));
      const badge = e.querySelector('.badge');
      if (badge) badge.innerHTML = picked === m.id && kind ? signArt(kind) : '';
    }
    const left = [...pos.ops];
    all('.stamp').forEach((e, i) => {
      const op = at(slots, i);
      const has = left.indexOf(op);
      if (has >= 0) left.splice(has, 1);
      e.classList.toggle('used', has < 0);
      e.toggleAttribute('disabled', has < 0);
      e.setAttribute('aria-label', has < 0 ? `${NAME[op]}, used` : NAME[op]);
    });
    // Only one stamp of a kind is raised.
    const up = all('.stamp:not(.used)').find((e) => e.dataset['op'] === kind);
    for (const e of all('.stamp')) e.setAttribute('aria-pressed', String(e === up));
    const lit = filled(pos.marbles, wanted);
    all('.tag').forEach((e, i) => {
      e.classList.toggle('lit', at(lit, i));
      e.setAttribute('aria-label', `Wanted ${at(wanted, i)}${at(lit, i) ? ', matched' : ''}`);
    });
    frame().tool('undo').disabled = !past.length;
    const done = past.length + lit.filter(Boolean).length;
    frame().progress(done / (slots.length + wanted.length));
  };

  const save = (): void => {
    frame().save({ m: past, k: kind });
  };

  const prompt = (): void => {
    const m = picked === null ? undefined : marble(picked);
    frame().say(m && kind ? `${m.v} ${SIGN[kind]} which marble?` : '');
  };

  /* ---------- moves ---------- */
  /** `starts` are the boxes the two marbles are seen at, for one that was dragged. */
  const join = (from: number, to: number, starts?: readonly DOMRect[]): void => {
    const a = marble(from);
    const b = marble(to);
    const ea = node(from);
    const eb = node(to);
    if (!a || !b || !ea || !eb || !kind) return;
    const op = kind;
    const next = merge(pos, [from, to, op]);
    if (!next) {
      picked = null;
      hint = [];
      show();
      feel.refuse(ea);
      shake(eb, 8);
      const hi = Math.max(a.v, b.v);
      const lo = Math.min(a.v, b.v);
      frame().say(op === '-' ? `${hi} − ${lo} leaves nothing.` : `${hi} ÷ ${lo} is not a whole number.`);
      return;
    }
    const boxes = starts ?? [ea.getBoundingClientRect(), eb.getBoundingClientRect()];
    const lit = filled(pos.marbles, wanted);
    const nth = past.length;
    // Copies of the two as they look now, for the show.
    const olds = [ea, eb].map((e) => e.cloneNode(true)).filter((e) => e instanceof HTMLElement);
    pos = next;
    past = [...past, [from, to, op]];
    if (!next.ops.includes(op)) kind = next.ops[0] ?? '';
    picked = null;
    hint = [];
    save(); // the state first, then the show
    eb.dataset['v'] = '';
    ea.remove();
    show();
    sound.place();
    sound.note(nth);
    const made = node(to);
    if (made)
      pull({
        stage: frame().stage,
        sparks: frame().sparks,
        olds,
        starts: boxes,
        made,
        end: seat(next.made),
        color: marbleColor(to),
        op,
      });
    frame().say(next.text);

    const fresh = all('.tag').filter((_, i) => !at(lit, i) && at(filled(pos.marbles, wanted), i));
    for (const tag of fresh) flip(tag, MEET + 60);
    const [tag] = fresh;
    if (tag && made) {
      window.setTimeout(() => {
        if (!tag.isConnected || !tag.classList.contains('lit')) return;
        feel.finish(tag, filled(pos.marbles, wanted).filter(Boolean).length, frame().sparks, EMBERS);
        if (pos.ops.length) frame().praise(tag, 'Match!');
      }, MEET + 240);
    }

    if (next.ops.length) return;
    if (isWon(pos, wanted)) {
      for (const e of all('.marble:not(.ghost)')) e.classList.add('won');
      frame().win(pos.marbles.map((m) => (m.p ? `${m.e} = ${m.v}` : m.e)).join(' and '));
      return;
    }
    const loose = pos.marbles.filter((m) => !wanted.includes(m.v));
    window.setTimeout(() => {
      for (const m of loose) {
        const e = node(m.id);
        if (e) feel.refuse(e);
      }
    }, MEET + 420);
    frame().say(
      loose.length
        ? `No tag for ${loose.map((m) => m.v).join(' or ')}. Undo or restart.`
        : 'Two marbles match the same tag. Undo or restart.',
    );
  };

  const tap = (id: number): void => {
    if (frame().over) return;
    const e = node(id);
    if (!e) return;
    if (!pos.ops.length) {
      feel.refuse(e);
      frame().say('No stamps left. Undo or restart.');
      return;
    }
    hint = [];
    if (picked === null) {
      picked = id;
      show();
      feel.pick(e);
      prompt();
    } else if (picked === id) {
      picked = null;
      show();
      feel.drop();
      frame().say('');
    } else join(picked, id);
  };

  const choose = (op: string | undefined): void => {
    if (frame().over || !isOp(op) || !pos.ops.includes(op)) return;
    kind = op;
    hint = [];
    save();
    show();
    const up = find('.stamp[aria-pressed="true"]');
    if (up) pop(up, 1.14);
    sound.pick();
    prompt();
  };

  const undo = (): void => {
    const move = past.at(-1);
    if (!move) return;
    const saved = read({ m: past.slice(0, -1), k: move[2] }, level);
    if (!saved) return;
    ({ position: pos, m: past, k: kind } = saved);
    picked = null;
    hint = [];
    for (const e of all('.ghost, .chip')) e.remove();
    save();
    show();
    sound.drop();
    for (const id of [move[0], move[1]]) {
      const e = node(id);
      if (e) pop(e, 1.12);
    }
    frame().say('');
  };

  const help = (): void => {
    const path = pos.ops.length ? solve(pos, wanted) : null;
    picked = null;
    const [step] = path ?? [];
    if (step) {
      const [a, b, op] = step;
      const x = marble(a)?.v ?? 0;
      const y = marble(b)?.v ?? 0;
      kind = op;
      hint = [a, b];
      save();
      show();
      for (const id of hint) {
        const e = node(id);
        if (e) feel.pick(e);
      }
      frame().say(`Try ${Math.max(x, y)} ${SIGN[op]} ${Math.min(x, y)}.`);
      return;
    }
    hint = [];
    show();
    // Count how many steps back the level can still be solved.
    let back = 1;
    for (; back < past.length; back++) {
      const earlier = read({ m: past.slice(0, -back), k: '' }, level);
      if (earlier && solve(earlier.position, wanted)) break;
    }
    pop(frame().tool('undo'), 1.14);
    frame().say(`Undo ${back === 1 ? '1 step' : `${back} steps`} to get unstuck.`);
  };

  const listen = (): void => {
    const { stage } = frame();
    dragging(stage, {
      busy: () => frame().over,
      node,
      tap,
      lift: (id) => {
        picked = pos.ops.length ? id : null;
        hint = [];
        show();
        prompt();
      },
      under: (id, dx, dy) => (pos.ops.length ? under(id, dx, dy) : null),
      hover: (id, goal) => {
        if (goal !== null) feel.over();
        const mine = marble(id);
        const near = goal === null ? undefined : marble(goal);
        if (!near || !mine || !kind) {
          prompt();
          return;
        }
        const a = Math.max(near.v, mine.v);
        const b = Math.min(near.v, mine.v);
        frame().say(`${a} ${SIGN[kind]} ${b} = ${calc(kind, a, b) || '?'}`);
      },
      fits: (id, goal) => {
        const mine = marble(id);
        const theirs = marble(goal);
        return mine !== undefined && theirs !== undefined && kind !== '' && calc(kind, mine.v, theirs.v) !== 0;
      },
      join,
      back: () => {
        picked = null;
        show();
        feel.drop();
        frame().say(pos.ops.length ? '' : 'No stamps left. Undo or restart.');
      },
    });
    onTap(stage, '.stamp', (e) => {
      choose(e.dataset['op']);
    });
  };

  /** The marble a dragged one would land on. */
  const under = (id: number, dx: number, dy: number): number | null => {
    const me = marble(id);
    if (!me) return null;
    const s = seat(me);
    let near: number | null = null;
    let gap = Infinity;
    for (const other of pos.marbles) {
      if (other.id === id) continue;
      const o = seat(other);
      const g = Math.hypot(o.x - s.x - dx, o.y - s.y - dy);
      if (g < gap && g < (o.d + s.d) * 0.42) {
        gap = g;
        near = other.id;
      }
    }
    return near;
  };

  return {
    id: 'numbermerge',
    title: 'Number merge',
    levels,
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: help },
    ],
    start: (n, state) => {
      const fresh = levels.get(n);
      level = fresh;
      const saved = read(state, fresh);
      wanted = fresh.wanted;
      slots = [...fresh.ops].sort((a, b) => '+-*/'.indexOf(a) - '+-*/'.indexOf(b));
      first = fresh.marbles.length;
      pos = saved?.position ?? fresh;
      past = saved?.m ?? [];
      kind = saved?.k ?? fresh.ops[0] ?? '';
      picked = null;
      hint = [];
      layout = null;
      const { stage } = frame();
      stage.innerHTML = `${glass()}<div class="tray"></div><svg class="rope" aria-hidden="true"></svg>${wanted
        .map((w) => `<div class="tag" role="img">${w}${icon('check')}</div>`)
        .join('')}<div class="shelf"></div>${slots
        .map((op) => piece({ look: 'stamp', label: NAME[op], data: { op }, art: signArt(op) }))
        .join('')}`;
      if (!listening) {
        listen();
        listening = true;
      }
      // The line under the title changes the stage height, so set it before measuring.
      frame().sub(topic(n, slots));
      place();
      show();
      arrive(all('.marble'));
      arrive(all('.tag'), 20);
      frame().say(past.length ? '' : (TIP[n] ?? ''));
    },
    resize: () => {
      for (const e of all('.ghost, .chip')) e.remove();
      place();
      show();
    },
    solve: () => {
      for (const [a, b, op] of solve(pos, wanted) ?? []) {
        choose(op);
        picked = null;
        tap(a);
        tap(b);
      }
    },
  };
}

const levels = new EndlessLevels(FIXED, generator, new LevelWorker<Level>('numbermerge'));
void Frame.open((frame) => numbermerge(frame, levels));
