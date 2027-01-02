import { Frame, type Lesson, type Rules } from '../../components/frame.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { buzz } from '../../feel/haptics.ts';
import { arrive, pop } from '../../feel/motion.ts';
import { rush, sound } from '../../feel/sound.ts';
import { onTap } from '../../feel/touch.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { at, calmMotion, hasMouse } from '../../lib/util.ts';
import {
  VISIBLE_QUEUE,
  dirName,
  hexOf,
  kindName,
  lessonArt,
  lotBoardArt,
  nameOf,
  parkedArt,
  passengerArt,
  vehicleArt,
} from './art.ts';
import { FIRST_BUSES, FIRST_PLANTERS, generator } from './generate.ts';
import { info } from './info.ts';
import {
  blocker,
  capacityOf,
  fresh,
  isFree,
  isLost,
  isWon,
  parseLevel,
  progressOf,
  sendVehicle,
  sizeOf,
  stepOf,
  type BoardEvent,
  type Level,
  type Snapshot,
} from './rules.ts';
import { read } from './save.ts';
import { solve } from './solver.ts';
import './busgo.css';

const NOTES: Readonly<Record<number, string>> = {
  2: 'Free blocked cars in the right order.',
};

const PRAISE = ['Clean!', 'Smooth!', 'All aboard!', 'Full house!'] as const;

const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Bus go',
    text: 'Pick a clear car to send it to the curb. Passengers at the front board cars of their color.',
    art: lessonArt('basics'),
    from: 1,
  },
  {
    id: 'buses',
    title: 'Sizes',
    text: 'Minis hold 2, cars hold 4, and buses hold 6 passengers. Full vehicles leave and open a bay.',
    art: lessonArt('buses'),
    from: FIRST_BUSES,
  },
  {
    id: 'planters',
    title: 'Planters',
    text: 'Planters block off spots in the lot. Only cars with a clear way out can leave.',
    art: lessonArt('planters'),
    from: FIRST_PLANTERS,
  },
];

