/** The room as SVG: walls, door, torches, floor stones, pits and pillars, and the marks on the floor. */
import { color, LIQUIDS } from '../../theme.ts';
import { at } from '../../lib/util.ts';
import { rng } from '../../lib/rng.ts';
import { GLYPH, HERO, MONSTER } from './art.ts';
import type { Kind, Plan, Pos, Room } from './rules.ts';

export const corner = (room: Room, i: number): [number, number] => [(i % room.w) * 100, Math.floor(i / room.w) * 100];

/** The part of the drawing around the floor, in the same units. */
export const EDGE = { side: 34, top: 100, bottom: 34 } as const;

const DANGER = at(LIQUIDS, 0).hex;
const STONE = [color.plum, '#72314f', '#65294a'] as const;

function walls(room: Room): string {
  const W = room.w * 100;
  const H = room.h * 100;
  const left = -EDGE.side;
  let s = `<rect x="${left}" y="${-EDGE.top + 8}" width="${W + 2 * EDGE.side}" height="${H + EDGE.top + EDGE.bottom}" rx="34" fill="${color.deep}" opacity=".6"/>
<rect x="${left}" y="${-EDGE.top}" width="${W + 2 * EDGE.side}" height="${H + EDGE.top + EDGE.bottom - 4}" rx="34" fill="${color.plumLow}"/>`;
  const block = (x: number, y: number, w: number, h: number, fill: string): string =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${fill}"/><path d="M${x + 10} ${y + 4}h${w - 20}" stroke="#a5567a" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
  // The far wall is two courses of cut stone.
  for (let r = 0; r < 2; r++) {
    const step = (W + 2 * EDGE.side - 12) / (r ? 5 : 4);
    for (let k = 0; k < (r ? 5 : 4); k++)
      s += block(left + 6 + k * step + 2, -EDGE.top + 7 + r * 45, step - 4, 41, (k % 2) ^ r ? '#5a2344' : '#632849');
  }
  for (let y = 0; y < room.h; y++) {
    s +=
      block(left + 4, y * 100 + 4, EDGE.side - 8, 94, '#5a2344') +
      block(W + 4, y * 100 + 4, EDGE.side - 8, 94, '#54203f');
  }
  for (let x = 0; x < room.w; x++) s += block(x * 100 + 2, H + 4, 96, EDGE.bottom - 10, '#632849');
  return s;
}

function door(W: number): string {
  const c = W / 2;
  return `<path d="M${c - 50} 2V-52Q${c - 50}-90 ${c}-90T${c + 50}-52V2z" fill="${color.plumEdge}"/>
<path d="M${c - 40} 0V-50Q${c - 40}-80 ${c}-80T${c + 40}-50V0z" fill="#ffd98a"/>
<g class="leaf l"><path d="M${c - 40} 0V-50Q${c - 40}-80 ${c}-80V0z" fill="${color.wood}"/><path d="M${c - 27} 0v-70M${c - 13} 0v-77" stroke="#5c2738" stroke-width="4"/><path d="M${c - 40}-22h36M${c - 39}-54h35" stroke="${color.woodLow}" stroke-width="8"/><circle cx="${c - 10}" cy="-36" r="5" fill="${color.stick}"/></g>
<g class="leaf r"><path d="M${c + 40} 0V-50Q${c + 40}-80 ${c}-80V0z" fill="#743440"/><path d="M${c + 27} 0v-70M${c + 13} 0v-77" stroke="#512031" stroke-width="4"/><path d="M${c + 40}-22h-36M${c + 39}-54h-35" stroke="${color.woodLow}" stroke-width="8"/><circle cx="${c + 10}" cy="-36" r="5" fill="${color.stick}"/></g>`;
}

function torch(x: number): string {
  return `<g transform="translate(${x} -40)"><circle class="halo" r="88" cy="-14" fill="url(#dn-torch)"/>
<path d="M-10 0h20l-6 34h-8z" fill="${color.wood}"/><path d="M-10 0h8v34h-2z" fill="${color.woodLight}"/><rect x="-15" y="-6" width="30" height="11" rx="5" fill="${color.stickLow}"/>
<g class="burn"><g class="flick"><path d="M1-48C12-36 19-27 17-17 15-7 9-4 0-4S-17-8-17-19c0-8 6-12 5-18 3 3 5 4 6 3 2-5 5-10 7-14z" fill="#ff7a22"/><path d="M1-32c7 8 9 13 8 17-2 6-5 8-9 8s-9-3-9-9 6-9 10-16z" fill="#ffd257"/></g></g>
<g class="smoke" fill="${color.dim}"><circle cy="-14" r="6"/><circle cx="6" cy="-28" r="5"/><circle cx="1" cy="-40" r="3.500"/></g></g>`;
}

