import { icon, type Icon } from './icons.ts';
import { hapticSwitch } from '../feel/touch.ts';

interface ButtonOptions {
  readonly id: string;
  readonly label: string;
  /** Show an icon in place of the words. The label is still read aloud. */
  readonly icon?: Icon;
  /** `main` is amber, one per screen. `ghost` has no face. */
  readonly look?: 'main' | 'plain' | 'ghost';
}

/** A raised button that sinks when pressed. */
export function button({ id, label, icon: name, look = 'plain' }: ButtonOptions): string {
  const words = name ? ` aria-label="${label}"` : '';
  return `<button id="${id}" type="button" class="btn ${look}${name ? ' square' : ''}"${words}>${name ? icon(name) : label}${hapticSwitch()}</button>`;
}

export function toggle(id: string, label: string): string {
  return `<button id="${id}" type="button" class="row" role="switch" aria-checked="false"><span>${label}</span><i class="switch"></i>${hapticSwitch()}</button>`;
}

export function setToggle(element: HTMLElement, on: boolean): void {
  element.setAttribute('aria-checked', String(on));
}
