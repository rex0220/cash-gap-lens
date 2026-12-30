import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, openSession, placeOf, placesOf, type Session } from '../src/engine';
import { MONTH_ORDER } from '../src/engine/run';
import { neededOf } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { FIRST_VIEW } from '../src/share/view';
import { man, TEXTS } from '../src/text';
import { type FlowFigure, flowFigure } from '../src/ui/model/flow';
import { gapFigure } from '../src/ui/model/gap';
import { widthOf } from '../src/ui/model/scale';
import { company, ENDS, MAN } from './helpers';

const TEXT = TEXTS.ja;

// 取引の流れの形（UI-01、設計書 5.7）。棒と額を、記録から別に求めたものと比べる

const GROWING = company({ growth: 30 * MAN });
const BIG = { width: 720, height: 560, fontSize: 12, isSmall: false };
const at = (conditions: Conditions, position: number, reached = position): Session => openSession(conditions, null, { position, reached });
const draw = (session: Session, size = BIG): FlowFigure => flowFigure(session, size, TEXT.month);
const positionOf = (conditions: Conditions, month: number, kind: string): number => {
  const found = createRun(conditions).records.findIndex((record) => record.month === month && record.kind === kind);
  if (found < 0) throw new Error(`記録がない: ${month} ${kind}`);
  return found;
};
/** 棒の、済んだかと額 */
const bars = (figure: FlowFigure): unknown => figure.rows.map(({ deal, bars: [upper, lower] }) => [deal, `${upper!.isDone ? '済' : '未'}${upper!.text}`, `${lower!.isDone ? '済' : '未'}${lower!.text}`]);

describe('取引の場所（AD-15）', () => {
  it('毎月の取引の場所は、記録の場所と同じ式。36 か月目より後も、同じ間隔で続く', () => {
    for (const { conditions } of EXPERIMENTS) {
      const run = createRun(conditions);
      const places = placesOf(run);
      run.records.forEach(({ month, kind }, position) => {
        const monthly = MONTH_ORDER.find((each) => each === kind);
        if (monthly) expect(placeOf(month, monthly)).toBe(places[position]);
      });
    }
    expect(placeOf(38, 'receive') - placeOf(36, 'receive')).toBe(48);
  });
});

