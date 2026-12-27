import {
  AdditiveBlending,
  BufferGeometry,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  SpriteMaterial,
} from 'three';
import { AMBER, RED, VIOLET, ball, flat } from '../../components/label.ts';
import { PART_ANGLE } from './deal.ts';

export const HUES = {
  safe: '#b35a8c',
  safeOdd: '#a44f80',
  turning: '#24b39c',
  turningOdd: '#1c9c88',
  danger: '#c4213f',
  glass: '#b9d2ff',
  glassOdd: '#a6c2f7',
  boost: '#ffd23e',
  boostGlow: '#fff0a8',
  boostMark: '#5a2a00',
  hider: '#74213f',
  hiderWarn: '#ff9a1f',
  hole: '#1c030c',
  hot: '#ff6a00',
  flameTail: '#ff3d12',
  white: '#ffffff',
  fire: '#ff6a1f',
  spark: ['#ffd257', '#ff9a3c', '#ff7a22', '#fff3cf'],
  spikeFoot: '#8c0f2a',
  spikeTip: '#fff1dc',
  towerLight: '#6a2c50',
  towerDark: '#3d1736',
  towerGroove: '#2d0f27',
  core: '#fff3cf',
  middle: '#ffae1a',
  low: '#f5601a',
  scorch: '#3a0a10',
  shadow: '#12030f',
} as const;

export const INNER = 1.05;
export const OUTER = 3;
export const BALL_AT = 2.25;
export const BALL_SIZE = 0.36;
export const TOWER = 1.12;
const RIM = 0.13;
const LIP = 0.22;
const THICK = 0.42;
const SLICES = 3;
const THORNS = [
  [2.7, -0.085],
  [2.25, 0.07],
  [1.75, -0.07],
  [1.38, 0.075],
] as const;

interface Mesh {
  readonly points: number[];
  readonly shades: number[];
}

type Spot = readonly [radius: number, angle: number, y: number];

function quad(mesh: Mesh, a: Spot, b: Spot, c: Spot, d: Spot, shade: number): void {
  for (const [radius, angle, y] of [a, b, c, a, c, d]) {
    mesh.points.push(radius * Math.sin(angle), y, radius * Math.cos(angle));
    mesh.shades.push(shade, shade, shade);
  }
}

function arc(mesh: Mesh, inner: number, outer: number, from: number, to: number): void {
  for (let i = 0; i < SLICES; i++) {
    const a = from + ((to - from) * i) / SLICES;
    const b = from + ((to - from) * (i + 1)) / SLICES;
    const rim = outer - RIM;
    quad(mesh, [inner, a, 0], [rim, a, 0], [rim, b, 0], [inner, b, 0], 0.85);
    quad(mesh, [rim, a, 0], [outer, a, 0], [outer, b, 0], [rim, b, 0], 1.45);
    quad(mesh, [outer, a, 0], [outer, a, -LIP], [outer, b, -LIP], [outer, b, 0], 0.5);
    quad(mesh, [outer, a, -LIP], [outer, a, -THICK], [outer, b, -THICK], [outer, b, -LIP], 0.22);
  }
  for (const a of [from, to]) quad(mesh, [inner, a, 0], [outer, a, 0], [outer, a, -THICK], [inner, a, -THICK], 0.33);
}

function built(mesh: Mesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(mesh.points, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(mesh.shades, 3));
  return geometry;
}

export function slab(): BufferGeometry {
  const mesh: Mesh = { points: [], shades: [] };
  arc(mesh, INNER, OUTER, -PART_ANGLE / 2, PART_ANGLE / 2);
  return built(mesh);
}

export function cracked(): BufferGeometry {
  const mesh: Mesh = { points: [], shades: [] };
  const half = PART_ANGLE / 2 - 0.018;
  arc(mesh, INNER, 1.86, -half, half);
  arc(mesh, 1.98, OUTER, -half, -0.035);
  arc(mesh, 1.98, OUTER - 0.12, 0.012, half);
  return built(mesh);
}

type Paint = (x: number, y: number, z: number) => readonly [r: number, g: number, b: number];

function painted(geometry: BufferGeometry, paint: Paint): BufferGeometry {
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) colors.push(...paint(position.getX(i), position.getY(i), position.getZ(i)));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

const linear = (hex: string): [number, number, number] => {
  const part = (i: number): number => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2;
  return [part(1), part(3), part(5)];
};

const blend = (from: string, to: string, amount: number): [number, number, number] => {
  const a = linear(from);
  const b = linear(to);
  const t = Math.max(0, Math.min(1, amount));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};

