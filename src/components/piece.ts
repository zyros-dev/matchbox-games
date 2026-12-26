import { hapticSwitch } from '../feel/haptics.ts';

interface PieceOptions {
  readonly label: string;
  readonly look?: string;
  readonly data?: Readonly<Record<string, string | number>>;
  readonly art?: string;
  readonly style?: string;
}

export function piece({ label, look = '', data = {}, art = '', style = '' }: PieceOptions): string {
  const extra = Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`);
  return `<button type="button" class="piece ${look}" aria-label="${label}" style="${style}"${extra.join('')}>${art}${hapticSwitch()}</button>`;
}
