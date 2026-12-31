import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, dealOf, deliveryOf, monthEndsOf, orderOf, outcomeOf, type Run, statementsAt } from '../src/engine';
import { faultsOf } from './faults';
import { company, endsWith, MAN, profitOf } from './helpers';

// 開発が何か月もかかる会社の計算（設計書 6.4・6.5、BIZ-08〜12、ACC-05、TST-06）

const DEVELOPMENTS = [1, 2, 3, 4, 5, 6] as const;
const runOf = (changes: Partial<Conditions> = {}): Run => createRun(company(changes));
/** 「開発が長い会社」と「長い開発で前金をもらう」（要件 7.1）。画面に出すまでは、条件を直に書く */
const [LONG, LONG_ADVANCE] = [runOf({ developmentMonths: 4 }), runOf({ developmentMonths: 4, advanceRate: 30 })];
const inMan = (yen: number): number => yen / MAN;

describe('注文 1 件の額（BIZ-03・04・09、AD-26）', () => {
  it('原価 80 を 3 か月に分けると、26.66、26.66、26.68。残りは、納品する月に足す', () => {
    expect(dealOf(company({ developmentMonths: 3 }), 1)).toEqual({ sales: 100 * MAN, advance: 0, cost: 80 * MAN, costs: [266_600, 266_600, 266_800] });
  });

  it('額は、受けた月で決まる。開発が 1 か月なら、原価は分けない', () => {
    expect(dealOf(company({ growth: 30 * MAN, advanceRate: 30, developmentMonths: 4 }), 3)).toEqual({ sales: 160 * MAN, advance: 48 * MAN, cost: 128 * MAN, costs: [32, 32, 32, 32].map((man) => man * MAN) });
    expect(dealOf(company({ growth: 30 * MAN }), 3).costs).toEqual([128 * MAN]);
  });

  it.each(DEVELOPMENTS)('開発 %d か月の範囲の端で、36 件の全部の原価が、足すと元の額になる。どの月の分も 0 より大きい 100 円の倍数で、終わりの月が、いちばん多い', (months) => {
    const wrong = endsWith(months).flatMap((conditions) =>
      Array.from({ length: 36 }, (_, index) => [index + 1, dealOf(conditions, index + 1)] as const).filter(([month, { sales, cost, costs }]) => {
        const own = ((conditions.firstSales + conditions.growth * (month - 1)) * conditions.costRate) / 100;
        const [last = 0, ...rest] = [...costs].reverse();
        const isEven = rest.every((each) => each === rest[0] && each <= last);
        return !(costs.length === months && cost === own && cost < sales && costs.reduce((sum, each) => sum + each, 0) === own && isEven && last - (rest[0] ?? last) < 100 * months && costs.every((each) => each > 0 && each % 100 === 0));
      }),
    );
    expect(wrong).toEqual([]);
  });
});

