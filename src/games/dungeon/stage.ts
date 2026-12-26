/** The moving picture: where everybody stands, what falls, what flies and what waits for its moment. */
import { land } from '../../feel/motion.ts';
import { color } from '../../theme.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { corner, marks } from './scene.ts';
import { health, type Plan, type Pos, type Room } from './rules.ts';

/** How a piece gets to a new tile. */
export type Way = 'hop' | 'slide' | 'warp';

const SPRING = 'cubic-bezier(0.3, 1.5, 0.5, 1)';

export class Stage {
  private readonly svg: SVGSVGElement;
  private readonly room: Room;
  private readonly where = new Map<string, number>();
  private readonly gone = new Set<string>();
  private waiting: { id: number; run: () => void }[] = [];

  constructor(svg: SVGSVGElement, room: Room) {
    this.svg = svg;
    this.room = room;
  }

  part(selector: string): SVGElement {
    const found = this.svg.querySelector<SVGElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
  }

  who(m: number | 'hero'): SVGElement {
    return this.part(m === 'hero' ? '#dn-hero' : `#dn-m${m}`);
  }

  /** The inner group that reactions move, so the place of the sprite stays. */
  body(m: number | 'hero'): SVGElement {
    return this.who(m).querySelector<SVGElement>('.react') ?? this.who(m);
  }

  /** Do something later. `hurry` does all of it at once, so a tap never waits. */
  later(ms: number, run: () => void): void {
    if (calmMotion()) {
      run();
      return;
    }
    const step = { id: 0, run };
    step.id = window.setTimeout(() => {
      this.waiting = this.waiting.filter((w) => w !== step);
      run();
    }, ms);
    this.waiting.push(step);
  }

  hurry(): void {
    while (this.waiting.length) {
      const [first, ...rest] = this.waiting;
      this.waiting = rest;
      if (!first) break;
      window.clearTimeout(first.id);
      first.run();
    }
    for (const a of this.svg.getAnimations({ subtree: true }))
      if (a.effect?.getTiming().iterations !== Infinity) a.finish();
  }

  /** Forget everything still waiting, for a new room. */
  drop(): void {
    for (const w of this.waiting) window.clearTimeout(w.id);
    this.waiting = [];
  }

  play(el: Element, frames: Keyframe[], duration: number, more: KeyframeAnimationOptions = {}): Animation | null {
    if (calmMotion()) return null;
    return el.animate(frames, { duration, fill: 'backwards', ...more });
  }

