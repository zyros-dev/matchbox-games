import { at } from '../../lib/util.ts';
import { colorOf, readRules, type Book, type Level, type Shelf } from './rules.ts';

export const LEVELS: readonly string[] = [
  '3,1|up=g20 g10 p50 b50',
  '4,2|up=p50 g10 p40 r40 r50',
  '4,2|tog=b40 r40 b30 g30 r20',
  '3,2|tog=g20 i30 i10 p50 g40 p30',
  '3,2|up=b30 r30 g10 b50|tog=b20 g40 r10 g30',
  '4,3|tog=b50 r30 b20 b40 g50|up=b30 g20 g40 b10',
  '4,3|up=g30 p10 i40 b30|down=p30 b40 b20 i10 i20',
  '4,3|down=p20 g40 b20 p10 i20|tog=p30 g10 b40 p40 i10',
  '3,2|num=r59 g38 b29 p34 b18',
  '4,3|num=i24 p39 i45 i39 r36|tog=r41 i25 p59 r39',
  '4,3|up=r25 r41 p54 p58 b35|num=i29 p25 p29 p55 b55',
  '4,3|apart=i10 i20 g10 g40 b50|down=i30 b10 g20 g50',
  '4,3|apart=i30 r20 i10 i20 i40 b20|up=r50 r30 r10 b40 i50',
  '4,3|tog=b50 r50 b20 r10 b10|apart=g20 g50 g30 g10 g40',
  '5,4|num=g54 g28 r29 p18 p32|tog=g27 g13 i44 p29 g44 g49',
  '4,3|hill=p40 b20 i20 p30 b40|up=r50 i30 p50 r40',
  '4,3|hill=g40 i20 i10 b20 i40|down=r20 b30 g10 b10 r30',
  '4,3|num=i35 i34 g39 i39 p42 i13|apart=i37 i49 i54 p55 i19',
  '4,3|up=b50 r30 p20 i40|down=i20 r40 p30 r50|tog=p50 r20 b30 p10',
  '5,4|tog=g25 p33 g12 g37 g32|up=b37 g57 g42 b56|num=p23 r22 r44 r51 b11',
  '5,4|hill=g39 r58 r16 i38 g59|num=r44 r47 b59 b18 i43|up=r18 i46 i59 i19',
  '5,4|up=p50 p30 r10 p40 b20|tog=b10* g20 r20 g50 b40|down=g30 b50 g10 p10',
  '5,4|num=b26 b48 p52 b58 p28*|hill=g44 r16 g28 p57|down=r31 b16 r24 g41 p15*',
  '5,4|tog=g10 g40 p50 g30 r50|up=p30 b40 b20* b10 p40|apart=p20 r10* r40 g50 b50',
  '4,3|only-rb=b20 b40 r40 i40|up=g50 g30 r50 g10 b10',
  '5,4|only-gp=p40 g30 i50 p20 i30|down=i10 b30* p50 g50 g20|tog=p30 b10 i20 p10',
  '5,4|hill=b47 b54 b29 g59 r33|only-rb=b14 g13 r13 r15 i16|num=g25 r27 g38 r51 g28',
  '6,5|up=i40 r40 i50 r20 p20|only-ri=g10 r30 i10 r50 p40|tog=p50 g30 i20 i30 p30*',
  '5,4|ends=g20 r20 r10 p50 b20|up=g30 b50 r50 b10 g40|tog=r30 g50 p30 r40',
  '5,4|ends=b18 b41 g59 g34 i59|num=r39* i58 i47 g17 b49|tog=i35 b36 r59 r16 b46',
  '6,5|up=i30 b40 p10 i10 i50|ends=g50 b30 g20 b50 b10*|only-bg=i40 g10 p50 b20 g40',
  '6,5|up=i30* g50 i50 b50 g20 p10|ends=p40 i40 p20 p30* i10|tog=b20 p50 g30 i20 b10',
  '5,4|dip=r32 i46 r26 g46 b37|up=g35 b58 g23 r57 r19|num=r29 i59 i13 i29',
  '6,5|dip=r21 b59 g57 r54 g33|num=p29 r39* r25 b25 b49|only-rp=p47 p17 b37 g55 r45',
  '6,5|num=g36 p34 g39 p59 g48 p22|dip=g26* b39 g49 p25 p19|up=p49 g53 g44 g42 b18',
  '6,5|up+tog=g26 r51 b58 g18 g22|num=b28 b37 r19 p37|down=p19 p16 b24 p49',
  '6,5|down+apart=g45 g17 p14 i15 p21|tog=b27 g48 b29 p39 g58|num=b38* g18 g23 p44 p57',
  '6,5|only-rg+up=r50 b30 i30 r30 g40|ends=r10 b40 b20 r40 g50|hill=i40 i50 b10* g10 i10',
  '6,5|num=b56 g59 b37* g42 i15 i16|dip+apart=i12 i37 g31 p37* g32|tog=b34 i59 p52 i36 i13',
  '6,5|each=i33 b57 r47 i43 i27|num=p56 i19 g41 r39 i39|up=i52 b48 b58 p39 p29 p41',
  '6,5|each+up=p20 b50 r50 g10 g30|only-bi=r30 i30* r10 i10 i20|down=g40 b40 b20 r40 i50',
  '7,6|num+tog=r36 i27* r23 b36 g19|each=i44 r15 r32 i52 r54|hill=p54 i47 g12 p13 g29',
  '7,6|up=b35* g15 b34 g29 i54 i49|each+num=g14 b56 p37 r18 p57|ends+down=g34* g58 i46 r54 i18',
  '7,6|only-gr+hill=g45 p24 g27* b47 g57|num=i21 r27 p29 p21 r16 b58|each=r26 g55 g26 i49 i29',
  '7,6|each+dip=g29 i32 p54 b19 b18|up+tog=b54 r43 p55 r49 g36|num=g42 b39* r42 i55 g49 b45',
  '7,6|num+apart=r16 p39* b48 b33 g45 p46|hill+ends=b51 b59 r23* p15 b19|only-bp+up=b38 b34 r29 b11 r59',
  '8,7|up+tog=p31 r39 b56 r54 i17 p43|each+num=r55 g58 r53 b26 b15|hill+apart=p29 p59 r11 p18* i49 i59',
  '8,7|num+tog=r59 b56 r14 b39* p38 r48|dip+ends=g38* i47 i49 b19 p52 g17|up+apart=g56 g18 r57 i58 i59 p57',
];

export function readLevel(text: string): Level {
  const [count = '', ...rows] = text.split('|');
  const [swaps = 0, min = 0] = count.split(',').map(Number);
  const books: Book[] = [];
  const shelves = rows.map((row): Shelf => {
    const [rules = '', list = ''] = row.split('=');
    const first = books.length;
    for (const x of list.split(' '))
      books.push({ id: books.length, c: colorOf(x.charAt(0)), h: +x.charAt(1), n: +x.charAt(2), fixed: x[3] === '*' });
    return { rules: readRules(rules), at: first, size: books.length - first };
  });
  return { swaps, min, shelves, books };
}

export function writeLevel({ swaps, min, shelves, books }: Level): string {
  const rows = shelves.map((s) => {
    const rules = s.rules.map((r) => (r.id === 'only' ? `only-${r.set.join('')}` : r.id));
    const list = books.slice(s.at, s.at + s.size).map((b) => `${b.c}${b.h}${b.n}${b.fixed ? '*' : ''}`);
    return `${rules.join('+')}=${list.join(' ')}`;
  });
  return [`${swaps},${min}`, ...rows].join('|');
}

export const level = (n: number): Level => readLevel(at(LEVELS, n - 1));
