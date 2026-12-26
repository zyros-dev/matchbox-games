import { Mesh, MeshBasicMaterial } from 'three';
import type { Room } from '../../components/run.ts';
import { calmMotion } from '../../lib/util.ts';
import { Stage3D } from '../../three/scene.ts';
import { BALL_AT, column, glowTexture } from './art.ts';
import { Ball } from './ball.ts';
import { GAP, type Floor } from './deal.ts';
import { Marks } from './marks.ts';
import { Rings } from './rings.ts';
import { AHEAD, DROP, partAt, type Happening, type Tower } from './rules.ts';
import { Embers } from './sparks3d.ts';

const BACK = 11.5;
const ABOVE = 7;
const BELOW = 1.7;
const HALF_WIDTH = 0.262;
const NARROWEST = 42;
const BREAKS_FOR = 0.55;
const FOLLOW = 9;
const HIGHEST = 1.8;

interface Break {
  readonly floor: Floor;
  readonly force: number;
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
  private breaks: Break[] = [];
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
    this.breaks = [];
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

  hit(tower: Tower, { kind, floor, at }: Happening): void {
    const y = -floor.index * DROP;
    if (kind === 'land') {
      this.ball.press();
      this.marks.scorch(floor, at);
      this.embers.burst(0, y + 0.08, BALL_AT, 7, 2.6);
      if (floor.crumbles) this.shatter(floor, 0.7);
    } else if (kind === 'close') this.embers.burst(0, y + 0.2, BALL_AT, 16, 4);
    else if (kind === 'spike') {
      this.shake = 1;
      this.embers.burst(0, y + 0.3, BALL_AT, 60, 5, 8);
    } else if (!floor.broken) this.shatter(floor, kind === 'smash' ? 1.8 : 1);
    if (kind === 'smash') {
      this.shake = 0.7;
      this.ball.press();
      this.embers.burst(0, y, BALL_AT, 50, 7);
    }
    if (tower.streak > 1 && kind === 'pass') this.embers.burst(0, y, BALL_AT, 12, 3.5);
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

  private shatter(floor: Floor, force: number): void {
    if (!calmMotion()) this.breaks.push({ floor, force, age: 0 });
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
    for (let i = tower.level; i <= tower.level + AHEAD; i++) {
      const floor = tower.floor(i);
      if (!floor.broken) this.rings.put(floor, tower.spin, -i * DROP);
    }
    this.breaks = this.breaks.filter((b) => (b.age += dt) < BREAKS_FOR);
    for (const { floor, force, age } of this.breaks) {
      const gone = age / BREAKS_FOR;
      const flight = { out: age * 7 * force, tilt: gone * 1.3 * force, size: 1 - gone * gone };
      this.rings.put(floor, tower.spin, -floor.index * DROP - age * age * 9, flight);
    }
    this.rings.flush();
  }

  private shade(tower: Tower): void {
    let index = tower.level;
    while (index < tower.level + AHEAD && partAt(tower.floor(index), tower.local(tower.floor(index))) === GAP) index++;
    const height = tower.y + index * DROP;
    this.marks.shadow(-index * DROP, Math.max(0.35, 1 - height * 0.12));
  }
}
