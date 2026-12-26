import { buzz } from '../feel/haptics.ts';
import { sound } from '../feel/sound.ts';
import { byId, calmMotion } from '../lib/util.ts';

export const press = (id: string): HTMLButtonElement => byId(id, HTMLButtonElement);

export function onPress(id: string, act: () => void): void {
  press(id).addEventListener('click', () => {
    sound.tick();
    buzz(6);
    act();
  });
}

export function showCard(id: string | null, focus = false): void {
  for (const veil of document.querySelectorAll<HTMLElement>('.veil')) veil.hidden = veil.id !== id;
  if (id !== null && focus) document.querySelector<HTMLElement>(`#${id} .card`)?.focus({ preventScroll: true });
}

export function floatWord(text: string, x: number, y: number): void {
  if (calmMotion()) return;
  const word = document.createElement('span');
  word.className = 'word';
  word.textContent = text;
  word.style.left = `${Math.min(Math.max(x, 70), innerWidth - 70)}px`;
  word.style.top = `${Math.max(y, 8)}px`;
  word.addEventListener('animationend', () => {
    word.remove();
  });
  document.body.append(word);
}

export function fontsReady(): Promise<unknown> {
  return Promise.race([
    Promise.all([document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}
