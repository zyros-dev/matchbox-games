import { mix } from '../lib/util.ts';

interface MatchboxOptions {
  readonly sleeve: string;
  readonly art: string;
  /** 0 to 1, shown on the striking strip. */
  readonly part: number;
}

const MATCHES = ['#3a2430', '#f0453f', '#f0453f', '#f0453f', '#f0453f'] as const;

/** A matchbox with a picture on its label. Add the class `open` to an ancestor to slide it open. */
export function matchbox({ sleeve, art, part }: MatchboxOptions): string {
  const sticks = MATCHES.map((head) => `<i style="--head:${head}"></i>`).join('');
  const colors = `--sleeve:${sleeve};--under:${mix(sleeve, '#200018', 0.36)};--strip:${mix(sleeve, '#200018', 0.55)}`;
  return `<span class="matchbox" style="${colors}"><span class="drawer">${sticks}</span><span class="sleeve"><span class="label"><svg viewBox="0 0 100 90" aria-hidden="true">${art}</svg></span><span class="strip"><i style="width:${(part * 100).toFixed(1)}%"></i></span></span></span>`;
}
