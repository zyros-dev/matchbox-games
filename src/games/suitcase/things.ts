/** The things to pack and which rules they come under. The data is kept exactly as it was. */

export interface Thing {
  readonly name: string;
  /** Rows of squares, X filled. */
  readonly cells: string;
  /** Plural name. */
  readonly many?: true;
  /** Drawn as this thing, seen in a mirror. */
  readonly mirror?: string;
}

export const THINGS: Readonly<Record<string, Thing>> = {
  watch: { name: 'pocket watch', cells: 'X' },
  passport: { name: 'passport', cells: 'X/X' },
  sock: { name: 'sock', cells: 'X./XX' },
  map: { name: 'rolled map', cells: 'X/X/X' },
  clock: { name: 'alarm clock', cells: 'XX/XX' },
  bootr: { name: 'right boot', cells: 'X./X./XX' },
  bootl: { name: 'left boot', cells: '.X/.X/XX', mirror: 'bootr' },
  scarf: { name: 'striped scarf', cells: '.XX/XX.' },
  shawl: { name: 'green scarf', cells: 'XX./.XX', mirror: 'scarf' },
  corkscrew: { name: 'corkscrew', cells: 'XXX/.X.' },
  telescope: { name: 'telescope', cells: 'X/X/X/X' },
  camera: { name: 'camera', cells: 'XX./XXX' },
  teapot: { name: 'teapot', cells: '.XX/XXX' },
  shorts: { name: 'swimming shorts', many: true, cells: 'XXX/X.X' },
  shirt: { name: 'striped shirt', cells: 'XXX/.X./.X.' },
  plane: { name: 'toy plane', cells: '.X./XXX/.X.' },
  ruler: { name: 'folding ruler', cells: 'X../XX./.XX' },
  key: { name: 'hotel key', cells: 'X./X./XX/X.' },
  umbrella: { name: 'umbrella', cells: 'X./X./X./XX' },
  stick: { name: 'hockey stick', cells: '.X/.X/.X/XX' },
  cactus: { name: 'cactus', cells: '.XX/XX./.X.' },
  boomerang: { name: 'boomerang', cells: 'X../X../XXX' },
  snake: { name: 'wooden snake', cells: 'X./XX/.X/.X' },
  hat: { name: 'straw hat', cells: '.XX./XXXX' },
  radio: { name: 'radio', cells: 'XXX/XXX' },
};

export function thing(id: string): Thing {
  const t = THINGS[id];
  if (!t) throw new RangeError(`No thing called ${id}`);
  return t;
}

export const UPRIGHT: readonly string[] = ['cactus', 'teapot', 'hat'];
export const WET: readonly string[] = ['umbrella', 'shorts'];
export const DRY: readonly string[] = ['passport', 'map', 'camera', 'radio'];
/** The level where each special rule begins. */
export const FROM = { upright: 11, hinge: 18, wet: 26 } as const;
