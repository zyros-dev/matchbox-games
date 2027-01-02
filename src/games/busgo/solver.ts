import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { freeIds, fresh, isLost, isWon, sendVehicle, type Level, type Snapshot } from './rules.ts';

const LOOKAHEAD = 8;

function stateKey(snap: Snapshot): string {
  const goneKey = snap.gone.join(',');
  const bayKey = snap.bays
    .map((p) => `${p.color}:${p.cap - p.filled}`)
    .sort()
    .join(',');
  return `${goneKey}|${snap.next}|${bayKey}`;
}

function nextIndexOfColor(L: Level, next: number, color: number): number {
  const limit = Math.min(L.queue.length, next + LOOKAHEAD);
  for (let i = next; i < limit; i++) {
    if (at(L.queue, i) === color) return i - next;
  }
  return LOOKAHEAD + 1;
}

function scoreMove(L: Level, snap: Snapshot, id: number): number {
  const v = at(L.vehicles, id);
  const dist = nextIndexOfColor(L, snap.next, v.color);
  const res = sendVehicle(L, snap, id);
  if (!res) return -1e9;
  if (res.won) return 1e9;
  if (res.lost) return -1e8;
  const drained = res.events.length;
  const freed = res.events.filter((e) => e.departed).length;
  const room = L.bays - res.snapshot.bays.length;
  return drained * 25 + freed * 40 + room * 10 - dist * 6 + v.len;
}

export function solve(L: Level, start: Snapshot = fresh(), maxNodes = 25000): number[] | null {
  if (isWon(L, start)) return [];
  if (isLost(L, start)) return null;
  const seen = new Set<string>();
  let nodes = 0;

  const dfs = (snap: Snapshot): number[] | null => {
    if (nodes++ > maxNodes) return null;
    const key = stateKey(snap);
    if (seen.has(key)) return null;
    seen.add(key);

    const goneSet = new Set(snap.gone);
    const moves = freeIds(L, goneSet)
      .map((id) => ({ id, score: scoreMove(L, snap, id) }))
      .filter((m) => m.score > -1e7)
      .sort((a, b) => b.score - a.score);

    for (const move of moves) {
      const res = sendVehicle(L, snap, move.id);
      if (!res) continue;
      if (res.won) return [move.id];
      const tail = dfs(res.snapshot);
      if (tail) return [move.id, ...tail];
    }
    return null;
  };

  return dfs(start);
}

export function replay(L: Level, order: readonly number[]): boolean {
  let snap = fresh();
  for (const id of order) {
    const res = sendVehicle(L, snap, id);
    if (!res) return false;
    snap = res.snapshot;
    if (res.won) return true;
    if (res.lost) return false;
  }
  return isWon(L, snap);
}

export function greedyCanWin(L: Level): boolean {
  let snap = fresh();
  while (!isWon(L, snap) && !isLost(L, snap)) {
    const choices = freeIds(L, new Set(snap.gone));
    if (!choices.length) return false;
    let best = at(choices, 0);
    let bestDist = LOOKAHEAD + 2;
    for (const id of choices) {
      const dist = nextIndexOfColor(L, snap.next, at(L.vehicles, id).color);
      if (dist < bestDist) {
        bestDist = dist;
        best = id;
      }
    }
    const res = sendVehicle(L, snap, best);
    if (!res) return false;
    snap = res.snapshot;
  }
  return isWon(L, snap);
}

export function randomWinRate(L: Level, trials: number, seed: number): number {
  const rand = rng(seed);
  let wins = 0;
  for (let t = 0; t < trials; t++) {
    let snap = fresh();
    while (!isWon(L, snap) && !isLost(L, snap)) {
      const choices = freeIds(L, new Set(snap.gone));
      if (!choices.length) break;
      const pick = at(choices, Math.floor(rand() * choices.length));
      const res = sendVehicle(L, snap, pick);
      if (!res) break;
      snap = res.snapshot;
    }
    if (isWon(L, snap)) wins++;
  }
  return (wins + 0.25) / (trials + 0.5);
}

export function rateDifficulty(L: Level, trials: number, seed: number): number {
  const p = randomWinRate(L, trials, seed);
  return Math.round(Math.min(8, Math.max(0, Math.log2(1 / p))) * 100) / 100;
}
