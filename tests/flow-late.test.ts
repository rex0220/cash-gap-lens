import { describe, expect, it } from 'vitest';
import { type Conditions, openSession, placeOf, type Session } from '../src/engine';
import { type Language, man, TEXTS } from '../src/text';
import { type FlowFigure, flowFigure, type FlowRow } from '../src/ui/model/flow';
import type { FigureSize } from '../src/ui/model/gap';
import { widthOf } from '../src/ui/model/scale';
import { company, MAN } from './helpers';

// 代金が 1 件だけ遅れて入る会社の、取引の流れの形（UI-25、設計書 8.8）。予定の月と入る月は、エンジンの関数を使わずに、BIZ-13 から求める

const BIG: FigureSize = { width: 720, height: 560, fontSize: 12, isSmall: false };
/** 主な窓の、大きい図と小さい図の大きさ。いちばん狭いのは幅 320 の窓 */
const SIZES: readonly FigureSize[] = [
  ...[[930, 760], [596, 300], [348, 187], [342, 420], [282, 237], [247, 173]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 12, isSmall: false })),
  ...[[640, 165], [520, 72], [360, 110]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 10.5, isSmall: true })),
];
const draw = (session: Session, size = BIG, language: Language = 'ja'): FlowFigure => flowFigure(session, size, TEXTS[language]);
const late = (deal: number, months: number, changes: Partial<Conditions> = {}): Conditions => company({ ...changes, delay: { deal, months } });
const dueOf = ({ developmentMonths, receiptLag, delay }: Conditions): number => delay!.deal + developmentMonths - 1 + receiptLag;
/** すべての記録の図 */
const figuresOf = (conditions: Conditions, size = BIG): readonly (readonly [position: number, figure: FlowFigure])[] => {
  const session = openSession(conditions);
  return session.run.records.map((_, position) => [position, draw({ ...session, position, reached: position }, size)]);
};
const lateRow = ({ rows }: FlowFigure, { delay }: Conditions): FlowRow | undefined => rows.find(({ deal }) => deal === delay!.deal);
const receivable = ({ bars }: FlowRow) => bars.find(({ key }) => key === 'receivable')!;
/** 月の、ある取引の横の位置。月の境の線から求める */
const xOf = ({ months }: FlowFigure, month: number, kind: 'receive' | 'receive-late'): number => {
  const [first, second] = [months[0]!, months[1]!];
  const column = second.line - first.line;
  return first.line + (month - first.month + (placeOf(1, kind) % 24) / 24) * column;
};
/** 開発 1〜6 か月、入金 3 通り、遅れ 1〜3 か月の、すべて。遅れる代金は、両端と、間の 1 つ */
const ALL: readonly Conditions[] = [1, 2, 3, 4, 5, 6].flatMap((developmentMonths) => [0, 1, 2].flatMap((receiptLag) => [1, 2, 3].map((months) => late([1, 6, 12][(developmentMonths + receiptLag + months) % 3]!, months, { developmentMonths, receiptLag, paymentLag: (developmentMonths + months) % 2, growth: 17 * MAN, advanceRate: receiptLag * 10 }))));

describe('遅れる代金のある会社の、行と月の数（UI-25、設計書 8.8）', () => {
  /** 図の高さと 1 行の高さから数えた行の数と、月の数。進めても変わらなければ、1 つだけ */
  const shapeOf = (conditions: Conditions): string => [...new Set(figuresOf(conditions).slice(1).map(([, { rows, months, box }]) => `${Math.round((box.bottom - box.top) / rows[0]!.height)} × ${months.length}`))].join();

  it('標準の会社では、遅れ 1 か月で 4 行 × 7 か月、3 か月で 6 行 × 11 か月。いちばん大きいのは 11 行 × 21 か月。進めても変わらない', () => {
    expect([1, 2, 3].map((months) => shapeOf(late(1, months)))).toEqual(['4 × 7', '5 × 9', '6 × 11']);
    expect(shapeOf(late(12, 3, { developmentMonths: 6 }))).toBe('11 × 21');
    expect([shapeOf(late(6, 1, { receiptLag: 0 })), shapeOf(late(6, 1, { receiptLag: 0, developmentMonths: 6 }))]).toEqual(['4 × 6', '8 × 15']); // 遅れても中に入るなら、これまでと同じ
  });

  it('すべての記録で、代金がまだの注文、作りかけの注文、支払いを待つ注文が、すべて行にある。入る月も、図の中にある', () => {
    for (const conditions of ALL) {
      const { run } = openSession(conditions);
      const faults: string[] = [];
      let first = '';
      for (const [position, figure] of figuresOf(conditions)) {
        const { receivables, works, payables } = run.records[position]!.state;
        const { rows, months } = figure;
        if (![...receivables, ...works, ...payables].every(({ deal }) => rows.some((row) => row.deal === deal))) faults.push(`${position} 待っている注文が、外にある`);
        const row = lateRow(figure, conditions);
        if (row && dueOf(conditions) + conditions.delay!.months > months.at(-1)!.month) faults.push(`${position} 入る月が、外にある`);
        if (position > 0) first ||= `${rows[0]!.height} ${months.length}`;
        if (position > 0 && first !== `${rows[0]!.height} ${months.length}`) faults.push(`${position} 大きさが、変わる`);
      }
      expect(faults, JSON.stringify(conditions)).toEqual([]);
    }
  });
});

