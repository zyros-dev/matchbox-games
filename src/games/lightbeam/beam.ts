/** The light, painted on a canvas so it can travel along its path. */
import { color } from '../../theme.ts';
import { BEAMS, markPath } from './art.ts';
import { DX, DY, type Color, type Segment, type Trace } from './rules.ts';
import { at } from '../../lib/util.ts';

interface Ray {
  readonly c: Color;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly length: number;
  readonly end: Segment['end'];
  /** Another color runs along the same way, so both are drawn thinner and side by side. */
  readonly shared: boolean;
  /** When it starts to grow, and how long it takes. */
  from: number;
  time: number;
}

const FADE = 160;

export class Beam {
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D | null;
  private rays = new Map<number, Ray>();
  private old: Ray[] = [];
  private oldAt = 0;
  private frame = 0;
  /** Pixels for one board unit, and the margin around the board in units. */
  private scale = 1;
  private margin = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d');
  }

  size(width: number, height: number, unit: number, margin: number): void {
    const sharp = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round((width + margin * 2) * unit * sharp);
    this.canvas.height = Math.round((height + margin * 2) * unit * sharp);
    this.scale = unit * sharp;
    this.margin = margin;
    this.run();
  }

  /**
   * Show the light of a trace. Parts that were there before stay. New parts grow from where the change is, `step`
   * milliseconds for each cell. Returns for every cell how long the light takes to reach it.
   */
  show(result: Trace, w: number, step: number): Map<number, number> {
    const now = performance.now();
    const edge = (s: Segment): string => {
      const j = s.i + at(DX, s.d) + at(DY, s.d) * w;
      return s.end ? `${s.i}>${s.d}` : `${Math.min(s.i, j)}-${Math.max(s.i, j)}`;
    };
    const colors = new Map<string, Set<Color>>();
    for (const s of result.segments) colors.set(edge(s), (colors.get(edge(s)) ?? new Set()).add(s.c));
    const fresh = result.segments.filter((s) => !this.rays.has(s.key));
    const first = Math.min(...fresh.map((s) => s.n));
    const last = Math.max(...fresh.map((s) => s.n));
    const each = fresh.length ? Math.min(step, (step * 13) / (last - first + 1)) : 0;
    const next = new Map<number, Ray>();
    const reach = new Map<number, number>();
    for (const s of result.segments) {
      const shared = (colors.get(edge(s))?.size ?? 0) > 1;
      const off = shared && s.c ? (s.c - 2) * 11 : 0;
      const dx = at(DX, s.d);
      const dy = at(DY, s.d);
      const known = this.rays.has(s.key);
      const wait = known ? 0 : each * (s.n - first);
      next.set(s.key, {
        c: s.c,
        x: (s.i % w) * 100 + 50 + Math.abs(dy) * off,
        y: Math.floor(s.i / w) * 100 + 50 + Math.abs(dx) * off,
        dx,
        dy,
        length: s.end === 'wall' ? 50 : s.end ? 62 : 100,
        end: s.end,
        shared,
        from: now + wait,
        time: known ? 0 : each,
      });
      const j = s.i + dx + dy * w;
      if (s.end !== 'wall') reach.set(j, Math.min(reach.get(j) ?? Infinity, known ? 0 : wait + each));
    }
    this.old = [...this.rays].filter(([key]) => !next.has(key)).map(([, ray]) => ray);
    this.oldAt = step ? now : -FADE;
    this.rays = next;
    this.run();
    return reach;
  }

  clear(): void {
    this.rays = new Map();
    this.old = [];
  }

  private run(): void {
    cancelAnimationFrame(this.frame);
    this.paint(performance.now());
  }

  private paint(now: number): void {
    const { pen, canvas, scale, margin } = this;
    if (!pen) return;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(scale, 0, 0, scale, margin * scale, margin * scale);
    pen.lineCap = 'round';
    let moving = false;
    const part = (r: Ray): number => {
      if (now >= r.from + r.time) return 1;
      moving = true;
      return Math.max(0, (now - r.from) / r.time);
    };
    const gone = 1 - (now - this.oldAt) / FADE;
    if (gone > 0 && this.old.length) {
      moving = true;
      this.layers(
        this.old.map((r) => [r, 1]),
        gone * 0.7,
      );
    }
    const drawn: (readonly [Ray, number])[] = [...this.rays.values()].map((r) => [r, part(r)] as const);
    this.layers(drawn, 1);
    for (const [r, p] of drawn) {
      if (p <= 0) continue;
      const beam = BEAMS[r.c];
      const x = r.x + r.dx * r.length * p;
      const y = r.y + r.dy * r.length * p;
      // The bright head of a part that is still travelling, or a spot where it stops.
      if (p < 1 || r.end) {
        const radius = p < 1 ? 26 : 19;
        const spot = pen.createRadialGradient(x, y, 0, x, y, radius);
        spot.addColorStop(0, beam.core);
        spot.addColorStop(0.35, beam.body);
        spot.addColorStop(1, `${beam.glow}00`);
        pen.fillStyle = spot;
        pen.beginPath();
        pen.arc(x, y, radius, 0, 7);
        pen.fill();
      }
      if (r.c && !r.end && p > 0.6) {
        const mark = new Path2D(markPath(r.c, r.x + r.dx * 50, r.y + r.dy * 50, 12));
        pen.fillStyle = beam.body;
        pen.strokeStyle = color.night;
        pen.lineWidth = 5;
        pen.lineJoin = 'round';
        pen.stroke(mark);
        pen.fill(mark);
        pen.strokeStyle = beam.core;
        pen.lineWidth = 2;
        pen.stroke(mark);
      }
    }
    if (moving)
      this.frame = requestAnimationFrame((t) => {
        this.paint(t);
      });
  }

  /** Wide soft glow first, then the colored body, then the bright middle. One stroke per color, so joints stay even. */
  private layers(rays: readonly (readonly [Ray, number])[], alpha: number): void {
    const { pen } = this;
    if (!pen) return;
    const LAYERS = [
      { width: 40, alpha: 0.13, key: 'glow' },
      { width: 24, alpha: 0.28, key: 'glow' },
      { width: 11, alpha: 1, key: 'body' },
      { width: 4.5, alpha: 1, key: 'core' },
    ] as const;
    for (const layer of LAYERS)
      for (const c of [0, 1, 2, 3] as const)
        for (const shared of [false, true]) {
          pen.beginPath();
          let any = false;
          for (const [r, p] of rays) {
            if (r.c !== c || r.shared !== shared || p <= 0) continue;
            any = true;
            pen.moveTo(r.x, r.y);
            pen.lineTo(r.x + r.dx * r.length * p, r.y + r.dy * r.length * p);
          }
          if (!any) continue;
          pen.globalAlpha = layer.alpha * alpha;
          pen.strokeStyle = BEAMS[c][layer.key];
          pen.lineWidth = layer.width * (shared ? 0.7 : 1);
          pen.stroke();
        }
    pen.globalAlpha = 1;
  }
}
