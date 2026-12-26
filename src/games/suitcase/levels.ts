/** The things, the levels and the trips. The data is kept exactly as it was: see the test. */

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

interface Packed {
  /** Rows of the case: . lining, # sewn-in pocket. */
  readonly b: string;
  /** Hinge column. */
  readonly h?: number;
  /** How hard it measured. It set the order. */
  readonly e: number;
  /** thing:start turn,solution turn,x,y */
  readonly p: string;
}

export const LEVELS: readonly Packed[] = [
  { b: '.../...', e: 3, p: 'shorts:0,0,0,0 watch:0,0,1,1' },
  { b: '.../.../...', e: 6, p: 'map:0,0,0,0 bootr:0,0,1,0 passport:0,0,2,0' },
  { b: '.../.../.../...', e: 9, p: 'corkscrew:0,0,0,0 sock:0,3,1,1 boomerang:0,0,0,1' },
  { b: '..../..../....', e: 10, p: 'stick:0,1,0,1 passport:0,0,3,0 camera:2,2,0,0' },
  { b: '..../..../..../....', e: 11, p: 'scarf:3,1,0,0 shirt:1,0,1,0 bootl:2,0,2,1 sock:1,0,0,2' },
  { b: '....#/...../...../#....', e: 12, p: 'umbrella:2,1,0,0 telescope:1,1,1,1 bootr:0,3,2,2 key:0,1,0,2' },
  {
    b: '#..../...../...../....#',
    e: 16,
    p: 'watch:0,0,4,2 sock:0,3,2,2 shawl:2,1,0,0 radio:3,0,2,0 scarf:0,0,0,2',
  },
  { b: '...../...../..##./.....', e: 18, p: 'clock:0,0,0,2 boomerang:3,3,2,1 bootr:1,1,0,0 snake:2,1,1,0' },
  {
    b: '...../...../...../.....',
    e: 19,
    p: 'umbrella:3,2,3,0 passport:1,0,0,0 corkscrew:3,2,1,2 ruler:0,2,1,0 shawl:0,1,0,1',
  },
  { b: '#..../...../...../....#', e: 22, p: 'boomerang:0,1,0,1 radio:3,0,1,2 telescope:0,1,1,0 sock:1,2,3,1' },
  {
    b: '...../...../##.../##.../.....',
    e: 25,
    p: 'bootr:0,1,2,0 cactus:0,0,2,1 clock:0,0,0,0 key:0,3,0,3 map:2,0,4,2',
  },
  {
    b: '#..../...../...../...../....#',
    e: 28,
    p: 'hat:0,0,0,2 cactus:0,0,2,0 telescope:0,1,0,4 ruler:3,1,0,0 map:2,0,4,1',
  },
  {
    b: '...../...##/...##/...../.....',
    e: 33,
    p: 'snake:1,3,1,0 watch:2,0,0,4 stick:3,2,0,0 camera:1,0,1,2 umbrella:3,3,1,3',
  },
  {
    b: '##.../##.../...../...../.....',
    e: 39,
    p: 'camera:0,2,2,0 passport:3,0,2,1 radio:3,1,0,2 shawl:0,1,2,2 bootl:1,0,3,2',
  },
  {
    b: '.#.../...../...../...../.....',
    e: 39,
    p: 'camera:2,3,0,2 map:0,1,2,4 stick:0,0,3,0 sock:1,1,2,0 corkscrew:1,3,0,0 shawl:3,1,2,1',
  },
  {
    b: '#...#/...../...../...../#...#',
    e: 51,
    p: 'plane:0,0,2,0 passport:1,0,0,2 bootl:2,1,1,3 shorts:1,2,2,2 cactus:0,0,0,0',
  },
  {
    b: '...../...../...#./...../.....',
    e: 55,
    p: 'key:1,2,3,0 shawl:0,0,2,3 scarf:1,0,1,0 camera:0,0,0,3 passport:0,1,0,0 bootl:0,1,0,1',
  },
  {
    b: '.....#/....../....../#.....',
    h: 3,
    e: 66,
    p: 'watch:2,0,4,0 shawl:1,0,0,2 sock:0,0,0,0 bootr:1,2,1,0 teapot:0,0,3,2 shirt:1,3,3,0',
  },
  {
    b: '....../....../....../......',
    h: 3,
    e: 70,
    p: 'shorts:1,2,0,2 sock:3,2,4,0 map:1,1,0,0 corkscrew:3,0,0,1 scarf:0,1,4,1 umbrella:2,0,3,0',
  },
  {
    b: '#....#/....../....../....../#....#',
    h: 3,
    e: 88,
    p: 'bootr:0,2,4,1 cactus:0,0,0,0 stick:0,2,3,0 bootl:0,0,3,2 telescope:1,0,2,1 scarf:0,1,0,2',
  },
  {
    b: '....../##..../##..../....../......',
    e: 105,
    p: 'camera:3,2,3,0 boomerang:0,3,3,2 corkscrew:1,3,2,2 ruler:0,2,2,1 clock:0,0,0,3 map:0,1,0,0',
  },
  {
    b: '#....#/....../....../....../#....#',
    h: 3,
    e: 103,
    p: 'sock:0,3,3,3 scarf:2,1,0,2 snake:2,0,4,0 key:2,0,3,0 bootr:3,2,1,2 teapot:0,0,0,0',
  },
  {
    b: '....../....../....../....../......',
    e: 118,
    p: 'boomerang:3,0,0,2 sock:3,0,2,2 map:0,1,0,0 teapot:0,0,3,3 camera:2,3,4,0 bootl:2,2,3,0 shirt:2,0,0,1',
  },
  {
    b: '....../....../....../....../#....#',
    h: 3,
    e: 142,
    p: 'sock:1,3,1,3 umbrella:3,0,0,0 radio:1,1,1,0 shawl:0,1,3,1 shorts:1,0,3,0 ruler:3,3,3,2',
  },
  {
    b: '....../....../....../....../......',
    e: 162,
    p: 'passport:0,1,0,4 shawl:1,0,1,3 radio:3,0,3,0 scarf:3,1,3,2 bootr:3,2,4,2 camera:0,2,0,0 shirt:3,3,0,1',
  },
  {
    b: '...../...../...../...../.....',
    e: 181,
    p: 'watch:2,0,2,2 radio:0,1,0,1 snake:0,1,0,3 shorts:0,1,3,2 teapot:0,0,2,0 map:0,1,0,0',
  },
  {
    b: '...../..#../...../...../.....',
    e: 209,
    p: 'sock:1,1,0,0 shorts:2,1,2,0 map:3,0,0,2 bootl:2,1,2,3 stick:1,0,3,0 telescope:2,0,1,1',
  },
  {
    b: '...../...../...../...../.....',
    e: 231,
    p: 'teapot:0,0,1,0 passport:3,0,4,0 hat:0,0,1,3 shorts:2,3,0,0 sock:0,1,0,3 bootl:3,3,2,2',
  },
  {
    b: '....../....../.#..#./....../......',
    e: 282,
    p: 'bootl:2,2,0,1 teapot:0,0,2,3 snake:3,3,2,0 watch:1,0,3,2 map:3,1,0,0 ruler:1,3,0,2 umbrella:0,2,4,1',
  },
  {
    b: '....../....../....../....../......',
    h: 3,
    e: 323,
    p: 'stick:2,0,1,1 corkscrew:0,0,0,0 scarf:0,1,0,1 bootr:3,3,3,3 boomerang:2,2,3,0 radio:0,1,3,1 passport:2,0,0,3',
  },
  {
    b: '#....#/....../....../....../......',
    e: 348,
    p: 'stick:2,2,1,0 map:2,1,3,4 umbrella:1,0,0,1 radio:2,1,3,0 key:3,0,2,1 bootl:0,0,4,1',
  },
  {
    b: '....../....../....../....../......',
    h: 3,
    e: 388,
    p: 'umbrella:3,2,1,0 bootr:3,1,3,0 boomerang:0,0,3,2 scarf:2,1,0,0 corkscrew:1,2,0,3 radio:0,1,4,1 passport:2,0,0,2',
  },
  {
    b: '#....#/....../....../....../....../#....#',
    e: 444,
    p: 'camera:1,3,4,2 shorts:3,3,1,0 cactus:0,0,2,2 sock:1,1,1,4 map:1,1,2,5 hat:0,0,2,0 key:1,0,0,1',
  },
  {
    b: '#....#/....../....../....../....../......',
    h: 3,
    e: 478,
    p: 'teapot:0,0,3,4 sock:3,2,3,0 key:2,0,3,1 corkscrew:3,1,4,1 map:1,0,0,3 stick:3,0,1,2 clock:0,0,1,0 snake:2,0,0,1',
  },
  {
    b: '#....#/....../....../....../....../#....#',
    e: 565,
    p: 'bootl:1,1,1,4 stick:2,3,0,2 plane:1,0,3,3 map:1,0,5,1 bootr:3,2,3,0 hat:0,0,0,0 shorts:0,0,0,3',
  },
  {
    b: '....../.#..../....../....../....#./......',
    h: 3,
    e: 739,
    p: 'passport:0,0,0,4 map:3,0,5,0 shorts:1,2,3,4 ruler:3,3,0,1 camera:3,3,1,3 bootl:2,2,3,0 shirt:3,2,3,1 boomerang:1,1,0,0',
  },
  {
    b: '.##.../.##.../....../....../....../......',
    e: 805,
    p: 'corkscrew:3,3,0,1 bootl:2,2,3,3 shorts:1,0,3,0 cactus:0,0,1,2 snake:0,0,4,1 sock:1,0,4,4 camera:3,0,0,4 watch:0,0,0,0',
  },
  {
    b: '.....#/....../....../....../....../#.....',
    h: 3,
    e: 836,
    p: 'clock:3,0,1,0 stick:0,2,3,0 corkscrew:3,1,0,3 map:0,1,3,5 umbrella:3,2,1,2 telescope:1,0,0,0 shirt:1,2,3,2 bootr:1,2,4,1',
  },
  {
    b: '......./......./......./.#...../.......',
    e: 1116,
    p: 'ruler:3,2,3,0 hat:0,0,1,3 umbrella:3,2,5,0 passport:1,0,0,3 shawl:3,0,4,3 radio:0,0,0,0 sock:3,0,3,1 map:3,1,0,2',
  },
  {
    b: '....../....../....../....../##..../......',
    h: 3,
    e: 1229,
    p: 'sock:1,1,0,0 bootr:3,3,0,4 camera:3,0,0,2 telescope:1,0,3,1 bootl:3,0,4,1 corkscrew:2,1,1,0 teapot:0,0,3,4 shirt:3,0,3,0',
  },
  {
    b: '......./......./......./....#../.......',
    e: 1508,
    p: 'clock:1,0,1,0 umbrella:2,0,0,0 boomerang:0,3,4,0 bootl:0,3,1,2 key:2,3,0,3 map:2,1,4,4 passport:2,1,5,3 radio:1,0,3,0',
  },
  {
    b: '....../....../....../....../....../#....#',
    h: 3,
    e: 1766,
    p: 'bootl:0,0,1,3 bootr:0,0,3,3 corkscrew:1,0,3,0 scarf:2,1,3,1 radio:3,1,0,2 stick:3,0,4,1 shirt:0,1,0,0 passport:2,1,0,0',
  },
  {
    b: '....../....../....../....../....../......',
    e: 1822,
    p: 'map:2,1,0,0 ruler:0,2,0,1 shorts:3,2,1,3 umbrella:2,0,0,2 camera:1,3,4,0 cactus:0,0,2,0 clock:3,0,4,3 telescope:1,1,2,5',
  },
  {
    b: '#....#/....../....../....../....../......',
    h: 3,
    e: 2020,
    p: 'key:1,2,4,2 passport:2,0,2,1 sock:2,1,3,0 scarf:0,0,0,0 radio:1,1,1,3 ruler:0,1,3,1 clock:0,0,3,4 stick:3,2,0,2',
  },
  {
    b: '....../....../....../....../....../......',
    e: 2357,
    p: 'shorts:0,3,0,0 snake:2,1,0,2 camera:3,1,3,3 map:0,0,5,1 sock:3,3,4,4 cactus:0,0,3,0 radio:2,0,0,4 scarf:1,0,1,0',
  },
  {
    b: '#....#/....../....../....../....../......',
    h: 3,
    e: 2522,
    p: 'bootl:1,2,3,2 ruler:1,1,0,0 camera:1,0,3,0 boomerang:2,0,0,3 shawl:0,1,4,2 key:3,2,1,1 passport:1,0,1,3 bootr:0,3,3,4',
  },
  {
    b: '....../....../....../....../....../#....#',
    h: 3,
    e: 3110,
    p: 'scarf:1,0,3,4 radio:2,0,3,0 ruler:0,0,0,3 shirt:2,3,3,2 bootr:3,2,1,0 map:0,0,0,0 snake:2,2,1,1 passport:2,1,4,2',
  },
  {
    b: '....../....../....../....../....../......',
    e: 3201,
    p: 'camera:1,1,0,3 teapot:0,0,3,3 shorts:1,1,4,0 shirt:1,0,2,1 stick:0,0,1,2 umbrella:1,1,0,0 map:1,1,3,5 sock:0,3,0,1',
  },
];