describe('取引の流れ（UI-01、設計書 5.7）', () => {
  it('「伸びる会社」の不足の所: 1 か月目の分は入金も支払いも済み、2・3 か月目の分は、まだ入っていない', () => {
    expect(bars(draw(at(GROWING, positionOf(GROWING, 3, 'shortage'))))).toEqual([
      [1, '済+100', '済−80'],
      [2, '未+130', '済−104'],
      [3, '未+160', '未−128'],
    ]);
  });

  it('戻ると、入金と支払いの済んだ印も戻る', () => {
    const [short, before] = ['shortage', 'order'].map((kind) => positionOf(GROWING, 3, kind)) as [number, number];
    expect(bars(draw(at(GROWING, before, short)))).toEqual([
      [1, '未+100', '済−80'],
      [2, '未+130', '済−104'],
      [3, '未+160', '未−128'],
    ]);
  });

  it('始まりでは行が無い。受注で行が出て、納品までは塗らず、押せない', () => {
    expect(draw(at(GROWING, 0)).rows).toEqual([]);
    const [ordered] = draw(at(GROWING, 1)).rows;
    expect([ordered!.bars.map(({ filled }) => filled), ordered!.delivery]).toEqual([[null, null], null]);
    const [delivered] = draw(at(GROWING, 2)).rows;
    expect([delivered!.bars.map(({ filled }) => filled === null), delivered!.delivery]).toEqual([[false, false], 2]);
    // 戻った後も、着いたことのある納品へは移れる
    expect(draw(at(GROWING, 1, 10)).rows[0]!.delivery).toBe(2);
  });

  it('7 つの実験と、範囲の端の組の、すべての記録で、行と額が合い、まだ入っていない売上が、すべて中にある', () => {
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions), ...ENDS.filter((_, index) => index % 11 === 0)]) {
      const session = openSession(conditions);
      const { records } = session.run;
      const faults: string[] = [];
      const check = (what: string, isRight: boolean): void => void (isRight || faults.push(what));
      records.forEach(({ month, state }, position) => {
        const { rows } = draw({ ...session, position, reached: position });
        const { receivables, payables } = state;
        const where = `${position} `;
        // 受注した注文のうち、新しいほうから 4 件まで（いまの月をまだ受注していなければ、3 件）
        const ordered = records.slice(0, position + 1).filter(({ kind }) => kind === 'order').map(({ deal }) => deal!);
        check(`${where}行`, JSON.stringify(rows.map(({ deal }) => deal)) === JSON.stringify(ordered.filter((deal) => deal > Math.max(1, month) - 4)));
        check(`${where}入っていない売上が、外にある`, receivables.every(({ deal }) => rows.some((row) => row.deal === deal)));
        for (const { deal, sales, bars: [upper, lower], advance } of rows) {
          const isDelivered = records.slice(0, position + 1).some((record) => record.kind === 'deliver' && record.deal === deal);
          const [owed, owing] = [receivables.find((lot) => lot.deal === deal), payables.find((lot) => lot.deal === deal)];
          const order = 100 * MAN + conditions.growth * (deal - 1);
          check(`${where}売上`, sales === order);
          check(`${where}上の段`, upper!.isDone === (isDelivered && !owed) && upper!.text === `+${man(order - (order * conditions.advanceRate) / 100)}` && (!owed || upper!.text === `+${man(owed.amount)}`));
          check(`${where}下の段`, lower!.isDone === (isDelivered && !owing) && lower!.text === `−${man((order * conditions.costRate) / 100)}`);
          check(`${where}前金`, (advance !== null) === conditions.advanceRate > 0 && (advance === null || advance.isDone === records.slice(0, position + 1).some((record) => record.kind === 'advance' && record.deal === deal)));
        }
      });
      expect(faults).toEqual([]);
    }
  });

  it('棒の長さは、待つ月の数と同じ割合。済んだ棒は終わりまで、まだの棒は、いまの所まで塗る', () => {
    const lengthOf = (changes: Partial<Conditions>): readonly number[] => {
      const conditions = company(changes);
      const figure = draw(at(conditions, positionOf(conditions, 4, 'deliver')));
      const month = figure.months[1]!.line - figure.months[0]!.line;
      return figure.rows[0]!.bars.map(({ from, to }) => Math.round(((to - from) / month) * 24));
    };
    expect([lengthOf({}), lengthOf({ receiptLag: 1 }), lengthOf({ receiptLag: 0, paymentLag: 1 })]).toEqual([[51, 9], [27, 9], [3, 33]]); // 1 か月は 24
    const { rows, now } = draw(at(GROWING, 10));
    for (const { bars: each } of rows) for (const { isDone, filled, to } of each) expect(filled).toBe(isDone ? to : Math.min(now, to));
  });

  it('いまの所の線は、同じ取引なら、どの月でも、月の中の同じ所に来る。横の縮尺は、進めても変わらない', () => {
    // 2 つ目は、額の幅で縮尺が決まる、狭い図
    for (const [conditions, size] of [[GROWING, BIG], [company({ growth: 50 * MAN, costRate: 95 }), { ...BIG, width: 282, height: 237 }]] as const) {
      const session = openSession(conditions);
      const { records } = session.run;
      const figures = records.map((_, position) => draw({ ...session, position, reached: position }, size));
      const widths = figures.map(({ months }) => months[1]!.line - months[0]!.line);
      for (const width of widths) expect(width).toBeCloseTo(widths[0]!, 9);
      const offsets = figures.filter((_, position) => records[position]!.kind === 'deliver').map(({ now, months }) => now - months.find(({ isNow }) => isNow)!.line);
      for (const offset of offsets) expect(offset).toBeCloseTo(offsets[0]!, 9);
    }
  });

  it('どの大きさでも、額と丸がはみ出さず、同じ行の額どうし、丸どうしが重ならない', () => {
    const sizes = [[930, 760], [596, 300], [348, 187], [342, 420], [282, 237], [247, 173]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 12, isSmall: false }));
    const small = [[640, 165], [520, 72], [360, 110]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 10.5, isSmall: true }));
    for (const conditions of [GROWING, company({ growth: 50 * MAN, costRate: 95, advanceRate: 40 }), company({ growth: 50 * MAN, costRate: 95, receiptLag: 0, paymentLag: 1 })]) {
      const session = openSession(conditions);
      for (const size of [...sizes, ...small])
        for (let position = 1; position < session.run.records.length; position += 1) {
          const { rows, box, radius, months } = draw({ ...session, position, reached: position }, size);
          const where = `${size.width}×${size.height} ${position}`;
          for (const { bars: each, top, height } of rows) {
            const [upper, lower] = each as [(typeof each)[number], (typeof each)[number]];
            for (const { to, text } of each) expect(to + (text === null ? radius : 9 + widthOf(text, size.fontSize)), where).toBeLessThanOrEqual(size.width);
            expect(upper.y >= top && lower.y + lower.height <= top + height + 0.01, where).toBe(true);
            expect(lower.y + lower.height / 2 - upper.y - upper.height / 2, where).toBeGreaterThanOrEqual(radius * 2 - 0.01);
            if (upper.text !== null) expect(lower.y - upper.y, where).toBeGreaterThanOrEqual(size.fontSize * 0.9);
          }
          // 月の字は、隣と重ならない
          const labels = months.filter(({ label }) => label !== null);
          const width = widthOf(labels[0]!.label === 'full' ? TEXT.month(36) : '36', size.fontSize);
          expect(labels[1]!.x - labels[0]!.x, where).toBeGreaterThan(width);
          expect([labels[0]!.x - width / 2 > box.left - 1, labels.at(-1)!.x + width / 2 < size.width + 1], where).toEqual([true, true]);
        }
    }
  });
});

