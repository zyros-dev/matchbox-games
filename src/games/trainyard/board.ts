/** The whole yard: one drawing, with an unseen button over each switch and carriage. */
import { piece } from '../../components/piece.ts';
import { at } from '../../lib/util.ts';
import { carArt, defs, floor, rod, stationArt, switchArt, track } from './art.ts';
import type { Layout } from './layout.ts';
import { bolted, flips, type Switch, type Yard } from './rules.ts';

const switchLabel = (s: Switch): string =>
  `${bolted(s) ? 'Bolted' : flips(s) ? 'Round' : 'Square'} switch, row ${s.row + 1}, lane ${s.lane + 1}`;

export function board(yard: Yard, order: readonly number[], g: Layout): string {
  const { width: w, height: h } = g;
  const u = g.unit;
  const edges: string[] = [];
  yard.grid.forEach((cells, r) => {
    cells.forEach((cell, a) => {
      if (!cell) return;
      for (const d of 'sw' in cell ? cell.sw.dirs : [cell.dir]) edges.push(g.edge(r, a, a + d));
    });
  });
  const rods = yard.switches
    .map((s) => {
      const mate = s.mate === null ? null : at(yard.switches, s.mate);
      if (!mate || mate.id < s.id) return '';
      return rod(...g.node(s.row, s.lane), ...g.node(mate.row, mate.lane), u);
    })
    .join('');
  const switches = yard.switches
    .map((s) => {
      const [x, y] = g.node(s.row, s.lane);
      const angles = s.dirs.map(g.angle);
      return `<g class="sw" data-id="${s.id}" transform="translate(${x} ${y})"><g class="pop">${switchArt(s, angles, u)}</g></g>`;
    })
    .join('');
  const cars = order
    .map((id) => `<g class="car" data-id="${id}"><g class="pop">${carArt(yard.train.charAt(id), g)}</g></g>`)
    .join('');
  const depth = yard.grid.length;
  const houseW = g.wide ? u * 0.96 : Math.min(u * 1.12, g.gapAcross ? g.gapAcross * 0.93 : u * 1.12);
  const houseH = g.wide ? Math.min(u * 0.98, g.gapAcross ? g.gapAcross * 0.93 : u) : u * 0.98;
  const houses = Array.from(yard.ends)
    .map((letter, lane) => {
      if (letter === '.') return '';
      const [x, y] = g.node(depth, lane);
      const need = Array.from(yard.train).filter((t) => t === letter).length;
      const cx = x + (g.wide ? u * 0.2 : 0);
      const cy = y + (g.wide ? -houseH * 0.14 : u * 0.06);
      return `<g class="house" data-lane="${lane}" transform="translate(${cx} ${cy})"><g class="pop">${stationArt(letter, need, houseW, houseH)}</g></g>`;
    })
    .join('');
  // A little arrow at the front of the train says which carriage leaves first.
  const [ax, ay] = g.siding(-g.gapCar * 0.5 - u * 0.2);
  const couplers = yard.loose
    ? ''
    : order
        .slice(1)
        .map((_, i) => {
          const [x, y] = g.siding((i + 0.5) * g.gapCar);
          return `<circle cx="${x}" cy="${y}" r="${Math.max(3, u * 0.09)}" class="coupler"/>`;
        })
        .join('');
  const art = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${defs()}${floor(w, h)}${track(g.yardTrack + g.lead + edges.join(''), u)}
    <path id="lit" fill="none" stroke-width="${Math.max(3, u * 0.075)}"/><path id="trace" fill="none" stroke-width="${Math.max(5, u * 0.15)}" stroke-dasharray="${u * 0.04} ${u * 0.24}"/>
    ${rods}${switches}<g id="couplers">${couplers}</g><path class="front" d="M-4 -7L4 0L-4 7" transform="translate(${ax} ${ay}) rotate(${g.wide ? -90 : 180})"/>${cars}${houses}</svg>`;
  const tap = (cx: number, cy: number, bw: number, bh: number, label: string, name: Record<string, number>): string => {
    const left = Math.min(Math.max(cx - bw / 2, 0), w - bw);
    const top = Math.min(Math.max(cy - bh / 2, 0), h - bh);
    return piece({ label, data: name, style: `left:${left}px;top:${top}px;width:${bw}px;height:${bh}px` });
  };
  const hit = Math.max(28, Math.min(56, Math.max(44, u * 0.95), g.gapAlong, g.gapAcross ? g.gapAcross : Infinity));
  const along = Math.max(36, Math.min(56, u * 0.95));
  const across = Math.max(28, g.gapCar);
  const buttons = [
    ...yard.switches.map((s) => tap(...g.node(s.row, s.lane), hit, hit, switchLabel(s), { sw: s.id })),
    ...order.map((_, i) =>
      tap(...g.parked(i), g.wide ? along : across, g.wide ? across : along, 'Carriage', { at: i }),
    ),
  ];
  return `<div class="yard">${art}${buttons.join('')}</div>`;
}