describe('遅れた代金の棒と、予定の月の線（UI-25、P57・P66、設計書 8.8）', () => {
  it('棒は、実際に入る月まで続く。線は、予定の月にある。線は 1 本だけで、進めても動かない', () => {
    for (const conditions of ALL) {
      const { delay } = conditions;
      const due = dueOf(conditions);
      let seen = 0;
      for (const [, figure] of figuresOf(conditions)) {
        const row = lateRow(figure, conditions);
        expect(figure.rows.filter((each) => each.due !== null).map(({ deal }) => deal)).toEqual(row ? [delay!.deal] : []);
        if (row === undefined) continue;
        seen += 1;
        const { spans, ends } = receivable(row);
        expect([spans.length, ends.length]).toEqual([1, 1]);
        expect([row.due!.x, spans[0]!.to, ends[0]!.x]).toEqual([xOf(figure, due, 'receive'), xOf(figure, due + delay!.months, 'receive-late'), xOf(figure, due + delay!.months, 'receive-late')].map((x) => expect.closeTo(x, 6)));
        expect(spans[0]!.from).toBeLessThan(row.due!.x);
      }
      expect(seen).toBeGreaterThan(3);
    }
  });

  it('線は、どの大きさでも、棒の高さの半分と、丸の半径の、どちらよりも、上下に 3 ピクセル長い', () => {
    for (const conditions of [late(1, 1), late(1, 3, { developmentMonths: 6 }), late(2, 1, { receiptLag: 0 }), late(2, 3, { receiptLag: 0, paymentLag: 1 })])
      for (const size of SIZES)
        for (const [, figure] of figuresOf(conditions, size).slice(1, 30)) {
          const row = lateRow(figure, conditions);
          if (row === undefined) continue;
          const { y, height } = receivable(row);
          const middle = y + height / 2;
          const reach = Math.max(height / 2, figure.radius) + 3;
          expect([row.due!.top, row.due!.bottom]).toEqual([expect.closeTo(middle - reach, 6), expect.closeTo(middle + reach, 6)]);
        }
  });

  it('予定の月を過ぎても、白抜きの丸のまま。遅れた入金で済みになり、戻ると、まだに戻る', () => {
    const conditions = late(1, 1);
    const session = openSession(conditions);
    const at = (month: number, kind: string): FlowRow => {
      const { position } = session.run.records.find((record) => record.month === month && record.kind === kind)!;
      return lateRow(draw({ ...session, position, reached: session.run.records.length - 1 }), conditions)!;
    };
    expect(([[3, 'deliver'], [3, 'late'], [3, 'pay-cost'], [4, 'deliver'], [4, 'receive-late']] as const).map(([month, kind]) => receivable(at(month, kind)).isDone)).toEqual([false, false, false, false, true]);
  });

  it('遅れの無い会社と、遅れない注文には、線も「遅れ」の字も無い。棒は、予定の月に終わる', () => {
    for (const [, { rows }] of figuresOf(company({ developmentMonths: 3 }))) for (const { due, bars } of rows) expect([due, bars.some(({ text }) => text?.includes('遅れ'))]).toEqual([null, false]);
    const conditions = late(1, 2);
    for (const [, figure] of figuresOf(conditions))
      for (const row of figure.rows.filter(({ deal }) => deal !== 1)) expect([row.due, receivable(row).text, receivable(row).ends[0]!.x]).toEqual([null, '+100', expect.closeTo(xOf(figure, row.deal + 2, 'receive'), 6)]);
  });
});

