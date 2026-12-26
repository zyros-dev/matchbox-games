/** A value pulled toward a target, with bounce. */
export class Spring {
  value: number;
  target: number;
  speed = 0;
  private readonly k: number;
  private readonly d: number;

  constructor(preset: { readonly k: number; readonly d: number }, value = 0) {
    this.k = preset.k;
    this.d = preset.d;
    this.value = value;
    this.target = value;
  }

  /** Advance by dt seconds. Returns false once it has come to rest. */
  step(dt: number): boolean {
    const parts = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / parts;
    for (let i = 0; i < parts; i++) {
      this.speed += ((this.target - this.value) * this.k - this.speed * this.d) * h;
      this.value += this.speed * h;
    }
    if (Math.abs(this.speed) > 0.004 || Math.abs(this.target - this.value) > 0.0008) return true;
    this.value = this.target;
    this.speed = 0;
    return false;
  }

  settle(value = this.target): void {
    this.value = this.target = value;
    this.speed = 0;
  }
}