function busGo(frame: () => Frame, levels: LevelSource<string>): Rules {
  let L: Level = { w: 4, h: 4, bays: 4, walls: [], vehicles: [], queue: [] };
  let snap: Snapshot = fresh();
  let past: Snapshot[] = [];
  let timers: number[] = [];
  let listening = false;
  let hintId: number | null = null;

  const stopTimers = (): void => {
    for (const t of timers) window.clearTimeout(t);
    timers = [];
  };

  const later = (ms: number, fn: () => void): void => {
    if (calmMotion()) {
      fn();
      return;
    }
    timers.push(window.setTimeout(fn, ms));
  };

  const find = <T extends Element>(selector: string): T[] => [...frame().stage.querySelectorAll<T>(selector)];
  const carEl = (id: number): HTMLElement | undefined => find<HTMLElement>(`.bg-car[data-id="${id}"]`)[0];
  const bayEl = (bay: number): HTMLElement | undefined => find<HTMLElement>(`.bg-bay[data-bay="${bay}"]`)[0];

  const clearHint = (): void => {
    if (hintId !== null) {
      carEl(hintId)?.classList.remove('hint');
      hintId = null;
    }
  };

  const renderQueue = (fromIndex: number): void => {
    const queueEl = find<HTMLElement>('.bg-queue')[0];
    const moreEl = find<HTMLElement>('.bg-more')[0];
    if (!queueEl || !moreEl) return;
    const rest = L.queue.slice(fromIndex, fromIndex + VISIBLE_QUEUE);
    queueEl.innerHTML = rest
      .map((c, i) => `<div class="bg-person${i === 0 ? ' front' : ''}">${passengerArt(c, i === 0)}</div>`)
      .join('');
    const left = L.queue.length - fromIndex - rest.length;
    moreEl.textContent = `+${left}`;
    moreEl.hidden = left <= 0;
  };

  const updateCurbWarn = (count: number): void => {
    find<HTMLElement>('.bg-curb')[0]?.classList.toggle('warn', count >= L.bays - 1);
  };

  const renderBays = (current: Snapshot): void => {
    for (let i = 0; i < L.bays; i++) {
      const slot = bayEl(i);
      if (!slot) continue;
      const p = current.bays.find((item) => item.bay === i);
      slot.innerHTML = p ? `<div class="bg-parked" data-id="${p.id}">${parkedArt(p)}</div>` : '';
    }
    updateCurbWarn(current.bays.length);
  };

  const renderLot = (current: Snapshot): void => {
    const goneSet = new Set(current.gone);
    for (const v of L.vehicles) {
      const el = carEl(v.id);
      if (!el) continue;
      const gone = goneSet.has(v.id);
      const clear = !gone && isFree(L, goneSet, v.id);
      el.classList.remove('leaving', 'hint', 'nudge');
      el.classList.toggle('gone', gone);
      el.classList.toggle('clear', clear);
      el.classList.toggle('blocked', !gone && !clear);
      el.style.transform = '';
      el.style.opacity = '';
    }
  };

  const rockNeighbors = (bay: number): void => {
    for (let i = 0; i < L.bays; i++) {
      if (i === bay) continue;
      const p = bayEl(i)?.querySelector<HTMLElement>('.bg-parked');
      if (!p || p.classList.contains('leaving')) continue;
      p.classList.remove('rock');
      p.getBoundingClientRect();
      p.classList.add('rock');
    }
  };

  const nudgeCar = (el: HTMLElement, dx: number, dy: number): void => {
    el.style.setProperty('--nx', `${dx * 9}px`);
    el.style.setProperty('--ny', `${dy * 9}px`);
    el.classList.remove('nudge');
    el.getBoundingClientRect();
    el.classList.add('nudge');
  };

  const show = (current: Snapshot): void => {
    renderQueue(current.next);
    renderBays(current);
    renderLot(current);
    frame().tool('undo').disabled = past.length === 0;
    frame().progress(progressOf(L, current));
  };

  const fit = (): void => {
    const { stage } = frame();
    const wrap = stage.querySelector<HTMLElement>('.bg-wrap');
    const lot = stage.querySelector<HTMLElement>('.bg-lot');
    if (!wrap || !lot) return;
    const availW = Math.max(200, stage.clientWidth - 16);
    const availH = Math.max(160, stage.clientHeight - 8);
    const wide = availH < 340 && availW > availH * 1.9;
    wrap.classList.toggle('bg-wide', wide);

    if (wide) {
      const sideW = Math.max(200, Math.min(340, Math.floor(availW * 0.42)));
      const gap = 8;
      const queueH = Math.max(46, Math.min(68, Math.floor(availH * 0.34)));
      const curbH = Math.max(52, Math.min(78, Math.floor(availH * 0.4)));
      const lotW = Math.max(120, availW - sideW - 14 - 12);
      const lotH = Math.max(120, availH - 12);
      const cell = Math.max(28, Math.floor(Math.min(lotW / L.w, lotH / L.h, 86)));
      wrap.style.setProperty('--bg-top-w', `${sideW}px`);
      wrap.style.setProperty('--bg-queue-h', `${queueH}px`);
      wrap.style.setProperty('--bg-curb-h', `${curbH}px`);
      wrap.style.setProperty('--bg-gap', `${gap}px`);
      wrap.style.setProperty('--bg-cell', `${cell}px`);
    } else {
      const tight = availH < 320;
      const gap = tight ? 5 : 8;
      const queueH = Math.max(38, Math.min(62, Math.floor(availH * (tight ? 0.145 : 0.125))));
      const curbH = Math.max(44, Math.min(76, Math.floor(availH * (tight ? 0.165 : 0.145))));
      const lotAvailH = availH - queueH - curbH - gap * 2 - 12;
      const lotAvailW = availW - 12;
      const cell = Math.max(28, Math.floor(Math.min(lotAvailW / L.w, lotAvailH / L.h, 84)));
      const topW = Math.max(cell * L.w + 12, Math.min(availW, Math.max(260, L.bays * 86)));
      wrap.style.setProperty('--bg-top-w', `${topW}px`);
      wrap.style.setProperty('--bg-queue-h', `${queueH}px`);
      wrap.style.setProperty('--bg-curb-h', `${curbH}px`);
      wrap.style.setProperty('--bg-gap', `${gap}px`);
      wrap.style.setProperty('--bg-cell', `${cell}px`);
    }
  };

  const build = (): void => {
    const cars = L.vehicles
      .map((v) => {
        const [vw, vh] = sizeOf(v);
        const label = `${nameOf(v.color)} ${kindName(v.len)}, ${capacityOf(v.len)} seats, facing ${dirName(v.dir)}`;
        return piece({
          look: 'bg-car',
          label,
          data: { id: v.id },
          style: `--vx:${v.x};--vy:${v.y};--vw:${vw};--vh:${vh}`,
          art: vehicleArt(v),
        });
      })
      .join('');
    const bays = Array.from({ length: L.bays }, (_, i) => `<div class="bg-bay" data-bay="${i}"></div>`).join('');
    frame().stage.innerHTML =
      `<div class="bg-wrap" style="--bg-w:${L.w};--bg-h:${L.h};--bg-bays:${L.bays}">` +
      `<div class="bg-top">` +
      `<div class="bg-stop" aria-label="Passenger queue"><div class="bg-queue"></div><span class="bg-more" hidden></span></div>` +
      `<div class="bg-curb" aria-label="Pickup bays">${bays}</div>` +
      `</div>` +
      `<div class="bg-lot">${lotBoardArt(L)}<div class="bg-cars">${cars}</div></div>` +
      `</div>`;
    fit();
  };

  const animateSend = (
    id: number,
    fromSnap: Snapshot,
    bay: number,
    events: readonly BoardEvent[],
    after: Snapshot,
    won: boolean,
    lost: boolean,
  ): void => {
    const v = at(L.vehicles, id);
    const el = carEl(id);
    if (el && !calmMotion()) {
      const [dx, dy] = stepOf(v.dir);
      el.classList.add('leaving');
      el.style.transform = `translate(calc(var(--bg-cell) * ${v.x + dx * (L.w + 1)}), calc(var(--bg-cell) * ${v.y + dy * (L.h + 1)}))`;
      later(290, () => {
        el.classList.add('gone');
      });
    } else if (el) {
      el.classList.add('gone');
    }

    const arriveInBay = (): void => {
      const slot = bayEl(bay);
      if (slot) {
        const arriving = { id: v.id, bay, color: v.color, cap: capacityOf(v.len), filled: 0 };
        slot.innerHTML = `<div class="bg-parked entering" data-id="${v.id}">${parkedArt(arriving)}</div>`;
        sound.place();
      }
      renderLot(after);
      updateCurbWarn(fromSnap.bays.length + 1);
      if (events.length === 0) {
        if (lost) {
          later(180, () => {
            frame().lose('Bays are full', 'Undo or restart, and plan the colors ahead.');
          });
        }
        return;
      }
      later(160, drainNext);
    };

    let stepIdx = 0;
    let liveQueue = fromSnap.next;
    let departuresThisTurn = 0;
    let liveCount = fromSnap.bays.length + 1;

    const drainNext = (): void => {
      const ev = events[stepIdx];
      if (!ev) {
        updateCurbWarn(after.bays.length);
        if (won) {
          frame().win(`${past.length} ${past.length === 1 ? 'car' : 'cars'} sent.`);
        } else if (lost) {
          later(180, () => {
            frame().lose('Bays are full', 'Undo or restart, and plan the colors ahead.');
          });
        }
        return;
      }
      stepIdx++;
      const frontPerson = find<HTMLElement>('.bg-person.front')[0];
      if (frontPerson && !calmMotion()) frontPerson.classList.add('hop');
      liveQueue++;
      const targetSlot = bayEl(ev.bay);
      const parkedNode = targetSlot?.querySelector<HTMLElement>('.bg-parked');
      if (targetSlot) {
        const updated = { id: ev.id, bay: ev.bay, color: ev.color, cap: ev.cap, filled: ev.seat + 1 };
        if (ev.departed) {
          departuresThisTurn++;
          liveCount = Math.max(0, liveCount - 1);
          const cleared = fromSnap.gone.length - fromSnap.bays.length + departuresThisTurn;
          targetSlot.innerHTML = `<div class="bg-parked full" data-id="${ev.id}">${parkedArt(updated)}</div>`;
          const anchor = targetSlot.querySelector<HTMLElement>('.bg-parked') ?? targetSlot;
          feel.finish(anchor, cleared - 1, frame().sparks, [hexOf(ev.color), '#fff3cf']);
          if (!won && (departuresThisTurn >= 2 || ev.cap === 6)) {
            frame().praise(anchor, departuresThisTurn >= 2 ? 'Double!' : at(PRAISE, cleared % PRAISE.length));
          }
          later(90, () => {
            renderQueue(liveQueue);
            frame().progress(liveQueue / Math.max(1, L.queue.length));
          });
          later(160, () => {
            rush(0.2, 460, 1200, 0.08);
            const node = targetSlot.querySelector<HTMLElement>('.bg-parked');
            if (node) {
              node.classList.remove('full');
              node.classList.add('leaving');
            }
            rockNeighbors(ev.bay);
            updateCurbWarn(liveCount);
          });
          later(460, () => {
            if (snap === after && !after.bays.some((b) => b.bay === ev.bay)) targetSlot.innerHTML = '';
          });
          later(260, drainNext);
          return;
        }
        targetSlot.innerHTML = `<div class="bg-parked bump" data-id="${ev.id}">${parkedArt(updated)}</div>`;
        sound.note(ev.seat + departuresThisTurn * 2);
        buzz(6);
      } else if (parkedNode) {
        pop(parkedNode, 1.08);
      }
      later(75, () => {
        renderQueue(liveQueue);
        frame().progress(liveQueue / Math.max(1, L.queue.length));
      });
      later(115, drainNext);
    };

    if (calmMotion()) arriveInBay();
    else later(160, arriveInBay);
  };

  const tap = (id: number): void => {
    if (frame().over) return;
    stopTimers();
    show(snap);
    clearHint();
    const v = L.vehicles[id];
    const el = carEl(id);
    if (!v || !el) return;
    const hit = blocker(L, new Set(snap.gone), id);
    if (hit !== null) {
      const [dx, dy] = stepOf(v.dir);
      nudgeCar(el, dx, dy);
      if (hit.kind === 'car') {
        const other = carEl(hit.id);
        if (other) nudgeCar(other, dx * 0.45, dy * 0.45);
        frame().say('That car is blocked.');
      } else {
        frame().say('A planter is in the way.');
      }
      sound.no();
      buzz(25);
      return;
    }
    const prev = snap;
    const res = sendVehicle(L, snap, id);
    if (!res) {
      feel.refuse(el);
      frame().say('All bays are full.');
      return;
    }
    frame().say('');
    past.push(prev);
    snap = res.snapshot;
    frame().save({ snap, past });
    frame().tool('undo').disabled = false;
    sound.pick();
    buzz(8);
    animateSend(id, prev, res.bay, res.events, snap, res.won, res.lost);
  };

  const undo = (): void => {
    stopTimers();
    clearHint();
    const prev = past.pop();
    if (!prev) return;
    snap = prev;
    frame().save({ snap, past });
    frame().say('');
    sound.slide();
    show(snap);
  };

  const hint = (): void => {
    if (frame().over) return;
    stopTimers();
    show(snap);
    clearHint();
    if (isWon(L, snap) || isLost(L, snap)) return;
    const plan = solve(L, snap, 45000);
    const next = plan?.[0];
    if (next === undefined) {
      frame().say('Try Undo, or check another order.');
      sound.no();
      return;
    }
    hintId = next;
    const el = carEl(next);
    if (el) {
      el.classList.add('hint');
      feel.pick(el);
    }
    const v = at(L.vehicles, next);
    frame().say(`Send the ${nameOf(v.color)} ${kindName(v.len)} next.`);
  };

  return {
    info,
    levels,
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      stopTimers();
      hintId = null;
      L = parseLevel(levels.get(level));
      const kept = read(L, saved);
      const keep = kept !== null && !isWon(L, kept.snap) && !isLost(L, kept.snap);
      snap = keep ? kept.snap : fresh();
      past = keep ? [...kept.past] : [];
      build();
      if (!listening) {
        onTap(frame().stage, '.bg-car', (el) => {
          tap(Number(el.dataset['id']));
        });
        listening = true;
      }
      show(snap);
      arrive(find<HTMLElement>('.bg-car:not(.gone)'), 25);
      const note = NOTES[level];
      if (level === 1 && past.length === 0) {
        frame().say(`${hasMouse() ? 'Click' : 'Tap'} matching cars up to the curb.`);
      } else if (note !== undefined && past.length === 0) {
        frame().say(note);
      }
    },
    resize: fit,
    solve: () => {
      stopTimers();
      show(snap);
      const plan = solve(L, snap, 45000);
      if (!plan) return;
      for (const id of plan) {
        if (frame().over) return;
        const res = sendVehicle(L, snap, id);
        if (!res) return;
        past.push(snap);
        snap = res.snapshot;
        frame().save({ snap, past });
        if (res.won) {
          show(snap);
          frame().win(`${past.length} cars sent.`);
          return;
        }
      }
      show(snap);
    },
  };
}

const levels = new EndlessLevels([], generator, new LevelWorker<string>('busgo'));
void Frame.open((frame) => busGo(frame, levels));