describe('「遅れ」の字（UI-25、P57、設計書 8.8）', () => {
  it('右の端の額に添える。前金があれば、残りの額に添える', () => {
    const texts = (conditions: Conditions, language: Language): readonly (string | null)[] => draw(openSession(conditions, null, { position: 8, reached: 8 }), BIG, language).rows.map((row) => receivable(row).text);
    expect([texts(late(1, 1), 'ja'), texts(late(1, 1), 'en')]).toEqual([['+100 遅れ', '+100', '+100'], ['+100 late', '+100', '+100']]);
    expect(texts(late(2, 1, { advanceRate: 30 }), 'ja').slice(0, 2)).toEqual(['+70', '+70 遅れ']);
  });

  it('どの大きさでも、額と丸と月の字が、はみ出さず、丸どうしが重ならない。額が長くても', () => {
    for (const language of ['ja', 'en'] as const)
      for (const changes of [{}, { growth: 50 * MAN, costRate: 95 }, { receiptLag: 0, paymentLag: 1 }, { developmentMonths: 6, growth: 50 * MAN, costRate: 95 }])
        for (const months of [1, 3]) {
          const conditions = late(12, months, changes);
          const session = openSession(conditions);
          for (const size of SIZES)
            for (const { position } of session.run.records.filter(({ month }) => month === 1 || (month >= 11 && month <= 23))) {
              const { rows, radius, months: columns, box } = draw({ ...session, position, reached: position }, size, language);
              const where = `${JSON.stringify(conditions)} ${size.width}×${size.height} ${position}`;
              for (const { bars, top, height } of rows) {
                for (const { ends, text } of bars) for (const { x } of ends) expect(x + (text === null ? radius : 9 + widthOf(text, size.fontSize)), where).toBeLessThanOrEqual(size.width + 0.01);
                const [upper, lower] = [bars.at(-2)!, bars.at(-1)!];
                expect(lower.y + lower.height / 2 - upper.y - upper.height / 2, where).toBeGreaterThanOrEqual(radius * 2 - 0.01);
                expect(upper.y >= top && lower.y + lower.height <= top + height + 0.01, where).toBe(true);
              }
              const labels = columns.filter(({ label }) => label !== null);
              const width = widthOf(labels[0]!.label === 'full' ? TEXTS[language].month(36) : '36', size.fontSize);
              expect(labels[1]!.x - labels[0]!.x, where).toBeGreaterThan(width);
              // 初めの月の字は、行の見出しの列へ少し出てもよい。その上にある単位には、かからない（6.8）
              expect([labels[0]!.x - width / 2 > (size.isSmall ? box.left - width / 2 : 2 + widthOf(TEXTS[language].unit, size.fontSize)), labels.at(-1)!.x + widthOf(labels[0]!.label === 'full' ? TEXTS[language].month(36) : String(labels.at(-1)!.month), size.fontSize) / 2 < size.width + 1], where).toEqual([true, true]);
            }
        }
  });

  it('小さい図の、注文の月の字は、上と下が触れないように、字の大きさより広く間をあける（付録 G.4）', () => {
    const labels = (conditions: Conditions, height: number): readonly FlowRow[] => {
      const { position } = openSession(conditions).run.records.find(({ month, kind }) => month === 14 && kind === 'order')!;
      return draw(openSession(conditions, null, { position, reached: position }), { width: 352, height, fontSize: 10.5, isSmall: true }).rows.filter(({ hasMonth }) => hasMonth);
    };
    // 768×680 の窓の小さい図（高さ 70 ピクセル）。11 行なら、3 行に 1 つ
    expect(labels(late(6, 3, { developmentMonths: 6 }), 70).map(({ deal }) => deal)).toEqual([5, 8, 11, 14]);
    expect(labels(late(6, 1), 70).map(({ deal }) => deal)).toEqual([11, 12, 13, 14]);
    for (const conditions of ALL)
      for (let height = 40; height < 200; height += 7) {
        const found = labels(conditions, height);
        for (const [index, row] of found.slice(1).entries()) expect(row.top - found[index]!.top, `${JSON.stringify(conditions)} 高さ ${height}`).toBeGreaterThanOrEqual(10.5 * 1.05 - 0.001);
      }
  });

  it('額は、記録の「入金の遅れ」と同じ', () => {
    for (const conditions of ALL) {
      const session = openSession(conditions);
      const { amount, position } = session.run.records.find(({ kind }) => kind === 'late')!;
      const text = receivable(lateRow(draw({ ...session, position, reached: position }, { ...BIG, height: 900 }), conditions)!).text;
      expect(text).toBe(`+${man(amount)} 遅れ`);
    }
  });
});
