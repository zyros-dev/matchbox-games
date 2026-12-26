/** The picture: a round cornered block of earth with grass on top, one square for each cell, and the tunnels. */
import { color } from '../../theme.ts';
import { at, calmMotion, mix } from '../../lib/util.ts';
import { rng } from '../../lib/rng.ts';
import { allowed, fed, isDug, posted, used, wayTo, type Level, type Par } from './rules.ts';
import { ant, bits, clay, EARTH, FOODS, honey, queen, rival, soldier, stone } from './art.ts';

export type Point = readonly [x: number, y: number];

const NS = 'http://www.w3.org/2000/svg';
const LIT = { rim: color.glowEdge, floor: color.glowLow, core: color.glowTop } as const;
const GRASS = mix('#6cc72f', color.night, 0.2);
const GRASS_LOW = mix('#6cc72f', color.night, 0.55);

export class Board {
  readonly svg: SVGSVGElement;
  /** The side of a square in pixels. */
  readonly S: number;
  private readonly L: Level;
  private readonly flip: boolean;
  private readonly X0: number;
  private readonly Y0: number;
  private readonly width: number;
  private readonly pipRow: number;
  private readonly pipTop: number;
  private lit = new Set<string>();
  private facing = 0;
  /** Which drawing each food square has. */
  readonly foodKind: ReadonlyMap<number, number>;

  constructor(stage: HTMLElement, L: Level, level: number) {
    this.L = L;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    this.width = W;
    const short = H < 330;
    this.pipRow = short ? 18 : 30;
    const grass = short ? 9 : 16;
    const edge = short ? 4 : 9;
    const side = short ? 6 : 12;
    const overhead = this.pipRow + grass + 2 * edge + 8;
    const fit = (f: boolean): number =>
      Math.min((W - 2 * side - 2 * edge) / (f ? L.R : L.C), (H - overhead) / (f ? L.C : L.R));
    this.flip = fit(true) > fit(false) * 1.12;
    this.S = Math.min(84, fit(this.flip));
    const S = this.S;
    const cols = this.flip ? L.R : L.C;
    const rows = this.flip ? L.C : L.R;
    this.X0 = (W - cols * S) / 2;
    const tall = rows * S + overhead;
    const top = Math.max(0, (H - tall) * 0.45);
    this.pipTop = top;
    this.Y0 = top + this.pipRow + grass + edge;

    const order = rng(level + 90).shuffle([0, 1, 2, 3, 4, 5]);
    this.foodKind = new Map(L.foods.map((i, j) => [i, at(order, j % 6)]));

    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('width', String(W));
    this.svg.setAttribute('height', String(H));
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('aria-label', 'A block of earth with an ant nest and buried food');
    this.svg.innerHTML = this.ground(level, edge, grass) + this.things(level);
    stage.replaceChildren(this.svg);
  }

  /** The middle of a square. */
  xy(i: number): Point {
    const r = Math.floor(i / this.L.C);
    const c = i % this.L.C;
    return [this.X0 + ((this.flip ? r : c) + 0.5) * this.S, this.Y0 + ((this.flip ? c : r) + 0.5) * this.S];
  }

  /** The square under a point of the stage. `edge` is how much of the rim of a square is ignored. */
  cellAt(x: number, y: number, edge: number): number {
    let c = (x - this.X0) / this.S;
    let r = (y - this.Y0) / this.S;
    if (this.flip) [c, r] = [r, c];
    const a = Math.floor(c);
    const b = Math.floor(r);
    const off = Math.abs(c - a - 0.5) > 0.5 - edge || Math.abs(r - b - 0.5) > 0.5 - edge;
    return a < 0 || b < 0 || a >= this.L.C || b >= this.L.R || off ? -1 : b * this.L.C + a;
  }

  one(selector: string): SVGElement | null {
    return this.svg.querySelector<SVGElement>(selector);
  }

