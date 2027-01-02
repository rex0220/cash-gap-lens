import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, openSession, placeOf, placesOf, type Session } from '../src/engine';
import { MONTH_ORDER } from '../src/engine/run';
import { neededOf } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { FIRST_VIEW } from '../src/share/view';
import { man, TEXTS } from '../src/text';
import { type FlowBar, type FlowFigure, flowFigure, type FlowRow } from '../src/ui/model/flow';
import { gapFigure } from '../src/ui/model/gap';
import { widthOf } from '../src/ui/model/scale';
import { company, ENDS, endsWith, MAN } from './helpers';

const TEXT = TEXTS.ja;

// 取引の流れの形（UI-01、設計書 5.7）。棒と額を、記録から別に求めたものと比べる

const GROWING = company({ growth: 30 * MAN });
const BIG = { width: 720, height: 560, fontSize: 12, isSmall: false };
const at = (conditions: Conditions, position: number, reached = position): Session => openSession(conditions, null, { position, reached });
const draw = (session: Session, size = BIG): FlowFigure => flowFigure(session, size, TEXT);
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
    expect([ordered!.bars.map(({ spans }) => spans[0]!.filled), ordered!.goal]).toEqual([[null, null], null]);
    const [delivered] = draw(at(GROWING, 2)).rows;
    expect([delivered!.bars.map(({ spans }) => spans[0]!.filled === null), delivered!.goal]).toEqual([[false, false], { kind: 'deliver', position: 2 }]);
    // 戻った後も、着いたことのある納品へは移れる
    expect(draw(at(GROWING, 1, 10)).rows[0]!.goal).toEqual({ kind: 'deliver', position: 2 });
  });

  // 遅れのある会社は、flow-late.test.ts
  it('開発が 1 か月の実験と、範囲の端の組の、すべての記録で、行と額が合い、まだ入っていない売上が、すべて中にある', () => {
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions).filter(({ developmentMonths, delay }) => developmentMonths === 1 && delay === null), ...ENDS.filter((_, index) => index % 11 === 0)]) {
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
      return figure.rows[0]!.bars.map(({ spans: [span] }) => Math.round(((span!.to - span!.from) / month) * 24));
    };
    expect([lengthOf({}), lengthOf({ receiptLag: 1 }), lengthOf({ receiptLag: 0, paymentLag: 1 })]).toEqual([[51, 9], [27, 9], [3, 33]]); // 1 か月は 24
    const { rows, now } = draw(at(GROWING, 10));
    for (const { bars: each } of rows) for (const { spans } of each) for (const { isDone, filled, to } of spans) expect(filled).toBe(isDone ? to : Math.min(now, to));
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
            for (const { ends, text } of each) expect(ends[0]!.x + (text === null ? radius : 9 + widthOf(text, size.fontSize)), where).toBeLessThanOrEqual(size.width);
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

// ---- 開発が長い会社（UI-15、設計書 6.8）。求める値は、記録と状態から別に作る

const LONG = company({ developmentMonths: 4 });
const DEVELOPMENTS = [2, 3, 4, 5, 6];
/** 実験の条件と、範囲の端から選んだ組に、開発の月数を足したもの */
const longs = (developmentMonths: number): readonly Conditions[] => [...EXPERIMENTS.filter(({ conditions }) => conditions.delay === null).map((each) => company({ ...each.conditions, developmentMonths })), ...endsWith(developmentMonths).filter((_, index) => index % 23 === developmentMonths)];
const barOf = ({ bars: each }: FlowRow, key: FlowBar['key']): FlowBar => each.find((bar) => bar.key === key)!;
/** 1 行を、字で書いたもの。● は済み、○ はまだ */
const written = (row: FlowRow): string => {
  const [work, sales, cost] = (['workInProgress', 'receivable', 'payable'] as const).map((key) => barOf(row, key)) as [FlowBar, FlowBar, FlowBar];
  const dots = ({ ends }: FlowBar): string => ends.map(({ isDone, text }) => `${text ?? ''}${isDone ? '●' : '○'}`).join(' ');
  return `${row.deal}: ${work.inside?.text ?? (work.isDone ? '納品' : '—')} ${dots(sales)}${sales.text} | ${dots(cost)}${cost.text} → ${row.goal!.kind}`;
};

