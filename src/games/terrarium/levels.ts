/**
 * Width, the board with its rooted things, one full solution and the measured difficulty (median tries of a tinkering
 * player). The shelf is whatever the solution adds. Levels are hand-kept data: players are half way through them.
 */
export interface Level {
  readonly w: number;
  readonly b: string;
  readonly s: string;
}

type Row = readonly [w: number, board: string, solution: string, difficulty: number];

const ROWS: readonly Row[] = [
  [3, '....f....', '...LfW...', 5],
  [3, '....f.f..', '...Lf.fW.', 17],
  [3, '....f....', '...Lf.fW.', 23],
  [3, '.#.....f.', '.#.fL.Wf.', 26],
  [3, '.......c.', 'Wf..L..cL', 26],
  [4, '#.........c.', '#...fW..L.cL', 29],
  [4, '......#....c', '.....W#L.fLc', 36],
  [4, '....t..#....', 'Wf.Lt..#....', 54],
  [4, '..t.....#...', '.Wt..f..#L..', 39],
  [4, '.c..#....#ft', '.cLf#LWW.#ft', 44],
  [4, '......f....#..#.', 'c..LL.fW...#..#.', 66],
  [4, 'f....o#.....#.#.', 'fW..Lo#....t#L#W', 70],
  [4, '#.##.o.ft.......', '#L##WoLft..W....', 81],
  [4, '.#.f.......o.#t.', '.#Wfc..LL..o.#tW', 99],
  [4, '....##o....t.f.#', '..L.##o.t.WtWfL#', 112],
  [4, '...f..m.#t..#.#.', '...fL.mW#tWm#.#L', 106],
  [4, '........ot.#...#', 'L.c.W.L.ot.#LW.#', 137],
  [4, '..c#....#m..#c..', '.Lc#.Wm.#mWt#cL.', 178],
  [4, '.f..o....m.....#', 'Lft.oWW.Lm..fW.#', 221],
  [4, '.....t.#.c..##f.', 'oWL..tc#LcLf##fW', 239],
  [4, 'f..t.p.......#..', 'fWWtLpL.oWf.L#..', 300],
  [5, '..c....t.....#.#..t.', 'L.cLf..tWWcL.#.#..tW', 195],
  [4, '..t.c......p##..', 'LctWc.fLLLWp##.W', 329],
  [4, 't.#...c.t......#', 't.#.WLcLt.fW.cL#', 418],
  [4, '.....p.#f...#...', 'LWf.Lp.#fWt.#L..', 566],
  [4, '.f.c#.....m....#', 'WfLc#..LWtmWttb#', 431],
  [5, '...t#..m...#........', 'W.Wt#mbm.LL#...c...L', 310],
  [4, '##t.o.....t....#', '##tboLcLWWt.LWf#', 396],
  [4, '....f........b##', '.mb.fWLb.LWmtb##', 504],
  [5, 'c..#..#.t..........m', 'cLc#..#.tt.bLWWL..Wm', 569],
  [5, '.....c..#b...t....#.', 'L.sWLcLL#b..Wt.Wff#.', 677],
  [5, '.#..bc#p......#..#..', 'L#W.bc#pWLLcLW#Wt#t.', 815],
  [5, '............#.o..tb.', 'LL.sL...WWfW#Lo.ftb.', 969],
  [5, '......b.#..#.f......', 'LoLWofbL#..#WfL.Wm.b', 1066],
  [5, '...#..s.......m.#.t.', '.Lc#tLsLmWoWLWm.#.t.', 1235],
  [5, '......c.f#.##g......', 'cLfWtLc.f#W##gWo..WL', 1714],
  [5, '.m....#to...........', 'WmWL.L#toLcLoWLtb.t.', 1047],
  [5, '..#..c.............g#....', 'Lc#..cL.....fL..mWWg#W.mW', 1084],
  [5, '.g#....f..#.#.....#o.....', 'Wg#b.gWf.L#g#LW.WW#oL.pWL', 1475],
  [5, 'm...#.#..#....#c.....c...', 'mWf.#W#L.#Lc.L#c.fWtLc.L.', 1818],
  [5, '.#.......s...f.t.......#.', 'W#o.LfLWWs...fLtb....fL#b', 2272],
  [5, '...#.c..t.#.........t....', 'LWm#LcLbt.#b.t.W..WWt...f', 2318],
  [5, '......#......c...........', 'cL..c.#Wt.LWmc.Lm...LWoLL', 2606],
  [5, '.............#.f..#...t.b', '..f.LWpW.LLLm#cf.W#LWft.b', 3560],
  [5, '.#t...#..#.......g...p...', 'W#tcLm#W.#Wm..LmWg.bLpWLf', 3812],
  [5, 'o.....#...............#.#', 'oWLf..#.b.L.s.L..WLcfW#b#', 4021],
  [5, '........s...#.#......c...', 'b..L.toLs..W#W#bLb.ttc.LW', 4941],
  [5, '...b.......#.#...m.....o.', 'Wt.btL.sL..#W#.c.mWfLcLoL', 5180],
];

export const LEVELS: readonly Level[] = ROWS.map(([w, b, s]) => ({ w, b, s }));
