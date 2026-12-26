import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { bolted, flips, type Switch, type Yard } from './rules.ts';

const LIMIT = 6000;
const MOST = 5;

interface Cell {
  readonly id: number;
  readonly dirs: readonly [number, number];
}

const NOTHING: Cell = { id: -1, dirs: [0, 0] };
const maskOf = (s: Switch): number => (1 << s.id) | (s.mate === null ? 0 : 1 << s.mate);

export class Sim {
  readonly yard: Yard;
  readonly own: readonly number[];
  readonly ends: string[];
  readonly routes: number[];
  private readonly cells: readonly (readonly Cell[])[];
  private readonly flip: readonly number[];
  private readonly want = new Map<string, number>();
  private readonly have = new Map<string, number>();
  private wrong = -1;

  constructor(yard: Yard) {
    this.yard = yard;
    this.own = yard.switches.filter((s) => !bolted(s) && !(s.mate !== null && s.mate < s.id)).map(maskOf);
    this.flip = yard.switches.map((s) => (flips(s) ? maskOf(s) : 0));
    this.cells = yard.grid.map((row) =>
      row.map((c): Cell => {
        if (!c) return NOTHING;
        return 'sw' in c ? { id: c.sw.id, dirs: c.sw.dirs } : { id: -1, dirs: [c.dir, c.dir] };
      }),
    );
    this.ends = Array.from(yard.train, () => '');
    this.routes = Array.from(yard.train, () => 0);
    for (const c of yard.train) this.want.set(c, (this.want.get(c) ?? 0) + 1);
  }

  send(bits: number): void {
    let now = bits;
    for (let i = 0; i < this.ends.length; i++) {
      let lane = this.yard.start;
      let over = 0;
      for (const row of this.cells) {
        const { id, dirs } = at(row, lane);
        if (id < 0) lane += dirs[0];
        else {
          lane += dirs[(now >> id) & 1 ? 1 : 0];
          now ^= at(this.flip, id);
          over |= 1 << id;
        }
      }
      this.ends[i] = this.yard.ends.charAt(lane);
      this.routes[i] = over;
    }
  }

  private look(bits: number): number {
    this.send(bits);
    const { train, loose } = this.yard;
    this.wrong = -1;
    this.have.clear();
    let right = 0;
    for (let i = 0; i < this.ends.length; i++) {
      const end = at(this.ends, i);
      let good = end === train[i];
      if (loose) {
        const n = (this.have.get(end) ?? 0) + 1;
        this.have.set(end, n);
        good = n <= (this.want.get(end) ?? 0);
      }
      if (good) right++;
      else if (this.wrong < 0) this.wrong = i;
    }
    return (loose ? 0 : (this.wrong < 0 ? this.ends.length : this.wrong) * 2) + right;
  }

  private home(): boolean {
    this.look(0);
    return this.wrong < 0;
  }

  private winners(most: number): number[] {
    const out: number[] = [];
    for (let m = 0; m < 1 << this.own.length && out.length <= most; m++) {
      const bits = this.own.reduce((b, mask, i) => ((m >> i) & 1 ? b ^ mask : b), 0);
      this.look(bits);
      if (this.wrong < 0) out.push(bits);
    }
    return out;
  }

  judge(): number | null {
    const colors = [...this.want.values()];
    if (colors.length < 2 || colors.some((n) => n > MOST) || this.home()) return null;
    const most = this.yard.loose ? Math.max(1, (1 << this.own.length) >> 3) : 1;
    const won = this.winners(most);
    if (!won.length || won.length > most) return null;
    const every = (1 << this.yard.switches.length) - 1;
    for (const bits of won) {
      this.send(bits);
      if (this.routes.reduce((a, b) => a | b) !== every) return null;
    }
    return at(won, 0);
  }

  private pick(random: Rng, bits: number, wrong: number): number {
    const any = at(this.own, random.int(this.own.length));
    if (random() >= 0.75) return any;
    this.send(bits);
    const near = this.own.filter((m) => m & at(this.routes, wrong));
    return near.length ? at(near, random.int(near.length)) : any;
  }

  private game(random: Rng): number {
    let bits = 0;
    let score = this.look(bits);
    let wrong = this.wrong;
    let turns = 0;
    while (wrong >= 0 && turns < LIMIT) {
      const next = bits ^ this.pick(random, bits, wrong);
      const found = this.look(next);
      turns++;
      if (found >= score || this.wrong < 0 || random() < 0.12) {
        bits = next;
        score = found;
        wrong = this.wrong;
      }
    }
    return Math.max(1, turns);
  }

  rate(games: number, seed: number): number {
    const random = rng(seed);
    let total = 0;
    for (let g = 0; g < games; g++) total += this.game(random);
    return Math.round(Math.log2(total / games) * 1000) / 1000;
  }
}