describe('開発が長い会社の、取引の流れ（UI-15、設計書 6.8）', () => {
  it('「開発が長い会社」の不足の所: 売掛金の注文 2 件と、作りかけの注文 3 件が、毎月の支払いと一緒に並ぶ', () => {
    expect(draw(at(LONG, positionOf(LONG, 5, 'shortage'))).rows.map(written)).toEqual([
      '1: 納品 ○+100 | 20● 20● 20● 20●−80 → deliver',
      '2: 納品 ○+100 | 20● 20● 20● 20○−80 → deliver',
      '3: 作りかけ 60 ○+100 | 20● 20● 20○ 20○−80 → order',
      '4: 作りかけ 40 ○+100 | 20● 20○ 20○ 20○−80 → order',
      '5: 作りかけ 20 ○+100 | 20○ 20○ 20○ 20○−80 → order',
    ]);
  });

  it('割り切れない原価は、納品する月に残りを足す。前金の分は、入る額から引く。受けた所で、まだ原価が出ていなければ、額を書かない', () => {
    const uneven = company({ costRate: 95, advanceRate: 30, developmentMonths: 3, paymentLag: 1 }); // 95 を 3 つに分ける
    expect(draw(at(uneven, positionOf(uneven, 3, 'deliver'))).rows.map(written)).toEqual(['1: 納品 ○+70 | 31.66● 31.66○ 31.68○−95 → deliver', '2: 作りかけ 63.32 ○+70 | 31.66○ 31.66○ 31.68○−95 → order', '3: 作りかけ 31.66 ○+70 | 31.66○ 31.66○ 31.68○−95 → order']);
    expect(draw(at(uneven, 1)).rows.map(written)).toEqual(['1: — ○+70 | 31.66○ 31.66○ 31.68○−95 → order']);
  });

  it('行と月の数は、開発の月数だけで決まり、進めても変わらない。1 か月は、これまでの 4 行 × 6 か月', () => {
    const counts = [1, ...DEVELOPMENTS].map((developmentMonths) => {
      const session = openSession(company({ developmentMonths }));
      const shapes = session.run.records.map((_, position) => {
        const { rows, months, box } = draw({ ...session, position, reached: position });
        return `${rows[0] ? Math.round((box.bottom - box.top) / rows[0].height) : '?'} × ${months.length}`;
      });
      return [...new Set(shapes.slice(1))].join();
    });
    expect(counts).toEqual(['4 × 6', '4 × 7', '5 × 9', '6 × 11', '7 × 13', '8 × 15']);
  });

  it.each(DEVELOPMENTS)('開発 %i か月の、すべての記録で、作りかけの注文と、入金や支払いを待つ注文が、すべて行にあり、額と、済んだ印と、移り先が合う', (developmentMonths) => {
    for (const conditions of longs(developmentMonths)) {
      const session = openSession(conditions);
      const { records } = session.run;
      const faults: string[] = [];
      const check = (what: string, isRight: boolean): void => void (isRight || faults.push(what));
      const orders = new Map(records.filter(({ kind }) => kind === 'order').map((record) => [record.deal!, record.position]));
      const deliveries = new Map(records.filter(({ kind }) => kind === 'deliver').map((record) => [record.deal!, record.position]));
      records.forEach(({ month, state: { works, receivables, payables } }, position) => {
        const { rows, months, now } = draw({ ...session, position, reached: position });
        const where = `${JSON.stringify(conditions)} ${position} `;
        const ordered = [...orders].filter(([, order]) => order <= position).map(([deal]) => deal);
        check(`${where}行`, JSON.stringify(rows.map(({ deal }) => deal)) === JSON.stringify(ordered.filter((deal) => deal > Math.max(1, month) - developmentMonths - 2)));
        check(`${where}待っている注文が、外にある`, [...works, ...receivables, ...payables].every(({ deal }) => rows.some((row) => row.deal === deal)));
        check(`${where}入金までの月が、外にある`, rows.every(({ deal }) => deal + developmentMonths - 1 + conditions.receiptLag <= months.at(-1)!.month));
        for (const row of rows) {
          const [work, sales, cost] = (['workInProgress', 'receivable', 'payable'] as const).map((key) => barOf(row, key)) as [FlowBar, FlowBar, FlowBar];
          const order = 100 * MAN + conditions.growth * (row.deal - 1);
          const isDelivered = (deliveries.get(row.deal) ?? Infinity) <= position;
          const spent = works.find(({ deal }) => deal === row.deal)?.amount ?? 0;
          const owes = receivables.some(({ deal }) => deal === row.deal);
          check(`${where}作りかけ`, work.isDone === isDelivered && work.isDone === (spent === 0 && work.spans[0]!.filled === work.spans[0]!.to) && (work.inside === null || (spent > 0 && work.inside.text.endsWith(man(spent)))));
          check(`${where}入金`, sales.isDone === (isDelivered && !owes) && sales.text === `+${man(order - (order * conditions.advanceRate) / 100)}` && sales.start!.isDone === isDelivered);
          // 払っていない月の分は、白抜き。まだ原価が出ていない月も
          const total = (order * conditions.costRate) / 100;
          const isPaid = Array.from({ length: developmentMonths }, (_, index) => {
            const when = row.deal + index;
            return records.some((record) => record.kind === 'pay-cost' && record.month === when + conditions.paymentLag && record.position <= position) && !payables.some((lot) => lot.deal === row.deal && lot.month === when);
          });
          check(`${where}支払い`, JSON.stringify(cost.ends.map(({ isDone }) => isDone)) === JSON.stringify(isPaid) && cost.isDone === isPaid.every(Boolean) && cost.text === `−${man(total)}`);
          check(`${where}月ごとの額の合計`, row.costs.length === developmentMonths && row.costs.reduce((sum, each) => sum + each, 0) === total && cost.ends.every(({ text }, index) => text === null || text === man(row.costs[index]!)));
          check(`${where}移り先`, JSON.stringify(row.goal) === JSON.stringify(isDelivered ? { kind: 'deliver', position: deliveries.get(row.deal) } : { kind: 'order', position: orders.get(row.deal) }));
          check(`${where}塗りが、いまの所より先にある`, row.bars.every(({ spans }) => spans.every(({ filled, from }) => filled === null || (filled <= now + 1e-9 && filled >= from))));
        }
      });
      expect(faults.slice(0, 5)).toEqual([]);
    }
  });

  it.each(DEVELOPMENTS)('開発 %i か月: 下の段の塗りは、その注文に、まだ払っていない原価がある間と同じ（P38）。全部払った後も、一部を払った後も、まだ原価が出ていない月が残るときも', (developmentMonths) => {
    const seen = { paid: 0, unpaid: 0 };
    for (const changes of [{}, { paymentLag: 1 }, { growth: 30 * MAN, advanceRate: 30, paymentLag: 1, receiptLag: 0 }]) {
      const session = openSession(company({ developmentMonths, ...changes }));
      const { records } = session.run;
      const places = placesOf(session.run);
      records.forEach((_, position) => {
        const { rows, months } = draw({ ...session, position, reached: position });
        const month = months[1]!.line - months[0]!.line;
        const xOf = (place: number): number => months[0]!.line + (place / 24 - (months[0]!.month - 1)) * month;
        for (const row of rows) {
          const { spans } = barOf(row, 'payable');
          // 隣り合う記録の、真ん中の所。前の記録の後の状態に、その注文の、払っていない原価があるか
          for (let index = Math.max(0, position - 60); index < position; index += 1) {
            const x = xOf((places[index]! + places[index + 1]!) / 2);
            const isPainted = spans.some(({ from, filled }) => filled !== null && from < x && x < filled);
            const isUnpaid = records[index]!.state.payables.some(({ deal }) => deal === row.deal);
            if (isPainted !== isUnpaid) throw new Error(`${JSON.stringify(changes)} ${position} の図の、${index} の後: 塗り ${isPainted}、未払い ${isUnpaid}`);
            seen[isUnpaid ? 'unpaid' : 'paid'] += 1;
          }
        }
      });
    }
    expect(Math.min(seen.paid, seen.unpaid)).toBeGreaterThan(1000);
  });

  it('当月末の支払いでは、毎月 1 つずつの短い棒。翌月末では、1 本につながる', () => {
    expect([0, 1].map((paymentLag) => barOf(draw(at(company({ developmentMonths: 4, paymentLag }), 20)).rows[0]!, 'payable').spans.length)).toEqual([4, 1]);
  });

  it('戻ると、済んだ印と塗りも戻る。着いたことのある納品へは、戻った後も移れる', () => {
    const [delivered, before] = [positionOf(LONG, 4, 'deliver'), positionOf(LONG, 2, 'order')];
    expect(draw(at(LONG, before, delivered)).rows.map(written)).toEqual(['1: 作りかけ 20 ○+100 | 20● 20○ 20○ 20○−80 → deliver', '2: — ○+100 | 20○ 20○ 20○ 20○−80 → order']);
  });

  it('36 か月より後に納品する注文も、額と、まだの丸を描く。止まらない', () => {
    const { rows, months } = draw(at(LONG, createRun(LONG).records.length - 1));
    expect(rows.map(({ deal }) => deal)).toEqual([31, 32, 33, 34, 35, 36]);
    expect(rows.slice(-2).map(written)).toEqual(['35: 作りかけ 40 ○+100 | 20● 20● 20○ 20○−80 → order', '36: 作りかけ 20 ○+100 | 20● 20○ 20○ 20○−80 → order']);
    expect(months.at(-1)!.month).toBe(41);
  });

  it('どの大きさでも、額と丸がはみ出さず、額どうし・丸どうしが重ならない。月ごとの額と、棒の中の字の書き方は、進めても変わらない', () => {
    const sizes = [[930, 760], [660, 420], [596, 277], [348, 187], [342, 420], [282, 237], [247, 173]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 12, isSmall: false }));
    const small = [[640, 165], [520, 72], [360, 110]].map(([width, height]) => ({ width: width!, height: height!, fontSize: 10.5, isSmall: true }));
    const large = [282, 286, 246].map((width) => ({ width, height: 420, fontSize: 16.8, isSmall: false })); // 文字を大きくした狭い窓
    const seen = { parts: 0, noParts: 0, named: 0, bare: 0, none: 0 };
    for (const text of [TEXTS.ja, TEXTS.en])
      for (const developmentMonths of DEVELOPMENTS)
        for (const changes of [{}, { growth: 50 * MAN, costRate: 95, advanceRate: 40, paymentLag: 1 }, { growth: 7 * MAN, costRate: 83, receiptLag: 0 }]) {
          const session = openSession(company({ developmentMonths, ...changes }));
          for (const size of [...sizes, ...small, ...large]) {
            const ways = new Map<string, Set<string>>();
            for (let position = 1; position < session.run.records.length; position += 3) {
              const { rows, box, radius, months, partSize } = flowFigure({ ...session, position, reached: position }, size, text);
              const where = `${size.width}×${size.height} 開発 ${developmentMonths} ${JSON.stringify(changes)} ${position}`;
              const month = months[1]!.line - months[0]!.line;
              expect(radius, where).toBeLessThanOrEqual(month * (11 / 24) * 0.4 + 0.001); // 当月末の支払いの短い棒は、月の 24 分の 11。丸が隠すのは、その 4 割まで
              expect(new Set(rows.map((row) => barOf(row, 'payable').ends[0]!.text === null)).size, where).toBeLessThan(2); // どの行でも書くか、どの行でも省く
              for (const row of rows) {
                const [work, sales, cost] = (['workInProgress', 'receivable', 'payable'] as const).map((key) => barOf(row, key)) as [FlowBar, FlowBar, FlowBar];
                for (const { ends, text: amount } of [sales, cost]) expect(ends.at(-1)!.x + (amount === null ? radius : 9 + widthOf(amount, size.fontSize)), where).toBeLessThanOrEqual(size.width);
                expect(sales.y >= row.top && cost.y + cost.height <= row.top + row.height + 0.01, where).toBe(true);
                expect(cost.y + cost.height / 2 - sales.y - sales.height / 2, where).toBeGreaterThanOrEqual(radius * 2 - 0.01);
                if (sales.text !== null) expect(cost.y - sales.y, where).toBeGreaterThanOrEqual(size.fontSize * 0.9);
                // 月ごとの額は、その月の列の中。行の中では、全部を書くか、全部を省く
                const parts = cost.ends.map(({ x, text: part }, index) => part !== null && [x - radius - 3 - widthOf(part, partSize), months[0]!.line + (row.deal + index + session.run.conditions.paymentLag - months[0]!.month) * month]);
                expect(new Set(parts.map((part) => part === false)).size, where).toBe(1);
                for (const part of parts) if (part) expect(part[0]!, where).toBeGreaterThanOrEqual(part[1]! - 0.01);
                // 作りかけの字は、棒の中。前金の丸と、納品の丸に、かからない
                if (work.inside) {
                  expect(work.inside.x, where).toBeGreaterThanOrEqual((row.advance ? row.advance.x + radius : work.spans[0]!.from) + 1);
                  expect(work.inside.x + widthOf(work.inside.text, size.fontSize), where).toBeLessThanOrEqual(sales.start!.x - radius);
                }
                const isMaking = session.run.records[position]!.state.works.some(({ deal, amount }) => deal === row.deal && amount > 0);
                const way = `${work.inside === null ? 'none' : work.inside.text.startsWith(text.flow.work('')) ? 'named' : 'bare'}`;
                seen[parts[0] ? 'parts' : 'noParts'] += 1;
                if (!isMaking) continue;
                seen[way as 'named' | 'bare' | 'none'] += 1;
                ways.set(`${row.deal}`, (ways.get(`${row.deal}`) ?? new Set()).add(way + String(Boolean(parts[0]))));
              }
              // 月の字は、隣と重ならない
              const labels = months.filter(({ label }) => label !== null);
              const width = widthOf(labels[0]!.label === 'full' ? text.month(36) : '36', size.fontSize);
              expect(labels[1]!.x - labels[0]!.x, where).toBeGreaterThan(width);
              // 初めの月の字は、行の見出しの列へ少し出てもよい。その上にある単位には、かからない
              expect([labels[0]!.x - width / 2 > (size.isSmall ? box.left - width / 2 : 2 + widthOf(text.unit, size.fontSize)), labels.at(-1)!.x + widthOf(labels[0]!.label === 'full' ? text.month(labels.at(-1)!.month) : String(labels.at(-1)!.month), size.fontSize) / 2 < size.width + 1], where).toEqual([true, true]);
            }
            expect([...ways.values()].every((each) => each.size === 1), `${size.width}×${size.height} ${developmentMonths}`).toBe(true);
          }
        }
    expect(Math.min(...Object.values(seen))).toBeGreaterThan(100); // どの書き方も、出たことがある
  }, 30_000);

  it('注文を受けた月は、小さい図の低い行では、重ならないように、いちばん新しい行から数えて、間をあけて書く。ほかでは、どの行にも書く（設計書 6.8）', () => {
    const small = (height: number) => ({ width: 352, height, fontSize: 10.5, isSmall: true });
    const months = (developmentMonths: number, month: number, size: Parameters<typeof flowFigure>[1]): readonly number[] => {
      const conditions = company({ developmentMonths });
      return draw(at(conditions, positionOf(conditions, month, 'order')), size).rows.flatMap(({ deal, hasMonth }) => (hasMonth ? [deal] : []));
    };
    // 768×680 の窓の、小さい図の高さは 61 ピクセル
    expect([months(4, 9, small(61)), months(4, 1, small(61)), months(4, 2, small(61)), months(6, 9, small(61)), months(1, 9, small(61))]).toEqual([[5, 7, 9], [1], [2], [3, 5, 7, 9], [6, 7, 8, 9]]);
    expect([months(4, 9, small(118)), months(6, 9, { width: 348, height: 172, fontSize: 12, isSmall: false })]).toEqual([[4, 5, 6, 7, 8, 9], [2, 3, 4, 5, 6, 7, 8, 9]]);
    for (const developmentMonths of [1, ...DEVELOPMENTS])
      for (let height = 40; height < 200; height += 7) {
        const conditions = company({ developmentMonths });
        const labels = draw(at(conditions, positionOf(conditions, 20, 'order')), small(height)).rows.filter(({ hasMonth }) => hasMonth);
        for (const [index, row] of labels.slice(1).entries()) expect(row.top - labels[index]!.top, `${developmentMonths} か月 高さ ${height}`).toBeGreaterThanOrEqual(10.5 * 0.9);
      }
  });

  it('文字を大きくした狭い窓では、右の端の月の字が、図からはみ出すなら省く。1 か月の会社では、省くことが無い（設計書 6.8）', () => {
    const omitted = new Set<number>();
    for (const developmentMonths of [1, ...DEVELOPMENTS]) {
      const conditions = company({ developmentMonths });
      const session = at(conditions, positionOf(conditions, 20, 'order'));
      for (const isSmall of [false, true])
        for (const fontSize of [20, 22, 24])
          for (let width = 220; width <= 320; width += 4) {
            const { months } = draw(session, { width, height: 400, fontSize, isSmall });
            const written = months.flatMap(({ label }, index) => (label === null ? [] : [index]));
            const right = (index: number): number => months[index]!.x + widthOf(months[index]!.label === 'full' ? TEXT.month(months[index]!.month) : String(months[index]!.month), fontSize) / 2;
            for (const index of written) expect(right(index), `${developmentMonths} か月 幅 ${width} 字 ${fontSize}`).toBeLessThanOrEqual(width);
            // 次に書くはずの所が、まだ図の中にあれば、省いている
            const next = written.at(-1)! + (written[1]! - written[0]!);
            if (next < months.length) omitted.add(developmentMonths);
          }
    }
    expect([...omitted].sort()).toEqual(expect.arrayContaining([2, 3]));
    expect(omitted.has(1)).toBe(false);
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
