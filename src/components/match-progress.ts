import { flame } from './flame.ts';

/** Progress as a match: the flame moves along the stick. */
export function matchProgress(id: string): string {
  return `<div id="${id}" class="match" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i class="stick"></i><span class="fire">${flame()}</span></div>`;
}

export function setMatch(element: HTMLElement, part: number): void {
  const before = element.style.getPropertyValue('--part');
  element.style.setProperty('--part', part.toFixed(3));
  element.setAttribute('aria-valuenow', String(Math.round(part * 100)));
  if (before === '' || Number(before) >= part) return;
  element.classList.remove('flare');
  element.getBoundingClientRect(); // restarts the animation
  element.classList.add('flare');
}