describe('小さいすき間の図（5.5）', () => {
  it('大きい図と同じ印と塗りを描き、字だけを省く', () => {
    const session = at(GROWING, positionOf(GROWING, 4, 'shortage'));
    const [big, small] = [BIG, { width: 500, height: 100, fontSize: 10.5, isSmall: true }].map((size) => gapFigure(session, null, FIRST_VIEW, size, TEXT)) as [ReturnType<typeof gapFigure>, ReturnType<typeof gapFigure>];
    expect([small.labels, small.months, small.arrow, small.ticks.every(({ text }) => text === null)]).toEqual([[], [], null, true]);
    expect([small.shortages.length, small.topUps.length, small.fills.receivable.length]).toEqual([big.shortages.length, big.topUps.length, big.fills.receivable.length]);
  });
});

describe('36 か月、足りるのに要る初めの元手（DEF-04）', () => {
  it('「伸びる会社」は 264。足りる会社は、いまのまま。1 万円に切り上げ、選べる額より多ければ、そう分かる', () => {
    expect(neededOf(createRun(GROWING))).toEqual({ kind: 'more', exact: 264 * MAN, capital: 264 * MAN, isSelectable: true });
    expect(neededOf(createRun(company()))).toEqual({ kind: 'enough' });
    const all = ENDS.map((conditions) => neededOf(createRun(conditions)));
    expect(all.some((each) => each.kind === 'more' && !each.isSelectable)).toBe(true);
    expect(neededOf(createRun(company({ capital: 0, growth: 1 * MAN, costRate: 83 })))).toEqual({ kind: 'more', exact: 1_668_300, capital: 167 * MAN, isSelectable: true });
    // 選べる額の端。ちょうど 1,000 万円になる条件は見つからないので、終わりの元手を差し替えて確かめる
    const run = createRun(GROWING);
    const last = run.records.at(-1)!;
    const endingWith = (capital: number): typeof run => ({ ...run, records: [...run.records.slice(0, -1), { ...last, state: { ...last.state, balances: { ...last.state.balances, capital } } }] });
    expect([1000 * MAN, 1000 * MAN + 1].map((capital) => neededOf(endingWith(capital)))).toMatchObject([{ capital: 1000 * MAN, isSelectable: true }, { capital: 1001 * MAN, isSelectable: false }]);
  });

  it('出した額を入れ直すと、不足しない。1 万円少なければ、不足する', () => {
    let count = 0;
    for (const conditions of ENDS) {
      const needed = neededOf(createRun(conditions));
      if (needed.kind === 'enough') continue;
      count += 1;
      expect(needed.capital - needed.exact).toBeGreaterThanOrEqual(0);
      expect(needed.capital - needed.exact).toBeLessThan(MAN);
      expect([needed.capital, needed.capital - MAN].map((capital) => createRun({ ...conditions, capital }).firstShortage === null)).toEqual([true, false]);
    }
    expect(count).toBeGreaterThan(100);
  });
});
