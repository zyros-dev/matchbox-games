/** Array access that must succeed. */
export function at<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new RangeError(`No item ${index} in a list of ${list.length}`);
  return value;
}

/** Color a mixed toward color b. Both are #rrggbb. */
export function mix(a: string, b: string, amount: number): string {
  const part = (hex: string, i: number): number => parseInt(hex.slice(i, i + 2), 16);
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(part(a, i) * (1 - amount) + part(b, i) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Read JSON from storage. Anything unreadable counts as missing. */
export function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
  } catch {
    return null;
  }
}

export function writeText(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing can refuse storage. The game still plays.
  }
}

/** Find an element by id and check its type. */
export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) throw new Error(`Missing element #${id}`);
  return found;
}

export function calmMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