describe('「開発が長い会社」（要件 7.1、設計書 6.5 の表）', () => {
  it('4 か月目からの記録 10〜17 の値が、すべて合う', () => {
    const lots = (list: readonly { readonly deal: number; readonly amount: number }[]): string => list.map(({ deal, amount }) => `${deal}: ${inMan(amount)}`).join('、');
    const rows = LONG.records.slice(10, 18).map(({ month, kind, amount, deal, state: { balances, works } }) => [
      month,
      kind,
      deal,
      ...[amount, balances.cash, balances.receivable, balances.workInProgress, balances.payable, profitOf(balances)].map(inMan),
      lots(works),
    ]);
    expect(rows).toEqual([
      [4, 'order', 4, 100, 80, 0, 120, 0, 0, '1: 60、2: 40、3: 20'],
      [4, 'work', null, 80, 80, 0, 200, 80, 0, '1: 80、2: 60、3: 40、4: 20'],
      [4, 'deliver', 1, 100, 80, 100, 120, 80, 20, '2: 60、3: 40、4: 20'],
      [4, 'pay-cost', null, 80, 0, 100, 120, 0, 20, '2: 60、3: 40、4: 20'],
      [5, 'order', 5, 100, 0, 100, 120, 0, 20, '2: 60、3: 40、4: 20'],
      [5, 'work', null, 80, 0, 100, 200, 80, 20, '2: 80、3: 60、4: 40、5: 20'],
      [5, 'deliver', 2, 100, 0, 200, 120, 80, 40, '3: 60、4: 40、5: 20'],
      [5, 'shortage', null, 80, 0, 200, 120, 80, 40, '3: 60、4: 40、5: 20'],
    ]);
  });

  it('月末の現金は 180、140、80、0。5 か月目に 80 不足する。記録は 175 件。初めの元手が 280 なら足りる', () => {
    expect(monthEndsOf(LONG).slice(0, 4).map(({ cash }) => inMan(cash))).toEqual([180, 140, 80, 0]);
    expect([LONG.records.length, LONG.firstShortage]).toEqual([175, 17]);
    expect(LONG.records[17]?.shortage).toEqual({ payment: 'pay-cost', due: 80 * MAN, cash: 0, short: 80 * MAN });
    expect([280, 279].map((capital) => runOf({ capital: capital * MAN, developmentMonths: 4 }).firstShortage === null)).toEqual([true, false]);
  });

  it('不足のときの貸借対照表に、仕掛品 120 が出る（ACC-02・03）', () => {
    const { assets, liabilities, equity } = statementsAt(LONG, 17).balanceSheet;
    expect([assets, liabilities, equity].map((part) => Object.fromEntries(Object.entries(part).map(([key, yen]) => [key, inMan(yen)])))).toEqual([
      { cash: 0, receivable: 200, workInProgress: 120, total: 320 },
      { payable: 80, advances: 0, loan: 0, total: 80 },
      { capital: 200, profit: 40, total: 240 },
    ]);
  });

  it('不足の原因になった、作りかけの注文と、まだ入金されていない売上から、それぞれの記録が分かる（UI-16、STP-04）', () => {
    const { works, receivables } = LONG.records[17]!.state;
    expect(works.map(({ deal }) => LONG.records[orderOf(LONG, deal)])).toMatchObject([3, 4, 5].map((month) => ({ kind: 'order', month, deal: month })));
    expect(receivables.map(({ deal }) => LONG.records[deliveryOf(LONG, deal)])).toMatchObject([1, 2].map((deal) => ({ kind: 'deliver', month: deal + 3, deal })));
  });

  it('36 か月の中で納品しない注文は、作りかけのまま残る。納品の記録を探すと、例外になる', () => {
    const { works } = LONG.records.at(-1)!.state;
    expect(works.map(({ deal, amount }) => [deal, inMan(amount)])).toEqual([[34, 60], [35, 40], [36, 20]]);
    expect(deliveryOf(LONG, 33)).toBeLessThan(LONG.records.length);
    expect(() => deliveryOf(LONG, 34)).toThrow(RangeError);
    for (const deal of [0, 37, 1.5]) expect(() => orderOf(LONG, deal)).toThrow(RangeError);
  });

  it('横ばいの会社の、開発の月数だけを変えた結末（要件 7.1）', () => {
    const ending = (developmentMonths: number): unknown => {
      const { shortage, lowestCash } = outcomeOf(runOf({ developmentMonths }));
      return shortage ? [shortage.month, inMan(shortage.amount)] : ['足りる', lowestCash?.months, inMan(lowestCash!.amount)];
    };
    expect(DEVELOPMENTS.map(ending)).toEqual([['足りる', [2], 40], ['足りる', [3], 0], [4, 39.98], [5, 80], [5, 40], [6, 79.95]]);
  });
});

it('「長い開発で前金をもらう」は不足しない。最少は 5 か月目の 70。記録は 209 件（要件 7.1）', () => {
  expect(outcomeOf(LONG_ADVANCE)).toEqual({ shortage: null, lowestCash: { amount: 70 * MAN, months: [5] } });
  expect(LONG_ADVANCE.records).toHaveLength(209);
  // 前金は、受けた月に 1 度だけ入る。納品するまでは、前受金のまま（BIZ-12）
  expect(LONG_ADVANCE.records.slice(1, 3).map(({ kind, state: { balances } }) => [kind, inMan(balances.advances)])).toEqual([['order', 0], ['advance', 30]]);
  expect(monthEndsOf(LONG_ADVANCE).slice(0, 5).map(({ position }) => inMan(LONG_ADVANCE.records[position]!.state.balances.advances))).toEqual([30, 60, 90, 90, 90]);
});

