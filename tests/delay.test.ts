import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, dueMonthOf, gapOf, growthLimit, monthEndsOf, outcomeOf, receiptMonthOf, type Run, statementsAt } from '../src/engine';
import { company, MAN, profitOf } from './helpers';

// 代金が 1 件だけ遅れて入る会社の計算（要件 7.1、BIZ-13〜16、EXP-07・08、設計書 8.3〜8.7）。範囲の端の全部は、delay-ends-*.test.ts で見る

const runOf = (changes: Partial<Conditions> = {}): Run => createRun(company(changes));
const inMan = (yen: number): number => yen / MAN;
/** 「1 か月目の代金の遅れ」と「6 か月目の代金の遅れ」。実験に足すまでは、条件を直に書く */
const [FIRST, SIXTH, FLAT] = [runOf({ delay: { deal: 1, months: 1 } }), runOf({ delay: { deal: 6, months: 1 } }), runOf()];
/** 足りなければ、月と額と、そのときの利益の累計。足りれば、最少の現金とその月 */
const endingOf = (run: Run): readonly (number | string)[] => {
  const { shortage, lowestCash } = outcomeOf(run);
  return shortage ? [shortage.month, inMan(shortage.amount), inMan(profitOf(shortage.state.balances))] : ['足りる', inMan(lowestCash!.amount), ...lowestCash!.months];
};

describe('代金が入る月（BIZ-13・15、AD-31）', () => {
  it('予定の月は、納品した月から数える。遅れる代金だけが、遅れの月数の分、後になる', () => {
    const conditions = company({ developmentMonths: 4, receiptLag: 1, delay: { deal: 3, months: 2 } });
    expect([2, 3, 4].map((deal) => [dueMonthOf(conditions, deal), receiptMonthOf(conditions, deal)])).toEqual([[6, 6], [7, 9], [8, 8]]);
    expect([1, 12].map((deal) => receiptMonthOf(company(), deal))).toEqual([3, 14]);
  });

  it('いちばん遅く入るのは、22 か月目。36 か月の中で、必ず入る（設計書 8.4）', () => {
    const run = runOf({ developmentMonths: 6, delay: { deal: 12, months: 3 } });
    const late = run.records.filter(({ deal, kind }) => deal === 12 && ['order', 'deliver', 'late', 'receive', 'receive-late'].includes(kind));
    expect(late.map(({ month, kind, amount }) => [month, kind, inMan(amount)])).toEqual([[12, 'order', 100], [17, 'deliver', 100], [19, 'late', 100], [22, 'receive-late', 100]]);
  });

  it('前金は遅れない。遅れるのは、残りだけ（BIZ-13・12）', () => {
    const run = runOf({ advanceRate: 30, delay: { deal: 1, months: 1 } });
    const first = run.records.filter(({ deal }) => deal === 1).map(({ month, kind, amount }) => [month, kind, inMan(amount)]);
    expect(first).toEqual([[1, 'order', 100], [1, 'advance', 30], [1, 'deliver', 100], [1, 'pay-cost', 80], [3, 'late', 70], [4, 'receive-late', 70]]);
  });
});

describe('「1 か月目の代金の遅れ」（要件 7.1、設計書 8.5 の表）', () => {
  it('3 か月目からの記録 7〜16 の値が、すべて合う', () => {
    const rows = FIRST.records.slice(7, 17).map(({ month, kind, amount, deal, state: { balances, receivables } }) => [
      month,
      kind,
      deal,
      ...[amount, balances.cash, balances.receivable, balances.payable, profitOf(balances)].map(inMan),
      receivables.map((lot) => lot.deal).join('、'),
    ]);
    expect(rows).toEqual([
      [3, 'order', 3, 100, 40, 200, 0, 40, '1、2'],
      [3, 'deliver', 3, 100, 40, 300, 80, 60, '1、2、3'],
      [3, 'late', 1, 100, 40, 300, 80, 60, '1、2、3'],
      [3, 'shortage', 3, 40, 40, 300, 80, 60, '1、2、3'],
      [3, 'top-up', null, 40, 80, 300, 80, 60, '1、2、3'],
      [3, 'pay-cost', 3, 80, 0, 300, 0, 60, '1、2、3'],
      [4, 'order', 4, 100, 0, 300, 0, 60, '1、2、3'],
      [4, 'deliver', 4, 100, 0, 400, 80, 80, '1、2、3、4'],
      [4, 'receive-late', 1, 100, 100, 300, 80, 80, '2、3、4'],
      [4, 'receive', 2, 100, 200, 200, 80, 80, '3、4'],
    ]);
  });

  it('月末の現金は 120、40。3 か月目に 40 不足し、そのとき利益の累計 60、売掛金 300、すき間 220。記録は 146 件', () => {
    expect(monthEndsOf(FIRST).slice(0, 2).map(({ cash }) => inMan(cash))).toEqual([120, 40]);
    expect([FIRST.records.length, FIRST.firstShortage]).toEqual([146, 10]);
    expect(FIRST.records[10]).toMatchObject({ month: 3, shortage: { payment: 'pay-cost', due: 80 * MAN, cash: 40 * MAN, short: 40 * MAN } });
    const { balances } = FIRST.records[10]!.state;
    expect([profitOf(balances), balances.receivable, gapOf(FIRST.records[10]!.state).gap].map(inMan)).toEqual([60, 300, 220]);
  });

  it('遅れが 2・3 か月でも、同じ月に同じ額が足りない。初めの元手が 240 なら足り、239 なら足りない', () => {
    expect([1, 2, 3].map((months) => endingOf(runOf({ delay: { deal: 1, months } })))).toEqual([[3, 40, 60], [3, 40, 60], [3, 40, 60]]);
    expect([240, 239].map((capital) => runOf({ capital: capital * MAN, delay: { deal: 1, months: 1 } }).firstShortage === null)).toEqual([true, false]);
  });

  it('ほかの条件を変えて、足りるようになるもの（要件 7.2、設計書 8.9）。前金 10% では、まだ 10 足りない', () => {
    const ending = (changes: Partial<Conditions>): readonly (number | string)[] => endingOf(runOf({ ...changes, delay: { deal: 1, months: 1 } }));
    expect([{ advanceRate: 10 }, { advanceRate: 20 }, { paymentLag: 1 }, { receiptLag: 1 }].map((changes) => ending(changes).slice(0, 2))).toEqual([[3, 10], ['足りる', 20], ['足りる', 40], ['足りる', 40]]);
  });
});