  /** The element of a square's thing: food, honey, soldier, stone, clay or nest. */
  thing(i: number): SVGElement | null {
    return this.one(`[data-i="${i}"]`);
  }

  /** A square in screen pixels, for sparks. */
  screen(i: number): Point {
    const box = this.svg.getBoundingClientRect();
    const [x, y] = this.xy(i);
    return [box.x + x, box.y + y];
  }

  private at100(i: number, art: string, k = 1): string {
    const [x, y] = this.xy(i);
    return `<g transform="translate(${x} ${y}) scale(${(this.S / 100) * k})">${art}</g>`;
  }

  private ground(level: number, edge: number, grass: number): string {
    const { L, S } = this;
    const cols = this.flip ? L.R : L.C;
    const rows = this.flip ? L.C : L.R;
    const x = this.X0 - edge;
    const y = this.Y0 - edge;
    const w = cols * S + 2 * edge;
    const h = rows * S + 2 * edge;
    const rad = Math.min(24, S * 0.42);
    const rnd = rng(level + 500);
    const gap = Math.max(1.2, S * 0.03);
    let cells = '';
    for (let i = 0; i < L.n; i++) {
      const [cx, cy] = this.xy(i);
      const side = S - 2 * gap;
      cells += `<rect x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}" rx="${S * 0.22}" fill="url(#clod)"/><rect x="${cx - side / 2 + S * 0.18}" y="${cy - side / 2 + 1}" width="${side - S * 0.36}" height="1.6" rx=".8" fill="#fff" opacity=".13"/>`;
      if (at(L.kind, i) === '.' || at(L.kind, i) === 'r')
        for (let j = 0; j < 3; j++) {
          const px = cx + (rnd() - 0.5) * S * 0.6;
          const py = cy + (rnd() - 0.5) * S * 0.6;
          const r = S * (0.025 + rnd() * 0.03);
          cells += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(r * 1.4).toFixed(1)}" ry="${r.toFixed(1)}" fill="${rnd() < 0.6 ? EARTH.grit : EARTH.hollow}" opacity=".55"/>`;
        }
    }
    // grass: two rows of rounded blades along the top of the block
    const blades = (tone: string, high: number, step: number, seed: number): string => {
      const r = rng(level + seed);
      const inner = w - rad;
      const count = Math.max(4, Math.round(inner / step));
      const d = inner / count;
      let path = `M${x + rad / 2} ${y + 6}`;
      for (let i = 0; i < count; i++) {
        const tip = high * (0.55 + r() * 0.45);
        const lean = (r() - 0.5) * d * 0.9;
        path += `L${x + rad / 2 + d * i} ${y + 1}Q${x + rad / 2 + d * i + d * 0.3} ${y - tip * 0.6} ${x + rad / 2 + d * (i + 0.5) + lean} ${y - tip}Q${x + rad / 2 + d * (i + 0.7)} ${y - tip * 0.5} ${x + rad / 2 + d * (i + 1)} ${y + 1}`;
      }
      return `<path d="${path}L${x + w - rad / 2} ${y + 6}Z" fill="${tone}"/>`;
    };
    return (
      `<defs><linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${EARTH.top}"/><stop offset="1" stop-color="${EARTH.low}"/></linearGradient><linearGradient id="clod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${EARTH.clod}"/><stop offset="1" stop-color="${EARTH.clodLow}"/></linearGradient><pattern id="hatch" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4.5" height="11" fill="${bits.RED}"/></pattern></defs>` +
      `<rect x="${x}" y="${y + 12}" width="${w}" height="${h}" rx="${rad}" fill="${bits.INK}" opacity=".35"/>` +
      `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="${rad}" fill="${color.plumEdge}"/>` +
      blades(GRASS_LOW, grass, 13, 3) +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="url(#earth)"/>` +
      blades(GRASS, grass * 0.7, 10, 8) +
      `<rect x="${x + rad / 2}" y="${y}" width="${w - rad}" height="6" rx="3" fill="${GRASS}"/>` +
      cells
    );
  }

  private things(level: number): string {
    const { L, S } = this;
    const rnd = rng(level + 7);
    let under = '';
    let over = '';
    const pocket = `<circle class="pocket" r="43" fill="${EARTH.hollow}" opacity=".8"/>`;
    for (let i = 0; i < L.n; i++) {
      const k = at(L.kind, i);
      if (k === '#') under += this.at100(i, `<g data-i="${i}">${stone(rnd.int(3))}</g>`, 1.06);
      if (k === '~') under += this.at100(i, `<g data-i="${i}" class="clay">${clay()}</g>`);
    }
    const guard = L.guard
      .map((g, i) => {
        if (!g) return '';
        const [x, y] = this.xy(i);
        const side = S * 0.9;
        return `<rect x="${x - side / 2}" y="${y - side / 2}" width="${side}" height="${side}" rx="${S * 0.2}" fill="url(#hatch)" opacity=".3"/><rect x="${x - side / 2}" y="${y - side / 2}" width="${side}" height="${side}" rx="${S * 0.2}" fill="none" stroke="${bits.RED}" stroke-width="3"/>`;
      })
      .join('');
    const rivals = L.rivals
      .map((i, j) =>
        this.at100(i, `<g data-i="${i}"><g transform="rotate(${at([-35, -145, 20], j % 3)})">${rival()}</g></g>`, 0.92),
      )
      .join('');
    const [nx, ny] = this.xy(L.nest);
    over += `<g transform="translate(${nx} ${ny}) scale(${S / 100})"><g data-i="${L.nest}">${queen()}</g></g>`;
    for (const i of L.foods) {
      const art = FOODS[this.foodKind.get(i) ?? 0] ?? FOODS[0];
      over += this.at100(
        i,
        `<g data-i="${i}" class="food">${pocket}<g transform="scale(.98)">${art()}</g><g class="guest" transform="translate(-27 27) rotate(-38) scale(.5)">${ant()}</g><g class="guest" transform="translate(30 23) rotate(215) scale(.42)">${ant()}</g></g>`,
      );
    }
    for (const i of L.honey)
      over += this.at100(
        i,
        `<g data-i="${i}" class="honey">${pocket}<g class="drop" transform="translate(0 -3)">${honey()}</g><g class="tag"><rect x="-27" y="12" width="54" height="34" rx="12" fill="${color.label}"/><text y="39" text-anchor="middle" font-size="31" font-weight="900" fill="${color.glowInk}">+3</text></g></g>`,
      );
    if (L.soldier >= 0)
      over += this.at100(
        L.soldier,
        `<g data-i="${L.soldier}" class="soldier">${pocket}<circle class="pad" r="42" fill="${bits.TEAL}"/><g transform="rotate(-30) translate(-3 0) scale(.9)">${soldier()}</g></g>`,
      );
    return (
      under +
      '<g class="tunnels"></g>' +
      `<g class="guards">${guard}${rivals}</g>` +
      over +
      '<g class="fx" pointer-events="none"></g>' +
      `<g class="scout" pointer-events="none"><g>${ant()}</g></g>` +
      '<g class="pips"></g>'
    );
  }

  /** Rings that show what a hint did, then fade. */
  rings(cells: readonly number[], tone: string): void {
    const fx = this.one('.fx');
    if (!fx) return;
    for (const i of cells) {
      const [x, y] = this.xy(i);
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('cx', String(x));
      ring.setAttribute('cy', String(y));
      ring.setAttribute('r', String(this.S * 0.38));
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', tone);
      ring.setAttribute('stroke-width', '4');
      fx.append(ring);
      ring
        .animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' })
        .finished.then(() => {
          ring.remove();
        })
        .catch(() => undefined);
    }
  }

  /** Draw the tunnels, the food and the digs left. `from` is the position before, so that new parts can grow. */
  paint(par: Par, before: Par | null): void {
    const { L, S } = this;
    const edge = (i: number): string => {
      const [x, y] = this.xy(i);
      const [a, b] = this.xy(at(par, i));
      return `M${a} ${b}L${x} ${y}`;
    };
    const dug = par.map((_, i) => i).filter((i) => isDug(par, i) && i !== L.nest);
    // Light runs along every tunnel that has reached food or honeydew.
    const lit = new Set<number>([L.nest]);
    const ways: number[][] = [];
    for (const goal of [...L.foods, ...L.honey]) {
      if (!isDug(par, goal)) continue;
      const way = wayTo(L, par, goal);
      for (const v of way) lit.add(v);
      ways.push(way);
    }
    const keys = new Set([...lit].filter((i) => i !== L.nest).map((i) => `${at(par, i)}-${i}`));
    const fresh = new Set([...keys].filter((k) => !this.lit.has(k)));
    this.lit = keys;
    const isNew = (i: number): boolean => before !== null && before[i] !== par[i];

    const w = S * 0.52;
    const room = S * 0.44;
    const rooms = [L.nest, ...L.foods, ...L.honey, L.soldier].filter((i) => i >= 0 && isDug(par, i));
    const stroke = (d: string, tone: string, width: number, more = ''): string =>
      `<path d="${d}" fill="none" stroke="${tone}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
    const disc = (i: number, tone: string, r: number, dy = 0): string => {
      const [x, y] = this.xy(i);
      return `<circle cx="${x}" cy="${y + dy}" r="${r}" fill="${tone}"/>`;
    };
    const darkRooms = rooms.filter((i) => !lit.has(i));
    const litRooms = rooms.filter((i) => lit.has(i));
    const all = dug.map(edge).join('');
    const bright = dug.filter((i) => lit.has(i));

    let svg =
      stroke(all, EARTH.lip, w + S * 0.09, ` transform="translate(0 ${S * 0.035})"`) +
      darkRooms.map((i) => disc(i, EARTH.lip, room + S * 0.045, S * 0.035)).join('') +
      litRooms.map((i) => disc(i, color.glow, room + S * 0.14).replace('/>', ' opacity=".2"/>')).join('') +
      bright.map((i) => stroke(edge(i), color.glow, w + S * 0.24, ' opacity=".2"')).join('') +
      stroke(all, EARTH.hollow, w) +
      darkRooms.map((i) => disc(i, EARTH.hollow, room)).join('') +
      litRooms.map((i) => disc(i, LIT.rim, room + S * 0.02)).join('');
    const pass = (tone: string, width: number, dy: number): string =>
      bright
        .map((i) =>
          stroke(edge(i), tone, width, ` transform="translate(0 ${dy})" data-k="${at(par, i)}-${i}" pathLength="1"`),
        )
        .join('');
    svg +=
      pass(LIT.rim, w, 0) +
      pass(LIT.floor, w * 0.82, S * 0.02) +
      litRooms.map((i) => disc(i, LIT.floor, room - S * 0.04, S * 0.02)).join('') +
      pass(LIT.core, w * 0.46, S * 0.06) +
      litRooms.map((i) => disc(i, LIT.core, room - S * 0.12, S * 0.05)).join('');
    const tunnels = this.one('.tunnels');
    if (!tunnels) return;
    tunnels.innerHTML = svg;

    if (!calmMotion()) {
      // The newest dark stretch grows out of the one before it. New light travels out from the nest.
      for (const way of ways) {
        let n = 0;
        for (const v of way.slice(1)) {
          const k = `${at(par, v)}-${v}`;
          if (!fresh.has(k)) continue;
          for (const p of tunnels.querySelectorAll<SVGPathElement>(`[data-k="${k}"]`))
            p.animate(
              [
                { strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 },
                { opacity: 1, offset: 0.05 },
                { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 },
              ],
              { duration: 110, delay: n * 55, fill: 'backwards' },
            );
          n++;
        }
      }
      for (const i of dug.filter(isNew)) {
        const [x, y] = this.xy(i);
        const [a, b] = this.xy(at(par, i));
        const tip = document.createElementNS(NS, 'circle');
        tip.setAttribute('cx', String(x));
        tip.setAttribute('cy', String(y));
        tip.setAttribute('r', String(w / 2));
        tip.setAttribute('fill', lit.has(i) ? LIT.floor : EARTH.hollow);
        tunnels.append(tip);
        tip
          .animate([{ translate: `${a - x}px ${b - y}px` }, { translate: '0 0' }], { duration: 120 })
          .finished.then(() => {
            tip.remove();
          })
          .catch(() => undefined);
      }
    }

    for (const i of [...L.foods, ...L.honey]) this.thing(i)?.classList.toggle('got', isDug(par, i));
    if (L.soldier >= 0) this.thing(L.soldier)?.classList.toggle('got', posted(L, par));
    this.one('.guards')?.classList.toggle('gone', posted(L, par));
    for (let i = 0; i < L.n; i++) if (at(L.kind, i) === '~') this.thing(i)?.classList.toggle('got', isDug(par, i));
    this.pips(par);
  }

