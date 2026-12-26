import { hapticSwitch } from '../feel/touch.ts';

interface PieceOptions {
  /** Read aloud: what it is and where. */
  readonly label: string;
  /** Classes besides `piece`. */
  readonly look?: string;
  /** Becomes data-* attributes, so a tap handler can tell pieces apart. */
  readonly data?: Readonly<Record<string, string | number>>;
  /** What to draw inside, usually an <svg>. */
  readonly art?: string;
  readonly style?: string;
  /** False for pieces that are dragged: the switch would hold on to the finger. */
  readonly tick?: boolean;
}

/** Something on the board that can be tapped. It gives the iPhone tick. Listen with `onTap` from feel/touch.ts. */
export function piece({ label, look = '', data = {}, art = '', style = '', tick = true }: PieceOptions): string {
  const extra = Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`);
  return `<button type="button" class="piece ${look}" aria-label="${label}" style="${style}"${extra.join('')}>${art}${tick ? hapticSwitch() : ''}</button>`;
}
