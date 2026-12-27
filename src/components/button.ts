import { icon, type Icon } from './icons.ts';
import { hapticSwitch } from '../feel/haptics.ts';

interface ButtonOptions {
  readonly id: string;
  readonly label: string;
  readonly icon?: Icon;
  readonly look?: 'main' | 'plain' | 'bare';
}

export function button({ id, label, icon: name, look = 'plain' }: ButtonOptions): string {
  const words = name ? ` aria-label="${label}"` : '';
  return `<button id="${id}" type="button" class="btn ${look}${name ? ' square' : ''}"${words}>${name ? icon(name) : label}${hapticSwitch()}</button>`;
}

export function toggle(id: string, label: string): string {
  return `<button id="${id}" type="button" class="row" role="switch" aria-checked="false"><span>${label}</span><i class="switch"></i>${hapticSwitch()}</button>`;
}

export function slider(id: string, label: string, most: number): string {
  return `<label class="row slide"><span>${label}</span><input id="${id}" type="range" min="${-most}" max="${most}" step="1" /></label>`;
}

export function setToggle(element: HTMLElement, on: boolean): void {
  element.setAttribute('aria-checked', String(on));
}
