import { Mesh, MeshBasicMaterial } from 'three';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { Stage3D } from '../../three/scene.ts';
import { BALL_AT, column, glowTexture } from './art.ts';
import { Ball } from './ball.ts';
import { GAP, type Floor } from './deal.ts';
import { Marks } from './marks.ts';
import { Rings, type Flight, type Look } from './rings.ts';
import { AHEAD, BURNS_AT, DROP, partAt, type Happening, type Tower } from './rules.ts';
import { Embers } from './sparks3d.ts';

const BACK = 11.5;
const ABOVE = 7;
const BELOW = 1.7;
const HALF_WIDTH = 0.262;
const NARROWEST = 42;
const BREAKS_FOR = 0.55;
const FOLLOW = 9;
const HIGHEST = 1.8;
const HEATS = [0, 0, 0, 0.45, 0.85] as const;

interface Break {
  readonly floor: Floor;
  readonly force: number;
  readonly mask: number;
  readonly flight: Flight;
  age: number;
}

export class View {
  turnPerPixel = 0.01;
  private readonly stage: Stage3D;
  private readonly rings: Rings;
  private readonly marks: Marks;
  private readonly embers: Embers;
  private readonly ball: Ball;
  private readonly post = new Mesh(column(), new MeshBasicMaterial({ vertexColors: true }));
  private readonly look: Look = { time: 0, heat: 0 };
  private readonly breaks: Break[] = [];
  private focus = 0;
  private shake = 0;

  constructor(element: HTMLElement) {
    this.stage = new Stage3D(element, { near: 15, far: 30 });
    const { scene } = this.stage;
    const map = glowTexture();
    scene.add(this.post);
    this.rings = new Rings(scene);
    this.marks = new Marks(scene, map);
    this.ball = new Ball(scene, map);
    this.embers = new Embers(scene, map);
  }

  reset(): void {
    this.breaks.length = 0;
    this.focus = 0;
    this.shake = 0;
    this.marks.clear();
    this.embers.clear();
    this.ball.reset();
  }

  resize(room: Room): void {
    const aspect = room.width / room.height;
    const wide = Math.max(NARROWEST, (Math.atan(HALF_WIDTH / aspect) * 360) / Math.PI);
    this.stage.fit(room, wide);
    const away = Math.hypot(BACK - BALL_AT, ABOVE);
    const pixelsPerUnit = room.height / 2 / Math.tan((wide * Math.PI) / 360) / away;
    this.turnPerPixel = 1 / (BALL_AT * pixelsPerUnit);
  }

  hit(tower: Tower, happening: Happening): void {
    const { kind, floor, at, amount } = happening;
    const y = -floor.index * DROP;
    if (kind === 'land') {
      this.ball.press();
      this.marks.scorch(floor, at);
      this.embers.burst(0, y + 0.08, BALL_AT, 7, 2.6);
    } else if (kind === 'crack') {
      this.shatter(floor, 0.6, amount);
      this.embers.burst(0, y + 0.1, BALL_AT, 14, 3);
    } else if (kind === 'close') this.embers.burst(0, y + 0.2, BALL_AT, 16, 4);
    else if (kind === 'spike' || kind === 'burn') {
      this.shake = 1;
      this.embers.burst(0, y + 0.3, BALL_AT, 60, 5, 8);
    } else if (kind === 'boost') this.embers.burst(0, y + 0.3, BALL_AT, 30, 4, 7);
    else if (kind === 'lose') this.embers.burst(0, y + 0.5, BALL_AT, 24, 5, 1);
    else if (kind === 'ignite') {
      this.shake = 0.4;
      this.embers.burst(0, tower.y + 0.3, BALL_AT, 36, 6);
    } else if (kind === 'pass') {
      this.shatter(floor, 1, 0);
      if (tower.streak > 1) this.embers.burst(0, y, BALL_AT, 12, 3.5);
    } else if (kind === 'smash') {
      this.shatter(floor, 1.2, 0);
      this.shake = 0.8;
      this.ball.press();
      this.embers.burst(0, y, BALL_AT, 60, 7);
    }
  }

  draw(tower: Tower, dt: number): void {
    this.follow(tower, dt);
    this.floors(tower, dt);
    this.shade(tower);
    this.marks.draw(tower.level, tower.spin, DROP);
    this.ball.draw(tower, this.embers, dt);
    this.embers.move(dt);
    this.post.rotation.y = tower.spin;
    this.post.position.y = this.focus;
    this.stage.draw();
  }

  private shatter(floor: Floor, force: number, mask: number): void {
    if (calmMotion()) return;
    this.breaks.push({ floor, force, mask, flight: { out: 0, tilt: 0, size: 1 }, age: 0 });
  }

  private follow(tower: Tower, dt: number): void {
    const goal = Math.max(tower.y - HIGHEST, Math.min(-tower.level * DROP, tower.y));
    this.focus += (goal - this.focus) * (1 - Math.exp(-dt * FOLLOW));
    this.focus = Math.min(this.focus, tower.y + 0.6);
    this.shake *= Math.exp(-dt * 9);
    const jolt = calmMotion() ? 0 : Math.sin(performance.now() / 18) * this.shake * 0.22;
    const { camera } = this.stage;
    camera.position.set(jolt, this.focus + ABOVE, BACK);
    camera.lookAt(jolt, this.focus - BELOW, 0);
  }

  private floors(tower: Tower, dt: number): void {
    this.look.time = tower.time;
    for (let i = tower.level; i <= tower.level + AHEAD; i++) {
      const under = i === tower.level;
      this.look.heat = under ? (HEATS[tower.bounces + BURNS_AT - tower.burnsAt] ?? 0) : 0;
      this.rings.put(tower.floor(i), tower.spin, -i * DROP, this.look);
    }
    this.look.heat = 0;
    this.debris(tower, dt);
    this.rings.flush();
  }

  private debris(tower: Tower, dt: number): void {
    for (let i = this.breaks.length - 1; i >= 0; i--) {
      const piece = this.breaks[i];
      if (!piece) continue;
      piece.age += dt;
      if (piece.age >= BREAKS_FOR) {
        this.breaks.splice(i, 1);
        continue;
      }
      const { floor, force, mask, flight, age } = piece;
      const gone = age / BREAKS_FOR;
      flight.out = age * 7 * force;
      flight.tilt = gone * 1.3 * force;
      flight.size = (1 - gone) * (1 - gone);
      const y = -floor.index * DROP + age * 1.5;
      if (mask) this.rings.shards(floor, mask, tower.spin, y, flight);
      else this.rings.put(floor, tower.spin, y, this.look, flight);
    }
  }

  private shade(tower: Tower): void {
    let index = tower.level;
    while (index < tower.level + AHEAD && partAt(tower.floor(index), tower.local(tower.floor(index))) === GAP) index++;
    const height = tower.y + index * DROP;
    this.marks.shadow(-index * DROP, Math.max(0.35, 1 - height * 0.12));
  }
}