  private place(key: string, el: SVGElement, tile: number, way: Way, delay: number): void {
    const before = this.where.get(key);
    this.where.set(key, tile);
    const [x, y] = corner(this.room, tile);
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (before === undefined || before === tile) return;
    const glide = el.querySelector('.glide');
    const react = el.querySelector<SVGElement>('.react');
    if (!glide || !react) return;
    const [u, v] = corner(this.room, before);
    const dx = u - x;
    const dy = v - y;
    if (way === 'warp') {
      this.play(
        glide,
        [
          { translate: `${dx}px ${dy}px` },
          { translate: `${dx}px ${dy}px`, offset: 0.45 },
          { translate: '0 0', offset: 0.46 },
          { translate: '0 0' },
        ],
        300,
        { delay },
      );
      this.play(
        react,
        [
          { scale: '1 1', opacity: 1 },
          { scale: '0.1 1.3', opacity: 0, offset: 0.45 },
          { scale: '1.2 0.8', opacity: 1, offset: 0.75 },
          { scale: '1 1' },
        ],
        300,
        { delay },
      );
    } else if (way === 'slide') {
      this.play(glide, [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], 230, {
        delay,
        easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)',
      });
    } else {
      this.play(
        glide,
        [
          { translate: `${dx}px ${dy}px`, easing: 'ease-out' },
          { translate: `${dx / 2}px ${dy / 2 - 34}px`, easing: 'ease-in' },
          { translate: '0 0' },
        ],
        210,
        { delay },
      );
      const squash = react;
      this.later(delay + 210, () => {
        land(squash);
      });
    }
  }

  /** Put everybody where the position says, travelling there from where they were. */
  pose(s: Pos, way: Way = 'hop', delay = 0): void {
    const room = this.room;
    const col = (i: number): number => i % room.w;
    const hero = this.who('hero');
    this.place('hero', hero, s.h, way, delay);
    const [hx, hy] = corner(room, s.h);
    this.part('.light').style.transform = `translate(${hx + 50}px, ${hy + 45}px)`;
    let near = -1;
    let close = Infinity;
    s.p.forEach((p, m) => {
      const far = Math.hypot(col(p) - col(s.h), Math.floor(p / room.w) - Math.floor(s.h / room.w));
      if (at(s.hp, m) > 0 && far < close) {
        close = far;
        near = p;
      }
    });
    this.face(hero, near >= 0 && col(near) < col(s.h));
    hero.classList.toggle('down', s.down);
    s.p.forEach((p, m) => {
      const g = this.who(m);
      const key = `m${m}`;
      const alive = at(s.hp, m) > 0;
      // Whoever falls slides to the tile first, then drops.
      this.place(key, g, p, way === 'hop' && !alive ? 'slide' : way, delay);
      this.face(g, col(s.h) < col(p));
      const died = !alive && !this.gone.has(key);
      const rose = alive && this.gone.has(key);
      if (alive) this.gone.delete(key);
      else this.gone.add(key);
      g.classList.toggle('gone', !alive);
      g.classList.toggle('hurt', alive && at(s.hp, m) < health(at(room.kinds, m)));
      const react = this.body(m);
      if (died) this.die(g, at(room.pit, p), delay);
      if (rose)
        this.play(
          react,
          [
            { opacity: 0, scale: 0.2 },
            { opacity: 1, scale: 1.15, offset: 0.6 },
            { opacity: 1, scale: 1 },
          ],
          320,
          { delay },
        );
    });
  }

  private die(g: SVGElement, pit: boolean, delay: number): void {
    const react = g.querySelector('.react');
    const shade = g.querySelector('.shade');
    if (!react || !shade) return;
    if (pit)
      this.play(
        react,
        [
          { opacity: 1, scale: 1, rotate: '0deg' },
          { opacity: 1, scale: 1.1, offset: 0.3 },
          { opacity: 0, scale: 0.1, rotate: '150deg', translate: '0 26px' },
        ],
        420,
        { delay: delay + 140 },
      );
    else
      this.play(
        react,
        [
          { opacity: 1, scale: 1 },
          { opacity: 1, scale: '1.35 1.25', filter: 'brightness(3)', offset: 0.35 },
          { opacity: 0, scale: '1.6 0.1' },
        ],
        300,
        { delay },
      );
  }

  private face(g: SVGElement, left: boolean): void {
    g.querySelector('.face')?.setAttribute('transform', left ? 'translate(100 0) scale(-1 1)' : '');
  }

  /** Move toward a tile and spring back. */
  lunge(m: number | 'hero', from: number, to: number, far: number, delay = 0): void {
    const [a, b] = corner(this.room, from);
    const [c, d] = corner(this.room, to);
    const long = Math.hypot(c - a, d - b) || 1;
    const x = ((c - a) / long) * far;
    const y = ((d - b) / long) * far;
    const glide = this.who(m).querySelector('.glide');
    if (!glide) return;
    this.play(
      glide,
      [
        { translate: '0 0' },
        { translate: `${-x * 0.25}px ${-y * 0.25}px`, offset: 0.2 },
        { translate: `${x}px ${y}px`, offset: 0.5, easing: SPRING },
        { translate: '0 0' },
      ],
      280,
      { delay },
    );
  }

  /** Something that flies from one tile to another and is gone. */
  shoot(from: number, to: number, art: string, time: number): void {
    if (calmMotion()) return;
    const [a, b] = corner(this.room, from);
    const [c, d] = corner(this.room, to);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const turn = (Math.atan2(d - b, c - a) * 180) / Math.PI;
    g.innerHTML = `<g transform="translate(${a + 50} ${b + 50}) rotate(${turn})">${art}</g>`;
    this.part('.fx').append(g);
    const flight = g.animate([{ translate: '0 0' }, { translate: `${c - a}px ${d - b}px` }], {
      duration: time,
      fill: 'forwards',
    });
    flight.onfinish = (): void => {
      g.remove();
    };
  }

  /** A flame that bursts up on a tile, or a ring around it. */
  flash(tile: number, art: string): void {
    if (calmMotion()) return;
    const [x, y] = corner(this.room, tile);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = `<g>${art}</g>`;
    this.part('.fx').append(g);
    const inner = g.firstElementChild;
    if (!(inner instanceof SVGElement)) return;
    inner.style.transformOrigin = '50px 70px';
    const a = inner.animate(
      [
        { scale: 0.3, opacity: 0 },
        { scale: 1.15, opacity: 1, offset: 0.35 },
        { scale: 1, opacity: 0, translate: '0 -20px' },
      ],
      { duration: 380 },
    );
    a.onfinish = (): void => {
      g.remove();
    };
  }

  marks(s: Pos, plan: readonly Plan[], fresh: boolean): void {
    const { under, over } = marks(this.room, s, plan);
    const layer = this.part('.marks');
    const top = this.part('.over');
    layer.innerHTML = under;
    top.innerHTML = over;
    if (fresh) for (const l of [layer, top]) this.play(l, [{ opacity: 0 }, { opacity: 1 }], 220);
  }

  /** The red tiles light up as they are struck. */
  strike(): void {
    for (const t of this.part('.marks').querySelectorAll('.hot'))
      this.play(t, [{ fill: '#ff5468' }, { fill: '#ffd0a0', offset: 0.35 }, { fill: '#ff5468' }], 300);
  }

  /** The torches burn down and the room closes in around the hero. */
  light(left: number, turns: number, down: boolean): void {
    const part = Math.max(0, left) / turns;
    const out = left <= 0 || down;
    this.svg.classList.toggle('out', left <= 0);
    this.svg.classList.toggle('last', left === 1);
    for (const flame of this.svg.querySelectorAll<SVGElement>('.burn'))
      flame.style.scale = `${left > 0 ? 0.55 + 0.55 * part : 0}`;
    this.part('.dark').style.opacity = `${out ? 0.82 : 0.16 + 0.42 * (1 - part)}`;
  }

  open(open: boolean): void {
    this.svg.classList.toggle('open', open);
  }

  readonly smoke = `<g fill="${color.dim}"><circle cx="50" cy="40" r="12"/><circle cx="62" cy="22" r="9"/><circle cx="44" cy="8" r="6"/></g>`;
}
