import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { around } from './rules.ts';

const TURNS_AT_LEAST = 0.3;
const ONE_WAY_AT_MOST = 0.6;

function backbite(path: number[], near: readonly (readonly number[])[], random: Rng): void {
  if (random() < 0.5) path.reverse();
  const end = at(path, path.length - 1);
  const next = random.pick(at(near, end));
  const i = path.indexOf(next);
  if (i < 0) {
    path.push(next);
    return;
  }
  for (let a = i + 1, z = path.length - 1; a < z; a++, z--) {
    const keep = at(path, a);
    path[a] = at(path, z);
    path[z] = keep;
  }
}

export function longPath(w: number, h: number, b: string, random: Rng): number[] | null {
  const near = around(w, h, b);
  const open = near.map((_, i) => i).filter((i) => b[i] === '.');
  if (open.some((i) => !at(near, i).length)) return null;
  const path = [random.pick(open)];
  for (let k = 0; path.length < open.length; k++) {
    if (k > open.length * 60) return null;
    backbite(path, near, random);
  }
  for (let k = 0; k < open.length * 8; k++) backbite(path, near, random);
  return path;
}

export function lively(w: number, path: readonly number[]): boolean {
  let left = 0;
  let right = 0;
  for (let i = 2; i < path.length; i++) {
    const a = at(path, i - 1) - at(path, i - 2);
    const b = at(path, i) - at(path, i - 1);
    if (a === b) continue;
    const cross = (Math.abs(a) === w ? 0 : a) * (Math.abs(b) === w ? Math.sign(b) : 0);
    const other = (Math.abs(a) === w ? Math.sign(a) : 0) * (Math.abs(b) === w ? 0 : b);
    if (cross - other > 0) right++;
    else left++;
  }
  const turns = left + right;
  return turns >= path.length * TURNS_AT_LEAST && Math.abs(left - right) <= turns * ONE_WAY_AT_MOST;
}
