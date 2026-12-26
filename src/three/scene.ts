import {
  AmbientLight,
  Color,
  DirectionalLight,
  Fog,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  type ColorRepresentation,
} from 'three';
import type { Room } from '../components/run.ts';
import { color } from '../theme.ts';

const SHARPEST = 3;

export class Stage3D {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.1, 200);
  private readonly renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });

  constructor(stage: HTMLElement, fog: { readonly near: number; readonly far: number; readonly hue?: string }) {
    const hue: ColorRepresentation = fog.hue ?? color.night;
    this.scene.fog = new Fog(new Color(hue), fog.near, fog.far);
    const sun = new DirectionalLight('#ffe2c4', 2.4);
    sun.position.set(3, 10, 6);
    this.scene.add(new AmbientLight('#c79bd0', 1.5), sun);
    this.renderer.debug.checkShaderErrors = false;
    stage.replaceChildren(this.renderer.domElement);
  }

  fit({ width, height }: Room, wide = 60): void {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, SHARPEST));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = wide;
    this.camera.updateProjectionMatrix();
  }

  draw(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
