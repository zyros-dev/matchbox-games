/** What the next hint says and does. The first press marks the words that matter, the second acts on them. */
import { at } from '../../lib/util.ts';
import { NAMES } from './cast.ts';
import { speaker, type Key, type Night } from './night.ts';
import type { Held } from './rules.ts';
import { against, answer, clash, falseOne, listed, nextFact } from './solver.ts';
import { the } from './view.ts';

export type Tip =
  | { readonly kind: 'mark'; readonly lines: number[]; readonly say: string; readonly about?: Key }
  | { readonly kind: 'false' | 'ring'; readonly say: string }
  | { readonly kind: 'back'; readonly k: Key; readonly say: string }
  | { readonly kind: 'place'; readonly k: Key; readonly place: number; readonly say: string };

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function spot(night: Night, place: number): string {
  if (night.on) return NAMES[at(night.on, place)];
  if (night.at === 'cab') return `cabin ${place + 1}`;
  const name = night.places?.[place] ?? '';
  return night.at === 'job' ? `"${name}"` : name;
}

/** `shown`: the false statement is already marked. `again`: nothing moved since the last hint. */
export function advise(night: Night, a: Held, shown: boolean, again: boolean): Tip {
  const goal = answer(night);
  if (night.wrong && !shown) {
    if (!again) return { kind: 'mark', lines: listed(night, clash(night)), say: "The marked words can't all be true." };
    const who = speaker(at(night.say, falseOne(night))[0]);
    return { kind: 'false', say: `${NAMES[who]} is mistaken. The red line is false.` };
  }
  const wrong = night.rows.flat().find((k) => a[k] !== undefined && a[k] !== goal[k]);
  if (wrong) {
    if (again) return { kind: 'back', k: wrong, say: `${cap(the(wrong))} went back.` };
    const lines = listed(night, against(night, wrong, a[wrong] ?? 0));
    return { kind: 'mark', lines, about: wrong, say: `${cap(the(wrong))} can't ${lines.length ? 'go' : 'be'} there.` };
  }
  const f = nextFact(night, a);
  if (!f) return { kind: 'ring', say: 'All in place. Ring the bell.' };
  const place = goal[f.got] ?? 0;
  if (again) return { kind: 'place', k: f.got, place, say: `${cap(the(f.got))}: ${spot(night, place)}.` };
  const lines = listed(night, f.set);
  const say = lines.length ? `The marked words place ${the(f.got)}.` : `${cap(the(f.got))} has one place left.`;
  return { kind: 'mark', lines, about: f.got, say };
}
