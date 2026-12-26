/** The things to pack. Drawn upright with 100 units to a square. */
import { color, LIQUIDS } from '../../theme.ts';
import { at, mix } from '../../lib/util.ts';
import { thing } from './levels.ts';
import { cellsAt, shape } from './rules.ts';

const [RED, BLUE, YELLOW, GREEN, PINK, ORANGE, PURPLE, TEAL, BROWN, CREAM] = LIQUIDS.map((l) => l.hex) as [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];
const INK = color.night;
const SKY = '#62c8f7';
const TAN = '#d98a45';
const STEEL = '#d9dff0';
const GLASS = '#1d4b78';

const light = (c: string, by = 0.35): string => mix(c, '#ffffff', by);
const dark = (c: string, by = 0.3): string => mix(c, INK, by);

const rect = (x: number, y: number, w: number, h: number, r: number, f: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const circ = (x: number, y: number, r: number, f: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d: string, f: string): string => `<path d="${d}" fill="${f}"/>`;
const line = (d: string, c: string, w: number, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** The one soft highlight. */
const gleam = (d: string, w = 10): string => line(d, '#fff', w, 'opacity="0.55"');

const scarf = (a: string, b: string): string =>
  line('M262 50H150M150 150H38', a, 76, 'style="stroke-linecap:butt"') +
  line('M236 50H180M120 150H64', b, 76, 'stroke-dasharray="18 20" style="stroke-linecap:butt"') +
  rect(114, 14, 72, 172, 22, a) +
  line('M122 62H178M122 100H178M122 138H178', b, 16) +
  line('M270 24h16M270 42h16M270 60h16M270 76h12M30 124h-16M30 142h-16M30 160h-16M30 176h-12', b, 9) +
  gleam('M130 30H168');

const DRAW: Readonly<Record<string, () => string>> = {
  watch: () =>
    line('M50 24V14', TAN, 14) +
    circ(50, 55, 39, YELLOW) +
    circ(50, 55, 29, CREAM) +
    line('M50 37V55L63 63', INK, 8) +
    gleam('M24 42a30 30 0 0117-18', 7),
  passport: () =>
    rect(14, 14, 72, 172, 14, RED) +
    rect(14, 14, 18, 172, 9, dark(RED)) +
    circ(58, 84, 21, YELLOW) +
    line('M39 84H77M58 65c-13 11-13 27 0 38M58 65c13 11 13 27 0 38', dark(RED), 5) +
    line('M46 134H72M48 154H70', YELLOW, 10) +
    gleam('M42 30H70', 8),
  sock: () =>
    path('M16 16H86V98Q92 112 118 114H150Q186 118 186 150T150 186H52Q16 186 16 146Z', TEAL) +
    line('M24 58H78M24 86H78', CREAM, 14) +
    rect(16, 14, 70, 24, 9, CREAM) +
    path('M148 114Q186 116 186 150T148 186H140Q156 150 140 114Z', PINK) +
    path('M16 138Q52 140 62 186H52Q16 186 16 146Z', PINK) +
    gleam('M30 104V128', 9),
  map: () =>
    rect(18, 24, 64, 252, 14, CREAM) +
    line('M26 66q20-16 28 4t22 2M26 232q18 20 30 2t20 8', GREEN, 10) +
    line('M26 100q20-16 28 4t22 2M28 204q18 20 30 2t18 4', SKY, 10) +
    rect(14, 128, 72, 34, 8, RED) +
    path('M38 160l-6 30 14-10 14 8-2-28z', dark(RED, 0.15)) +
    `<ellipse cx="50" cy="28" rx="32" ry="13" fill="${light(CREAM, 0.5)}"/><ellipse cx="50" cy="28" rx="15" ry="6" fill="${TAN}"/>` +
    gleam('M30 52V112', 8),
  clock: () =>
    line('M54 170L36 186M146 170L164 186', YELLOW, 18) +
    path('M20 68A40 40 0 0188 24Z', YELLOW) +
    path('M180 68A40 40 0 00112 24Z', YELLOW) +
    line('M100 38V20M86 18H114', STEEL, 11) +
    circ(100, 112, 75, RED) +
    circ(100, 112, 55, CREAM) +
    line('M100 68v6M100 150v6M56 112h6M138 112h6', INK, 9) +
    line('M100 112L78 86M100 112L130 96', INK, 11) +
    circ(100, 112, 9, RED) +
    gleam('M36 92a68 68 0 0132-38', 11),
  bootr: () =>
    path('M16 24Q16 14 28 14H74Q86 14 86 26V194Q100 208 138 212Q186 218 186 262V268H16Z', BROWN) +
    path('M16 248H188V274Q188 286 176 286H148L140 274H104L96 286H26Q16 286 16 276Z', dark(BROWN, 0.55)) +
    rect(12, 12, 78, 36, 15, CREAM) +
    line('M54 88L86 96M54 122L86 130M54 156L86 164M58 188L90 196', YELLOW, 11) +
    path('M130 212Q180 218 186 248H132Q116 232 130 212Z', light(BROWN, 0.25)) +
    gleam('M32 66V220', 11),
  scarf: () => scarf(RED, CREAM),
  shawl: () => scarf(GREEN, YELLOW),
  corkscrew: () =>
    rect(12, 20, 276, 62, 31, TAN) +
    line('M62 26V76M238 26V76', dark(TAN), 12) +
    rect(130, 74, 40, 34, 10, STEEL) +
    line('M150 108C190 118 186 132 150 138S112 152 150 160S186 174 150 182V188', STEEL, 15) +
    gleam('M86 36H214', 11),
  telescope: () =>
    rect(28, 250, 44, 134, 12, TEAL) +
    rect(20, 146, 60, 128, 10, YELLOW) +
    rect(12, 14, 76, 160, 18, BLUE) +
    rect(10, 14, 80, 30, 12, YELLOW) +
    rect(10, 144, 80, 30, 9, dark(YELLOW, 0.2)) +
    rect(18, 258, 64, 22, 8, dark(YELLOW, 0.2)) +
    rect(24, 358, 52, 28, 10, INK) +
    gleam('M30 58V128', 11) +
    gleam('M34 186V236', 8),
  camera: () =>
    rect(24, 14, 160, 58, 18, STEEL) +
    rect(12, 46, 276, 142, 28, TEAL) +
    rect(12, 46, 276, 30, 14, STEEL) +
    rect(208, 98, 64, 46, 12, CREAM) +
    rect(220, 108, 40, 26, 7, GLASS) +
    rect(214, 26, 48, 24, 8, RED) +
    rect(40, 22, 42, 26, 7, INK) +
    circ(110, 126, 62, CREAM) +
    circ(110, 126, 48, INK) +
    circ(110, 126, 30, GLASS) +
    gleam('M88 122a24 24 0 0118-18', 11) +
    gleam('M32 166H48', 10),
  teapot: () =>
    path('M112 108L68 112Q34 112 12 112L18 138Q42 142 52 164Q68 188 116 184Z', BLUE) +
    line('M248 82Q292 78 284 124T236 166', dark(BLUE, 0.2), 20) +
    path('M112 68H248Q264 112 254 152Q246 188 208 188H142Q100 188 100 142Q98 98 112 68Z', BLUE) +
    path('M114 70Q122 34 180 34T246 70Z', light(BLUE, 0.3)) +
    circ(180, 28, 17, YELLOW) +
    [132, 164, 196, 228].map((x) => circ(x, 134, 11, CREAM)).join('') +
    gleam('M120 96Q112 120 118 148', 11),
  shorts: () =>
    path('M14 26Q14 14 26 14H274Q286 14 286 26V186H204L196 112Q150 80 104 112L96 186H14Z', ORANGE) +
    rect(14, 14, 272, 34, 14, BLUE) +
    line('M138 40Q128 66 118 80M162 40Q172 66 182 80', CREAM, 9) +
    line('M22 164H88M212 164H278', CREAM, 14) +
    [
      [58, 92],
      [240, 92],
      [82, 132],
      [220, 132],
      [150, 70],
    ]
      .map(
        ([x = 0, y = 0]) =>
          [0, 90, 180, 270]
            .map((a) => `<circle cx="${x}" cy="${y - 10}" r="9" fill="${CREAM}" transform="rotate(${a} ${x} ${y})"/>`)
            .join('') + circ(x, y, 7, YELLOW),
      )
      .join('') +
    gleam('M30 62V130', 9),
  shirt: () =>
    path('M14 30Q14 14 32 14H268Q286 14 286 30V88H190V270Q190 286 174 286H126Q110 286 110 270V88H14Z', CREAM) +
    line(
      'M122 70H178M122 112H178M122 154H178M122 196H178M122 238H178M54 26V76M88 26V76M212 26V76M246 26V76',
      BLUE,
      17,
    ) +
    path('M110 14H190Q184 58 150 58T110 14Z', RED) +
    path('M14 68H44V88H14ZM256 68H286V88H256Z', RED),
  plane: () =>
    line('M114 20H186', STEEL, 15) +
    path('M118 38Q150 6 182 38L174 238Q150 298 126 238Z', YELLOW) +
    rect(12, 110, 276, 76, 36, RED) +
    rect(92, 232, 116, 48, 22, RED) +
    rect(136, 100, 28, 184, 14, YELLOW) +
    circ(150, 134, 22, SKY) +
    [56, 244].map((x) => circ(x, 148, 24, CREAM) + circ(x, 148, 12, BLUE)).join('') +
    gleam('M36 124H98', 10),
  ruler: () => {
    const d = 'M50 40V150H150V250H260';
    return (
      line(d, TAN, 70, 'style="stroke-linecap:square"') +
      line(d, YELLOW, 56, 'style="stroke-linecap:square"') +
      line(
        'M28 46H52M28 78H44M28 110H52M80 128V152M128 180H152M128 212H144M180 228V252M212 228V244M244 228V252',
        INK,
        8,
      ) +
      [
        [50, 150],
        [150, 150],
        [150, 250],
      ]
        .map(([x = 0, y = 0]) => circ(x, y, 17, STEEL) + circ(x, y, 7, INK))
        .join('')
    );
  },
  key: () =>
    line('M50 96V370', YELLOW, 32) +
    path('M50 212H186V290H152V260H134V290H100V260H50Z', YELLOW) +
    rect(14, 12, 72, 120, 34, PURPLE) +
    circ(50, 46, 16, INK) +
    circ(50, 92, 20, CREAM) +
    line('M50 84V100', PURPLE, 8) +
    rect(24, 138, 52, 24, 9, TAN) +
    rect(24, 340, 52, 22, 9, TAN) +
    gleam('M28 40V100', 9) +
    gleam('M44 176V320', 7),
  umbrella: () =>
    line('M50 24V300', STEEL, 14) +
    line('M50 290V332Q50 366 92 366H118Q154 366 154 334V320', TAN, 34) +
    path('M38 36Q50 20 62 36L90 262Q76 248 68 278Q58 254 50 290Q42 254 32 278Q24 248 10 262Z', PINK) +
    path('M38 36Q50 20 62 36L68 278Q58 254 50 290Q42 254 32 278Z', light(PINK, 0.3)) +
    rect(18, 176, 64, 24, 9, PURPLE) +
    circ(70, 188, 8, CREAM) +
    circ(50, 16, 10, TAN) +
    gleam('M36 76L22 222', 8),
  stick: () =>
    line('M150 36V308Q150 346 110 346H46', TAN, 54) +
    line('M140 120V300Q140 332 108 334', light(TAN), 11) +
    rect(122, 12, 58, 102, 20, BLUE) +
    line('M126 40L176 54M126 70L176 84', CREAM, 10) +
    line('M46 326V366M76 320V372', RED, 18),
  cactus: () =>
    line('M150 168H58V126M150 76H242V44', GREEN, 56) +
    line('M150 46V220', GREEN, 76) +
    line('M134 60V196M166 60V196', dark(GREEN, 0.25), 8, 'stroke-dasharray="6 24"') +
    line('M44 128V158M240 46V66', light(GREEN), 9) +
    [0, 72, 144, 216, 288]
      .map((a) => `<circle cx="150" cy="10" r="11" fill="${PINK}" transform="rotate(${a} 150 24)"/>`)
      .join('') +
    circ(150, 24, 9, YELLOW) +
    path('M100 216H200L186 274Q184 288 168 288H132Q116 288 114 274Z', ORANGE) +
    rect(94, 208, 112, 30, 10, light(ORANGE, 0.2)),
  boomerang: () => {
    const d = 'M50 46V210Q50 250 90 250H254';
    return (
      line(d, ORANGE, 72) +
      line('M38 52V200', light(ORANGE), 12) +
      line('M24 90H76M24 126H76M180 224V276M218 224V276', BLUE, 18, 'style="stroke-linecap:butt"') +
      line('M24 108H76M199 224V276', CREAM, 9, 'style="stroke-linecap:butt"')
    );
  },
  snake: () => {
    const d = 'M50 52V150H150V350';
    return (
      line(d, GREEN, 66, 'style="stroke-linecap:butt"') +
      line(d, YELLOW, 66, 'stroke-dasharray="14 32" stroke-dashoffset="-30" style="stroke-linecap:butt"') +
      path('M117 344H183Q176 372 150 392Q124 372 117 344Z', GREEN) +
      rect(14, 12, 72, 84, 34, light(GREEN, 0.15)) +
      circ(34, 44, 13, CREAM) +
      circ(66, 44, 13, CREAM) +
      circ(34, 42, 7, INK) +
      circ(66, 42, 7, INK) +
      line('M40 72Q50 80 60 72', INK, 7)
    );
  },
  hat: () =>
    path('M10 148Q10 126 60 124H340Q390 126 390 148Q390 188 200 188T10 148Z', YELLOW) +
    path('M104 150V54Q106 14 160 16Q200 34 240 16Q294 14 296 54V150Q200 172 104 150Z', light(YELLOW, 0.3)) +
    path('M104 98Q200 118 296 98V148Q200 172 104 148Z', RED) +
    circ(266, 126, 17, CREAM) +
    line('M46 152Q70 170 120 174M280 174Q330 170 354 152', TAN, 10) +
    gleam('M128 44Q136 30 158 32', 11),
  radio: () =>
    rect(12, 14, 276, 174, 34, RED) +
    rect(30, 40, 134, 132, 18, CREAM) +
    line('M48 66H146M48 92H146M48 118H146M48 144H146', TAN, 12) +
    circ(226, 88, 45, CREAM) +
    line('M196 96A32 32 0 01256 96', INK, 8) +
    line('M226 104L244 68', RED, 9) +
    circ(198, 156, 18, YELLOW) +
    circ(254, 156, 18, YELLOW) +
    gleam('M44 26H150', 9),
};

/** Each thing has its own color, deep under the thing to show which squares it covers. */
const TONE: Readonly<Record<string, string>> = {
  watch: YELLOW,
  passport: RED,
  sock: TEAL,
  map: GREEN,
  clock: RED,
  bootr: ORANGE,
  bootl: ORANGE,
  scarf: RED,
  shawl: GREEN,
  corkscrew: TAN,
  telescope: BLUE,
  camera: TEAL,
  teapot: BLUE,
  shorts: ORANGE,
  shirt: SKY,
  plane: SKY,
  ruler: YELLOW,
  key: PURPLE,
  umbrella: PINK,
  stick: BLUE,
  cactus: GREEN,
  boomerang: ORANGE,
  snake: GREEN,
  hat: YELLOW,
  radio: RED,
};

const tone = (id: string): string => TONE[id] ?? BROWN;

/** The dark foot under a thing. */
export const footOf = (id: string): string => mix(tone(id), color.shadow, 0.74);

/** The squares a thing covers, as one rounded shape. */
function pad(id: string, fillColor: string): string {
  const cs = cellsAt(id, 0, 0, 0);
  const has = (x: number, y: number): boolean => cs.some(([a, b]) => a === x && b === y);
  return cs
    .map(([x, y]) => {
      const u = x * 100;
      const v = y * 100;
      return (
        rect(u + 4, v + 4, 92, 92, 24, fillColor) +
        (has(x + 1, y) ? rect(u + 50, v + 4, 100, 92, 0, fillColor) : '') +
        (has(x, y + 1) ? rect(u + 4, v + 50, 92, 100, 0, fillColor) : '') +
        (has(x + 1, y) && has(x, y + 1) && has(x + 1, y + 1) ? rect(u + 50, v + 50, 100, 100, 0, fillColor) : '')
      );
    })
    .join('');
}

/** A whole thing after r quarter turns, as an <svg> of its squares. */
export function art(id: string, r: number): string {
  const { w, h } = shape(id, 0);
  const turned = shape(id, r);
  const move = [
    '',
    `translate(${h * 100} 0) rotate(90)`,
    `translate(${w * 100} ${h * 100}) rotate(180)`,
    `translate(0 ${w * 100}) rotate(270)`,
  ];
  const mirror = thing(id).mirror;
  const draw = DRAW[id] ?? DRAW[mirror ?? id];
  const inner = draw?.() ?? '';
  const body = mirror !== undefined ? `<g transform="translate(${w * 100} 0) scale(-1 1)">${inner}</g>` : inner;
  return `<svg viewBox="0 0 ${turned.w * 100} ${turned.h * 100}" aria-hidden="true"><g transform="${at(move, r % 4)}">${pad(id, mix(tone(id), color.night, 0.52))}${body}</g></svg>`;
}

export type Badge = 'up' | 'wet' | 'dry';

const DROP = 'M0 -7Q6 1 6 3A6 6 0 01-6 3Q-6 1 0 -7Z';

/** A mark for a thing with a rule of its own. */
export function badge(kind: Badge): string {
  const inner = {
    up: circ(0, 0, 11, color.cream) + line('M0 5V-5M-5 0L0 -5L5 0', INK, 3),
    wet: circ(0, 0, 11, BLUE) + path(DROP, color.cream),
    dry:
      circ(0, 0, 11, color.cream) + path(DROP, BLUE) + line('M-6 -6L6 6', color.cream, 6) + line('M-6 -6L6 6', RED, 3),
  }[kind];
  return `<svg viewBox="-12 -12 24 24" aria-hidden="true">${inner}</svg>`;
}

export const WORN = { RED, BLUE, YELLOW, GREEN, PINK, ORANGE, PURPLE, TEAL, CREAM, SKY, TAN };