function floor(room: Room, level: number): string {
  const r = rng(level);
  let s = `<rect width="${room.w * 100}" height="${room.h * 100}" rx="16" fill="${color.plumEdge}"/>`;
  for (let i = 0; i < room.n; i++) {
    const [x, y] = corner(room, i);
    const fill = r.pick(STONE);
    const crack = r.int(9);
    if (at(room.pit, i)) {
      s += `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="94" height="94" rx="24" fill="${color.wood}"/><rect x="7" y="9" width="86" height="86" rx="21" fill="${color.deep}"/>
<path d="M7 40V30Q7 9 28 9h44q21 0 21 21v10q-12-12-43-12T7 40z" fill="${color.plumEdge}"/><ellipse cx="50" cy="66" rx="32" ry="20" fill="#050107"/></g>`;
      continue;
    }
    s += `<g transform="translate(${x} ${y})"><rect x="4" y="6" width="92" height="91" rx="18" fill="${color.plumLow}"/><rect x="4" y="3" width="92" height="88" rx="18" fill="${fill}"/>
<path d="M20 8h60" stroke="#b86a8c" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;
    if (crack === 0)
      s += `<path d="M22 66l12 4 6 11" fill="none" stroke="${color.plumLow}" stroke-width="4" stroke-linecap="round"/>`;
    if (crack === 1)
      s += `<circle cx="72" cy="26" r="5" fill="${color.plumLow}"/><circle cx="82" cy="36" r="3" fill="${color.plumLow}"/>`;
    s += '</g>';
  }
  return s;
}

function pillars(room: Room): string {
  return room.wall
    .map((wall, i) => {
      if (!wall) return '';
      const [x, y] = corner(room, i);
      return `<g transform="translate(${x} ${y})"><ellipse cx="52" cy="90" rx="48" ry="11" fill="${color.shadow}" opacity=".45"/>
<rect x="8" y="20" width="84" height="74" rx="14" fill="#4b1c3c"/><rect x="8" y="20" width="40" height="66" rx="14" fill="#632849"/>
<rect x="6" y="5" width="88" height="54" rx="16" fill="#8d4668"/><path d="M20 11h58" stroke="#d091ae" stroke-width="5" stroke-linecap="round"/>
<path d="M30 36l14-9 10 8 17-6" fill="none" stroke="#72314f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    })
    .join('');
}

const sprite = (art: string, cls: string, id: string, shade: number): string =>
  `<g class="who ${cls}" id="${id}"><g class="glide"><ellipse class="shade" cx="50" cy="90" rx="${shade}" ry="8" fill="${color.shadow}" opacity=".5"/><g class="react"><g class="fall"><g class="face">${art}</g></g></g></g></g>`;

const heart = (x: number, cls: string): string =>
  `<path class="${cls}" d="M${x} 22q-14-8-12-16 4-9 12-1 8-8 12 1 2 8-12 16z" fill="${DANGER}" stroke="${color.cream}" stroke-width="3.500" stroke-linejoin="round"/>`;
const PIPS = `<g class="pips">${heart(14, 'first')}${heart(42, 'second')}</g>`;

export function drawRoom(room: Room, level: number): string {
  const W = room.w * 100;
  const H = room.h * 100;
  const foes = room.kinds
    .map((k, m) =>
      sprite(MONSTER[k] + (k === 't' ? PIPS : ''), 'foe', `dn-m${m}`, k === 't' ? 40 : k === 'b' ? 22 : 31),
    )
    .join('');
  return `<svg class="room" viewBox="${-EDGE.side} ${-EDGE.top} ${W + 2 * EDGE.side} ${H + EDGE.top + EDGE.bottom}" aria-hidden="true">
<defs><radialGradient id="dn-torch"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a22" stop-opacity="0"/></radialGradient>
<radialGradient id="dn-glow"><stop offset="0" stop-color="#ffc34d" stop-opacity=".62"/><stop offset=".4" stop-color="#ff9a3c" stop-opacity=".26"/><stop offset="1" stop-color="#ff7a22" stop-opacity="0"/></radialGradient>
<radialGradient id="dn-dark" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="480"><stop offset=".18" stop-color="${color.deep}" stop-opacity="0"/><stop offset="1" stop-color="${color.deep}"/></radialGradient>
<clipPath id="dn-clip"><rect x="${-EDGE.side}" y="${-EDGE.top}" width="${W + 2 * EDGE.side}" height="${H + EDGE.top + EDGE.bottom - 4}" rx="34"/></clipPath></defs>
${walls(room)}${floor(room, level)}${door(W)}
<g clip-path="url(#dn-clip)"><g class="light"><rect class="dark" x="-1000" y="-1000" width="2000" height="2000" fill="url(#dn-dark)"/><circle r="190" fill="url(#dn-glow)"/></g></g>
${torch(Math.max(52, W / 2 - 150))}${torch(Math.min(W - 52, W / 2 + 150))}
<g class="dots"></g><g class="marks"></g><g class="pick"></g>${pillars(room)}${foes}${sprite(`<g transform="translate(-8 -14) scale(1.16)">${HERO}</g>`, 'hero', 'dn-hero', 30)}<g class="over"></g><g class="fx"></g></svg>`;
}

/** Red tiles and pale arrows for the plans, and the signs that go on top of the pieces. */
export function marks(room: Room, s: Pos, plan: readonly Plan[]): { under: string; over: string } {
  let under = '';
  let paths = '';
  const signs = new Map<number, Kind[]>();
  plan.forEach((q, m) => {
    if (!q || at(s.hp, m) === 0) return;
    const [x, y] = corner(room, at(s.p, m));
    const kind = at(room.kinds, m);
    if ('to' in q) {
      const [u, v] = corner(room, q.to);
      const long = Math.hypot(u - x, v - y) || 1;
      const dx = (u - x) / long;
      const dy = (v - y) / long;
      const tip = [u + 50 + dx * 14, v + 50 + dy * 14] as const;
      const base = [tip[0] - dx * 34, tip[1] - dy * 34] as const;
      const d = `M${x + 50 + dx * 30} ${y + 50 + dy * 30}L${base[0]} ${base[1]}`;
      const head = `M${base[0] - dy * 25} ${base[1] + dx * 25}L${tip[0]} ${tip[1]}L${base[0] + dy * 25} ${base[1] - dx * 25}z`;
      paths += `<g class="walk"><path d="${d}" stroke="${color.night}" stroke-width="22" stroke-linecap="round"/><path d="${head}" fill="${color.cream}" stroke="${color.night}" stroke-width="10" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" stroke="${color.cream}" stroke-width="12" stroke-linecap="round"/></g>`;
      return;
    }
    for (const i of q.hit) signs.set(i, [...(signs.get(i) ?? []), kind]);
    if (kind === 'a' || kind === 'w') {
      const [u, v] = corner(room, at(q.hit, kind === 'a' ? q.hit.length - 1 : 0));
      paths += `<path d="M${x + 50} ${y + 50}L${u + 50} ${v + 50}" stroke="${color.cream}" stroke-width="8" stroke-dasharray="${kind === 'a' ? '14 20' : '1 22'}" stroke-linecap="round" opacity=".75"/>`;
    }
  });
  let over = '';
  for (const [i, kinds] of signs) {
    const [x, y] = corner(room, i);
    const deep = at(room.pit, i) ? 0.55 : 1;
    under += `<g class="danger" transform="translate(${x} ${y})" opacity="${deep}"><rect x="-4" y="-4" width="108" height="106" rx="26" fill="${DANGER}" opacity=".3"/><rect x="4" y="6" width="92" height="91" rx="18" fill="#9c1637"/><rect class="hot" x="4" y="3" width="92" height="88" rx="18" fill="${DANGER}"/><rect x="11" y="10" width="78" height="74" rx="13" fill="none" stroke="#ff9aa8" stroke-width="4"/></g>`;
    const shown = [...new Set(kinds.map((k): Kind => (k === 'a' || k === 't' || k === 'w' ? k : 'r')))];
    shown.forEach((k, n) => {
      over += `<g transform="translate(${x + 72 - n * 30} ${y + 72})"><circle cx="12" cy="12" r="16" fill="#9c1637" stroke="${color.cream}" stroke-width="3"/><g transform="translate(2.500 2.500) scale(.8)" fill="${color.cream}">${GLYPH[k]}</g></g>`;
    });
  }
  return { under: under + paths, over };
}