export function spikes(): BufferGeometry {
  const mesh: Mesh = { points: [], shades: [] };
  const tall = 0.56;
  for (const [radius, angle] of THORNS) {
    const cone = new ConeGeometry(0.21, tall, 7, 1, true).toNonIndexed();
    cone.translate(radius * Math.sin(angle), tall / 2, radius * Math.cos(angle));
    const position = cone.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) - radius * Math.sin(angle);
      const y = position.getY(i);
      mesh.points.push(position.getX(i), y, position.getZ(i));
      const lit = x < 0 ? 1 : 0.72;
      mesh.shades.push(...blend(HUES.spikeFoot, HUES.spikeTip, (y / tall) * 1.5 - 0.15).map((v) => v * lit));
    }
    cone.dispose();
  }
  return built(mesh);
}

function flatShape(geometry: BufferGeometry, mesh: Mesh): void {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = plain.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    mesh.points.push(position.getX(i), position.getY(i), position.getZ(i));
    mesh.shades.push(1, 1, 1);
  }
  plain.dispose();
  geometry.dispose();
}

export function holes(): BufferGeometry {
  const mesh: Mesh = { points: [], shades: [] };
  for (const [radius, angle] of THORNS) {
    const hole = new CircleGeometry(0.17, 10);
    hole.rotateX(-Math.PI / 2);
    hole.translate(radius * Math.sin(angle), 0.012, radius * Math.cos(angle));
    flatShape(hole, mesh);
  }
  return built(mesh);
}

export function times(): BufferGeometry {
  const mesh: Mesh = { points: [], shades: [] };
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    const bar = new BoxGeometry(0.16, 0.08, 0.82);
    bar.rotateY(turn);
    bar.translate(0, 0.04, BALL_AT);
    flatShape(bar, mesh);
  }
  return built(mesh);
}

export function column(): BufferGeometry {
  const sides = 18;
  const geometry = new CylinderGeometry(TOWER, TOWER, 60, sides, 1, true).toNonIndexed();
  const position = geometry.getAttribute('position');
  const colors: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    const face = Math.floor(i / 6);
    const hue = face % 3 === 0 ? HUES.towerGroove : face % 3 === 1 ? HUES.towerLight : HUES.towerDark;
    for (let k = 0; k < 3; k++) colors.push(...linear(hue));
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

export function emberBall(): BufferGeometry {
  return painted(new SphereGeometry(BALL_SIZE, 20, 16), (x, y) => {
    const up = y / BALL_SIZE;
    const shine = Math.hypot(x / BALL_SIZE + 0.35, up - 0.55);
    if (shine < 0.38) return linear(HUES.core);
    return up > 0 ? blend(HUES.middle, HUES.core, up - 0.35) : blend(HUES.middle, HUES.low, -up * 1.4);
  });
}

export function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  if (pen) {
    const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, 'rgb(255 255 255 / 1)');
    fade.addColorStop(0.35, 'rgb(255 255 255 / 0.55)');
    fade.addColorStop(1, 'rgb(255 255 255 / 0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

function soft(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, alpha: number): void {
  const fade = pen.createRadialGradient(x, y, radius * 0.4, x, y, radius);
  fade.addColorStop(0, `rgb(255 255 255 / ${alpha})`);
  fade.addColorStop(1, 'rgb(255 255 255 / 0)');
  pen.fillStyle = fade;
  pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function splatTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  if (pen) {
    soft(pen, 32, 32, 19, 0.75);
    for (let i = 0; i < 9; i++) {
      const angle = i * 2.4;
      const far = 15 + (i % 3) * 4;
      soft(pen, 32 + Math.cos(angle) * far, 32 + Math.sin(angle) * far, 7 - (i % 3) * 1.5, 0.7);
    }
  }
  return new CanvasTexture(canvas);
}

export function glow(map: CanvasTexture): SpriteMaterial {
  return new SpriteMaterial({
    map,
    color: HUES.middle,
    opacity: 0.55,
    blending: AdditiveBlending,
    depthWrite: false,
  });
}

export const lessonArt = `<svg viewBox="0 0 96 90" width="132" aria-hidden="true">${
  flat(40, 4, 16, 82, '#4b1c3c', 6) +
  flat(6, 46, 46, 12, VIOLET, 6) +
  flat(66, 46, 24, 12, HUES.boost, 6) +
  '<path d="M73 47l10 10M83 47l-10 10" stroke="#5a2a00" stroke-width="3.5"/>' +
  flat(6, 74, 84, 12, RED, 6) +
  '<path d="M9 75l6-12 6 12 6-12 6 12z" fill="#ffe6d6"/>' +
  ball(60, 24, 11, AMBER)
}</svg>`;