/**
 * 注文ごと・月ごとの内訳と、納品・入金の月の誤りを探す（ACC-04・05、BIZ-08・09・11、TST-06）。
 * 求める値は、いま何か月目の、どの取引まで進んだかと、条件だけから、累計の式で出す（設計書 6.5）
 */
function lotFaultsOf({ conditions, records }: Run): string[] {
  const { firstSales, growth, costRate, advanceRate, receiptLag, paymentLag, developmentMonths: d } = conditions;
  const salesOf = (deal: number): number => firstSales + growth * (deal - 1);
  /** `deal` の、`n` か月ぶんの原価の累計 */
  const spent = (deal: number, n: number): number => {
    const cost = (salesOf(deal) * costRate) / 100;
    return n < d ? n * (Math.floor(cost / (100 * d)) * 100) : cost;
  };
  const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => from + index);

  const faults: string[] = [];
  // 終わった所まで: 原価が出た月、納品した注文、入金された注文、原価を払った月
  let [spentMonth, delivered, received, paidMonth] = [0, 0, 0, 0];
  for (const { position, month, kind, amount, deal, state } of records) {
    if (kind === 'work' || (kind === 'deliver' && d === 1)) spentMonth = month;
    if (kind === 'deliver') delivered = month - d + 1;
    if (kind === 'receive') received = month - d + 1 - receiptLag;
    if (kind === 'pay-cost') paidMonth = month - paymentLag;
    const rest = (each: number): number => salesOf(each) - (salesOf(each) * advanceRate) / 100;
    const dues = (from: number, to: number): { readonly deal: number; readonly month: number; readonly amount: number }[] => range(from, to).flatMap((cost) => range(Math.max(1, cost - d + 1), cost).map((each) => ({ deal: each, month: cost, amount: spent(each, cost - each + 1) - spent(each, cost - each) })));
    const expected = {
      作りかけ: d === 1 ? [] : range(delivered + 1 > 1 ? delivered + 1 : 1, spentMonth).map((each) => `${each}: ${spent(each, spentMonth - each + 1)}`),
      未払い: dues(paidMonth + 1, spentMonth).map((lot) => `${lot.deal}/${lot.month}: ${lot.amount}`),
      未入金: range(received + 1 > 1 ? received + 1 : 1, delivered).map((each) => `${each}: ${rest(each)}`),
    };
    const actual = {
      作りかけ: state.works.map((lot) => `${lot.deal}: ${lot.amount}`),
      未払い: state.payables.map((lot) => `${lot.deal}/${lot.month}: ${lot.amount}`),
      未入金: state.receivables.map((lot) => `${lot.deal}: ${lot.amount}`),
    };
    for (const name of ['作りかけ', '未払い', '未入金'] as const) if (actual[name].join() !== expected[name].join()) faults.push(`${position} ${kind}: ${name}`);
    if ((kind === 'deliver' && (deal !== delivered || amount !== salesOf(delivered))) || (kind === 'receive' && (deal !== received || amount !== rest(received)))) faults.push(`${position} ${kind}: 何か月目の注文か`);
    if ((kind === 'work' || kind === 'pay-cost') && deal !== (d === 1 ? paidMonth : null)) faults.push(`${position} ${kind}: まとめた取引の注文`);
    // まとめた取引の額は、この月に出た分、いま払う月の分の合計。内訳だけを見ると、記録の額の誤りを見逃す（2C-01）
    if ((kind === 'work' || kind === 'pay-cost') && amount !== dues(kind === 'work' ? month : paidMonth, kind === 'work' ? month : paidMonth).reduce((sum, lot) => sum + lot.amount, 0)) faults.push(`${position} ${kind}: まとめた取引の額`);
  }
  // 毎月、起きるはずの取引が、ちょうど 1 件ずつある
  const count = (kind: string): number => records.filter((record) => record.kind === kind).length;
  const wanted = [36, d === 1 ? 0 : 36, 37 - d, Math.max(0, 37 - d - receiptLag), 36 - paymentLag];
  if (['order', 'work', 'deliver', 'receive', 'pay-cost'].map(count).join() !== wanted.join()) faults.push('取引の件数');
  return faults;
}

