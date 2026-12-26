import { rng, type Rng } from '../../lib/rng.ts';
import { REACH, speedAt, type Mover, type Tower } from './rules.ts';

const BEST_TIMING = 0.012;
const NORMAL_TIMING = 0.05;
const WORST_TIMING = 0.4;

const timingOf = (skill: number): number =>
  skill >= 0.5
    ? NORMAL_TIMING + (skill - 0.5) * 2 * (BEST_TIMING - NORMAL_TIMING)
    : WORST_TIMING + skill * 2 * (NORMAL_TIMING - WORST_TIMING);

export class Bot {
  private readonly random: Rng = rng(5);
  private watched: Mover | null = null;
  private aim = 0;
  private before = 0;

  wants(tower: Tower, skill: number): boolean {
    const m = tower.mover;
    if (!m) return false;
    if (m !== this.watched) {
      this.watched = m;
      this.before = m.along;
      this.aim = this.pick(tower.count, skill);
      return false;
    }
    const crossed = (this.before - this.aim) * (m.along - this.aim) <= 0;
    this.before = m.along;
    return crossed;
  }

  private pick(count: number, skill: number): number {
    const spread = this.random() + this.random() + this.random() - 1.5;
    const off = spread * 2 * timingOf(skill) * speedAt(count);
    return Math.max(-REACH + 1, Math.min(REACH - 1, off));
  }
}
