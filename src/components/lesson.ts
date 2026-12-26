/** A short explanation, shown the first time a special rule appears. */
import { LIQUIDS } from '../theme.ts';
import { at } from '../util.ts';
import type { Recipe } from '../games/liquid/rules.ts';

const dot = (color: number): string => `<i class="drop" style="--drop:${at(LIQUIDS, color).hex}"></i>`;

/** Blue + yellow = green, in drops. */
export function recipe([a, b, made]: Recipe): string {
  const name = (c: number): string => at(LIQUIDS, c).name;
  return `<span class="recipe" role="img" aria-label="${name(a)} and ${name(b)} make ${name(made)}">${dot(a)}<b>+</b>${dot(b)}<b>=</b>${dot(made)}</span>`;
}

export function lesson(title: string, text: string): string {
  return `<section class="lesson"><h2>${title}</h2><p>${text}</p></section>`;
}