describe('「6 か月目の代金の遅れ」（要件 7.1）', () => {
  it('足りる。最少は、横ばいの会社と同じ、2 か月目の 40。8 か月目の月末は 60（横ばいは 160）、9 か月目は 180（横ばいも 180）。記録は 144 件', () => {
    expect([endingOf(SIXTH), endingOf(FLAT)]).toEqual([['足りる', 40, 2], ['足りる', 40, 2]]);
    const ends = [SIXTH, FLAT].map((run) => monthEndsOf(run).slice(6, 9).map(({ cash }) => inMan(cash)));
    expect(ends).toEqual([[140, 60, 180], [140, 160, 180]]);
    expect([SIXTH.records.length, SIXTH.firstShortage]).toEqual([144, null]);
  });

  it('伸びの上限は 4', () => {
    expect(growthLimit(SIXTH.conditions)).toEqual({ kind: 'limit', growth: 4 * MAN, isShortAbove: true });
  });

  it('同じ遅れでも、そのときの現金で結末が変わる。「伸びの上限」の会社では、8 か月目に 188 不足する。利益の累計は 272（EXP-08）', () => {
    expect(endingOf(runOf({ growth: 20 * MAN, delay: { deal: 6, months: 1 } }))).toEqual([8, 188, 272]);
    expect(runOf({ growth: 20 * MAN }).firstShortage).toBeNull();
  });
});

describe('横ばいの会社の、遅れる代金だけを変えた 36 通り（要件 7.1、TST-08）', () => {
  it('1 か月目は 3 か月目に 40、2 か月目は 4 か月目に 20 足りない。3 か月目から後は足りる。遅れの月数では変わらない', () => {
    const late = [[3, 40, 60], [4, 20, 80], ['足りる', 0, 5], ['足りる', 20, 6], ['足りる', 40, 2, 7], ...Array.from({ length: 7 }, () => ['足りる', 40, 2])];
    for (const months of [1, 2, 3]) expect(Array.from({ length: 12 }, (_, index) => endingOf(runOf({ delay: { deal: index + 1, months } }))), `${months} か月遅れ`).toEqual(late);
  });

  it('12 か月目の代金が遅れるときの、伸びの上限は 10', () => {
    expect(growthLimit(company({ delay: { deal: 12, months: 1 } }))).toMatchObject({ kind: 'limit', growth: 10 * MAN });
  });
});

it('「伸びる会社」で 1 か月目の代金が遅れると、続けるのに足す元手は、1・2・3 か月の遅れで 112・134・150。遅れが無ければ 64（BIZ-06）', () => {
  const totalOf = (delay: Conditions['delay']): number => inMan(runOf({ growth: 30 * MAN, delay }).records.at(-1)!.state.topUps);
  expect([null, ...[1, 2, 3].map((months) => ({ deal: 1, months }))].map(totalOf)).toEqual([64, 112, 134, 150]);
});

describe('3 つの表（ACC-03、設計書 8.7）', () => {
  it('入金の遅れの前後で、どの表も同じ。遅れた入金は、次の月の、営業の「入金」に入る', () => {
    expect(statementsAt(FIRST, 9)).toEqual(statementsAt(FIRST, 8));
    expect(inMan(statementsAt(FIRST, 9).cashFlow.total.operating.receipts)).toBe(0);
    // 4 か月目: 遅れた 1 か月目の代金と、予定どおりの 2 か月目の代金
    expect([15, 16].map((position) => inMan(statementsAt(FIRST, position).cashFlow.month.operating.receipts))).toEqual([100, 200]);
  });
});
