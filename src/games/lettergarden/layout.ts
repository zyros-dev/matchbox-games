export interface Layout {
  readonly W: number;
  readonly H: number;
  readonly S: number;
  readonly c: number;
  readonly x: number;
  readonly y: number;
  readonly cx: number;
  readonly cy: number;
  readonly tagX: number;
  readonly tagY: number;
  readonly hex: number;
  readonly combX: number;
  readonly combY: number;
}

const TAG = 46;
const ROOMY = 255;
const READABLE = 22;

export function fit(W: number, H: number, cols: number, rows: number): Layout {
  let best = { score: -Infinity, S: Math.min(W, H) * 0.7, side: false, c: 12, bw: W, bh: H * 0.4 };
  for (let S = 130; S <= 380; S += 5) {
    for (const side of [false, true]) {
      const bw = side ? W - S - 8 : W;
      const bh = side ? H : H - S - TAG - 6;
      if (side ? S + TAG > H : S > W - 4) continue;
      const c = Math.min(60, (bw - 24) / cols, (bh - 14) / rows);
      const squares = Math.min(c, 36) + Math.max(0, c - 36) * 0.3 + Math.min(c, READABLE) * 1.5;
      const roomy = Math.min(ROOMY, W * 0.74);
      const petals = Math.min(S, roomy) * 0.2 + Math.max(0, S - roomy) * 0.08;
      const score = squares + petals - (side && W < H * 1.05 ? 10 : 0);
      if (c > 8 && score > best.score) best = { score, S, side, c, bw, bh };
    }
  }
  const { S, side, c, bw, bh } = best;
  const spare = side ? Math.max(0, W - S - 8 - c * cols - 24) : 0;
  const cx = side ? W - S / 2 - spare / 3 - 2 : W / 2;
  const cy = side ? (H + TAG) / 2 : H - S / 2 - 3;
  const hex = Math.min(17, Math.max(9, S * 0.048));
  const gap = side ? 0 : (W - S) / 2;
  return {
    W,
    H,
    S,
    c,
    x: side ? spare / 3 + (bw - spare - c * cols) / 2 : (W - c * cols) / 2,
    y: Math.max(8, (bh - c * rows) / 2),
    cx,
    cy,
    tagX: cx,
    tagY: cy - S / 2 - TAG / 2 + 2,
    hex,
    combX: Math.min(W - hex * 2.2, cx + S / 2 + (gap > 55 ? hex * 1.2 : -hex * 1.4)),
    combY: Math.min(cy + S / 2 - hex * 1.9, H - hex * 3),
  };
}