describe.each(DEVELOPMENTS)('範囲の端 672 通りの、開発 %d か月（TST-06）', (months) => {
  const runs = endsWith(months).map((conditions) => createRun(conditions));
  const listed = (find: (run: Run) => string[]): string[] => runs.flatMap((run) => find(run).slice(0, 3).map((fault) => `${JSON.stringify(run.conditions)} ${fault}`));

  it('どの記録の後でも、貸借・ACC-02・内訳の合計が合い、現金がマイナスにならず、端数が出ない（ENG-01〜04、ACC-01・02・05）', () => {
    expect(listed(faultsOf)).toEqual([]);
  });

  it('どの注文の、どの月の原価か、どの注文の代金かまで、別に求めた額と同じ（ACC-04・05、BIZ-08〜11）', () => {
    expect(listed(lotFaultsOf)).toEqual([]);
  });

  it('利益は、初めの納品より前の月は 0、そのあとの月は、いつもプラス（DEF-02）', () => {
    const wrong = runs.filter((run) => monthEndsOf(run).some(({ month, profit }, index, ends) => Math.sign(profit - (ends[index - 1]?.profit ?? 0)) !== (month < months ? 0 : 1)));
    expect(wrong).toEqual([]);
  });

  it('記録は、291 件を超えない（STP-06）', () => {
    expect(Math.max(...runs.map(({ records }) => records.length))).toBeLessThanOrEqual(291);
  });
});

it('記録がいちばん多くなる会社は 289 件（STP-06、設計書の付録 E.1）', () => {
  const run = runOf({ capital: 0, growth: 50 * MAN, costRate: 95, advanceRate: 10, developmentMonths: 2, loan: { amount: MAN, borrowMonth: 1, repayMonth: 36 } });
  expect(run.records).toHaveLength(289);
  expect([...faultsOf(run), ...lotFaultsOf(run)]).toEqual([]);
});

describe('誤りを見つける道具の確かめ（TST-06）', () => {
  it('合計は同じで、注文か、出た月だけを取り違えた内訳を見つける', () => {
    const swap = (change: (state: Run['records'][number]['state']) => object): Run => ({ ...LONG, records: LONG.records.map((record) => (record.position === 12 ? { ...record, state: { ...record.state, ...change(record.state) } } : record)) });
    const works = swap((state) => ({ works: state.works.map((lot, index) => ({ ...lot, amount: state.works.at(-1 - index)!.amount })) }));
    const months = swap((state) => ({ payables: state.payables.map((lot) => ({ ...lot, month: lot.month - 1 })) }));
    expect([LONG, works, months].map((run) => [faultsOf(run), lotFaultsOf(run)])).toEqual([[[], []], [[], ['12 deliver: 作りかけ']], [[], ['12 deliver: 未払い']]]);
  });

  it('残高も内訳も正しいまま、まとめた取引の記録の額だけを誤ったものを見つける（2C-01）', () => {
    // 36 か月目に出て、37 か月目に払う原価。払う記録が無いので、出た記録の額を比べる相手が、ほかに無い
    const late = runOf({ developmentMonths: 4, paymentLag: 1 });
    const wrongAt = (run: Run, kind: 'work' | 'pay-cost', month: number): string[] => lotFaultsOf({ ...run, records: run.records.map((record) => (record.kind === kind && record.month === month ? { ...record, amount: 0 } : record)) }).map((fault) => fault.replace(/^\d+ /, ''));
    expect([wrongAt(late, 'work', 36), wrongAt(late, 'work', 1), wrongAt(late, 'pay-cost', 36), wrongAt(runOf(), 'pay-cost', 20)]).toEqual([['work: まとめた取引の額'], ['work: まとめた取引の額'], ['pay-cost: まとめた取引の額'], ['pay-cost: まとめた取引の額']]);
  });
});