  /** The digs that remain, as lumps of earth in a tray over the grass. */
  private pips(par: Par): void {
    const { L } = this;
    const u = used(L, par);
    const all = allowed(L, par);
    const n = Math.max(u, all);
    const d = Math.min(this.pipRow < 24 ? 12 : 19, (this.width - 36) / n);
    // Just over the grass.
    const y = this.pipTop + this.pipRow / 2 - 1;
    const tall = this.pipRow - 6;
    let out = `<rect x="${this.width / 2 - (n * d) / 2 - 9}" y="${y - tall / 2 - 1}" width="${n * d + 18}" height="${tall + 2}" rx="${tall / 2 + 1}" fill="${bits.INK}" opacity=".55"/>`;
    for (let i = 0; i < n; i++) {
      const x = this.width / 2 + (i - (n - 1) / 2) * d;
      const r = Math.min(d * 0.38, tall * 0.38);
      const extra = i >= L.digs;
      if (i >= all)
        out += `<path d="M${x - r * 0.8} ${y - r * 0.8}l${r * 1.6} ${r * 1.6}m0 ${-r * 1.6}l${-r * 1.6} ${r * 1.6}" stroke="${bits.RED}" stroke-width="3.5" stroke-linecap="round"/>`;
      else if (i < u) out += `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${EARTH.clodLow}"/>`;
      else
        out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${extra ? bits.YELLOW : color.stickLow}"/><circle cx="${x}" cy="${y - r * 0.18}" r="${r * 0.72}" fill="${extra ? mix(bits.YELLOW, color.cream, 0.45) : color.stick}"/>`;
    }
    const tray = this.one('.pips');
    if (tray) tray.innerHTML = out;
  }

  /** Is all the food reached? Then the scout has nothing left to lead. */
  scout(par: Par, pen: number, glide: boolean): void {
    const { L, S } = this;
    const scout = this.one('.scout');
    if (!scout) return;
    const [x, y] = this.xy(pen);
    const from = at(par, pen);
    if (from !== pen && from >= 0) {
      const [a, b] = this.xy(from);
      this.facing = (Math.atan2(y - b, x - a) * 180) / Math.PI;
    }
    const home = pen === L.nest;
    const full = 'o+s'.includes(at(L.kind, pen));
    scout.style.transition = glide ? '' : 'none';
    scout.style.translate = `${x}px ${y}px`;
    scout.style.rotate = `${home ? 0 : this.facing}deg`;
    scout.style.scale = String((S / 100) * 0.66);
    // The queen, the food and the soldiers have their own drawing there.
    scout.style.opacity = home || full || fed(L, par) ? '0' : '1';
  }
}
