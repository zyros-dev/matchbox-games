import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { LINE, RADII, WIDTH, type Crate, type Fruit } from './rules.ts';

const PLACES = 25;

export class Bot {
  private random: Rng = rng(1);
  private plan: number | null = null;
  private patience = 0;

  begin(seed: number): void {
    this.random = rng(seed);
    this.plan = null;
    this.patience = 0;
  }

  act(crate: Crate, skill: number, dt: number): boolean {
    if (!crate.ready) return false;
    if (this.plan === null) {
      this.plan = this.choose(crate, skill);
      this.patience = skill > 0 ? 0.5 + this.random() * 1.1 : 0.05;
    }
    this.patience -= dt;
    if (this.patience > 0) return false;
    crate.point(this.plan);
    this.plan = null;
    return crate.drop();
  }

  private choose(crate: Crate, skill: number): number {
    const r = at(RADII, crate.hand);
    const span = WIDTH - r * 2;
    if (this.random() > 0.25 + skill * 0.75 || skill <= 0) return r + this.random() * span;
    let best = WIDTH / 2;
    let most = -Infinity;
    for (let i = 0; i < PLACES; i++) {
      const x = r + (span * i) / (PLACES - 1);
      const worth = this.worth(crate, x, r) + this.random() * (1 - skill) * 220;
      if (worth <= most) continue;
      most = worth;
      best = x;
    }
    return best + (this.random() - 0.5) * (1 - skill) * 50;
  }

  private worth(crate: Crate, x: number, r: number): number {
    const y = crate.landing(x, r);
    const { hand, next, fruits } = crate;
    const home = WIDTH - 30 - (hand / 4) * (WIDTH * 0.45);
    let worth = y * 0.55 - Math.abs(x - home) * 0.12;
    if (y - r < LINE + 30) worth -= 400;
    for (const fruit of fruits) worth += this.meeting(fruit, x, y, r, hand, next);
    return worth;
  }

  private meeting(fruit: Fruit, x: number, y: number, r: number, hand: number, next: number): number {
    const dx = fruit.x - x;
    const dy = fruit.y - y;
    if (Math.sqrt(dx * dx + dy * dy) > fruit.r + r + 3) return 0;
    const under = dy > r * 0.4;
    if (fruit.kind === hand) return 260 + hand * 20;
    if (fruit.kind === hand + 1) return 70;
    if (under && fruit.kind < hand) return -90 - (hand - fruit.kind) * 15;
    if (under && fruit.kind === next) return -30;
    return under ? -12 * (fruit.kind - hand) : 0;
  }
}