export const TRIPS: readonly string[] =
  'Dover lighthouse,Calais boat,Paris tower,Lyon bridge,Geneva peaks,Zermatt peaks,Turin train,Genoa lighthouse,Nice palm,Barcelona sun,Valencia sun,Seville palm,Lisbon boat,Porto bridge,Tangier palm,Algiers sun,Tunis palm,Palermo boat,Naples peaks,Rome columns,Venice boat,Trieste lighthouse,Vienna train,Prague bridge,Budapest bridge,Belgrade train,Sofia peaks,Athens columns,Chania lighthouse,Istanbul boat,Cairo pyramids,Luxor columns,Aqaba sun,Muscat boat,Mumbai train,Kandy palm,Kolkata bridge,Yangon sun,Bangkok boat,Penang palm,Singapore boat,Hanoi train,Manila sun,Hong Kong boat,Taipei peaks,Kyoto bridge,Tokyo tower,Sapporo peaks'.split(
    ',',
  );

export interface Level {
  readonly rows: readonly string[];
  readonly hinge: number;
  readonly things: readonly {
    readonly id: string;
    readonly r0: number;
    readonly r: number;
    readonly x: number;
    readonly y: number;
  }[];
}

/** Level n, counted from 1. */
export function level(n: number): Level {
  const l = LEVELS[n - 1];
  if (!l) throw new RangeError(`No level ${n}`);
  return {
    rows: l.b.split('/'),
    hinge: l.h ?? 0,
    things: l.p.split(' ').map((s) => {
      const [id = '', v = ''] = s.split(':');
      const [r0 = 0, r = 0, x = 0, y = 0] = v.split(',').map(Number);
      return { id, r0, r, x, y };
    }),
  };
}

/** The city and the kind of picture on its label. */
export function trip(n: number): { readonly city: string; readonly scene: string } {
  const s = TRIPS[n - 1] ?? '';
  const k = s.lastIndexOf(' ');
  return { city: s.slice(0, k), scene: s.slice(k + 1) };
}
