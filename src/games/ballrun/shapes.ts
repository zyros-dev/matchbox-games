import { BoxGeometry, BufferAttribute, BufferGeometry, Color, SphereGeometry, Vector3 } from 'three';
import { ATLAS, frontFace, paint, sideFace, topFace, type Face } from './art.ts';

export function matchboxShape(size: number, wide: number, high: number, deep: number): BoxGeometry {
  const shape = new BoxGeometry(wide, high, deep);
  const faces = [sideFace, sideFace, topFace(size), topFace(size), frontFace(size), frontFace(size)];
  const uv = shape.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    const { x, y, w, h }: Face = faces[Math.floor(i / 4)] ?? sideFace;
    uv.setXY(i, (x + uv.getX(i) * w) / ATLAS, 1 - (y + (1 - uv.getY(i)) * h) / ATLAS);
  }
  return shape;
}

const CHEVRON = [-0.35, -0.6, 0.35, 0, -0.35, 0.6] as const;

export function chevronShape(): BufferGeometry {
  const [ax, az, bx, bz, cx, cz] = CHEVRON;
  const bar = 0.4;
  const quad = (x1: number, z1: number, x2: number, z2: number): number[] => [
    ...[x1, 0, z1, x2, 0, z2, x2 - bar, 0, z2],
    ...[x1, 0, z1, x2 - bar, 0, z2, x1 - bar, 0, z1],
  ];
  const at = new Float32Array([...quad(ax, az, bx, bz), ...quad(bx, bz, cx, cz)]);
  return new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3));
}

const CRACKS = [
  [1, 0.2, 0.1],
  [-1, -0.3, 0.2],
  [0.2, 1, -0.3],
  [-0.3, -1, -0.2],
  [0.1, 0.3, 1],
  [-0.2, -0.1, -1],
].map(([x = 0, y = 0, z = 0]) => new Vector3(x, y, z).normalize());

const soft = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function emberShape(radius: number): SphereGeometry {
  const shape = new SphereGeometry(radius, 48, 32);
  const at = shape.getAttribute('position');
  const hues = new Float32Array(at.count * 3);
  const point = new Vector3();
  const hue = new Color();
  const band = new Color(paint.emberBand);
  const crack = new Color(paint.emberCrack);
  for (let i = 0; i < at.count; i++) {
    point.fromBufferAttribute(at, i).normalize();
    const near = Math.min(...CRACKS.map((c) => point.angleTo(c)));
    hue.set(paint.emberBase).lerp(band, soft(0.45, 0.75, near));
    hue.lerp(crack, 1 - soft(0.2, 0.42, near));
    hue.toArray(hues, i * 3);
  }
  shape.setAttribute('color', new BufferAttribute(hues, 3));
  return shape;
}
