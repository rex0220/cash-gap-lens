import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, growthLimit, monthEndsOf, outcomeOf, parseConditions } from '../src/engine';
import { EXPERIMENTS, type ExperimentId } from '../src/samples';
import { company, MAN, profitOf } from './helpers';

const conditionsOf = (id: ExperimentId): Conditions => {
  const found = EXPERIMENTS.find((experiment) => experiment.id === id);
  if (!found) throw new Error(`実験がありません: ${id}`);
  return found.conditions;
};
/** 不足（月、支払い、払う額、足りない額、そのときの利益の累計と売掛金）。単位は万円 */
const shortageOf = (conditions: Conditions): unknown[] | null => {
  const { shortage: record } = outcomeOf(createRun(conditions));
  if (!record?.shortage) return null;
  const { balances } = record.state;
  return [record.month, record.shortage.payment, ...[record.shortage.due, record.shortage.short, profitOf(balances), balances.receivable].map((yen) => yen / MAN)];
};

describe('実験の条件（要件 7.1、設計書 3.8・6.3・8.3）', () => {
  const growth = 30 * MAN;
  // 標準と違う値だけを書く。ここが落ちるのは、公開した後の実験の中身を変えたとき（SHR-01）
  const EXPECTED: [ExperimentId, before: ExperimentId | null, changes: Partial<Conditions>][] = [
    ['flat-1', null, {}],
    ['growing-1', 'flat-1', { growth }],
    ['limit-1', null, { growth: 20 * MAN }],
    ['early-receipt-1', 'growing-1', { growth, receiptLag: 1 }],
    ['advance-1', 'growing-1', { growth, advanceRate: 30 }],
    ['late-payment-1', 'growing-1', { growth, paymentLag: 1 }],
    ['loan-1', 'growing-1', { growth, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 } }],
    ['long-1', 'flat-1', { developmentMonths: 4 }],
    ['long-advance-1', 'long-1', { developmentMonths: 4, advanceRate: 30 }],
    ['delay-first-1', 'flat-1', { delay: { deal: 1, months: 1 } }],
    ['delay-sixth-1', 'flat-1', { delay: { deal: 6, months: 1 } }],
  ];

  it('中身・並び・「前」が、表のとおり（EXP-02・03）', () => {
    const expected = EXPECTED.map(([id, before, changes]) => ({ id, before, conditions: company(changes) }));
    expect(EXPERIMENTS).toEqual(expected);
    // どの実験かは、項目の並ぶ順まで含めて比べる（AD-19、設計書 6.3）
    expect(JSON.stringify(EXPERIMENTS)).toBe(JSON.stringify(expected));
  });

  it('並びから、遅れと借入の中まで凍結してあり、書き換えて次の結果を変えられない（ENG-03）', () => {
    expect((['loan', 'delay'] as const).map((key) => EXPERIMENTS.some(({ conditions }) => conditions[key] !== null))).toEqual([true, true]);
    const values = [EXPERIMENTS, ...EXPERIMENTS.flatMap((experiment) => [experiment, experiment.conditions, experiment.conditions.delay, experiment.conditions.loan])];
    expect(values.filter((value) => !Object.isFrozen(value))).toEqual([]); // null は、凍結済みとみなされる
  });

  it.each(EXPERIMENTS)('$id は、条件の検査を通る（DEF-01）', ({ conditions }) => {
    expect(parseConditions(conditions)).toEqual({ ok: true, conditions });
  });
});

describe('実験の結末（要件 7.1 の数値、TST-02）', () => {
  // 期待する値は、要件の表から直に書く。単位は万円
  it.each<[ExperimentId, lowest: number, months: number[], records: number]>([
    ['flat-1', 40, [2], 143],
    ['limit-1', 0, [5, 6], 143],
    ['early-receipt-1', 116, [2], 144],
    ['advance-1', 71, [4], 179],
    ['late-payment-1', 116, [3], 142],
    ['loan-1', 6, [12], 145],
    ['long-advance-1', 70, [5], 209],
    ['delay-sixth-1', 40, [2], 144],
  ])('%s は不足しない。最少の現金は %d 万円（%j か月目）', (id, lowest, months, records) => {
    const run = createRun(conditionsOf(id));
    expect(outcomeOf(run)).toEqual({ shortage: null, lowestCash: { amount: lowest * MAN, months } });
    expect(run.records).toHaveLength(records);
  });

  it('flat-1（横ばいの会社）の月末の現金は、120、40、60、80……と動く', () => {
    const cash = monthEndsOf(createRun(conditionsOf('flat-1'))).map((end) => end.cash / MAN);
    expect(cash.slice(0, 4)).toEqual([120, 40, 60, 80]);
    expect(cash.slice(1)).toEqual(Array.from({ length: 35 }, (_, index) => 40 + 20 * index));
  });

  it('growing-1（伸びる会社）は、3 か月目の原価 128 の支払いで 12 不足。利益の累計 78、売掛金 290', () => {
    expect(shortageOf(conditionsOf('growing-1'))).toEqual([3, 'pay-cost', 128, 12, 78, 290]);
    expect(createRun(conditionsOf('growing-1')).records).toHaveLength(153);
  });

  it('growing-1 で不足を足して続けると、合計は 64。8 か月目からは足さずに済む', () => {
    const { records } = createRun(conditionsOf('growing-1'));
    expect((records.at(-1)?.state.topUps ?? 0) / MAN).toBe(64);
    expect(Math.max(...records.filter(({ kind }) => kind === 'top-up').map(({ month }) => month))).toBe(7);
  });

  it('伸び 21 では、5 か月目に 5 不足', () => {
    expect(shortageOf({ ...conditionsOf('limit-1'), growth: 21 * MAN })?.slice(0, 4)).toEqual([5, 'pay-cost', 147.2, 5]);
  });

  it('loan-1 で、11 か月目に返すと、返済に 20 不足', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 11 };
    expect(shortageOf({ ...conditionsOf('loan-1'), loan })?.slice(0, 4)).toEqual([11, 'repay', 100, 20]);
  });

  it('long-1（開発が長い会社）は、5 か月目の原価 80 の支払いで 80 不足。利益の累計 40、売掛金 200、作りかけ 120。月末の現金は 180、140、80、0', () => {
    const run = createRun(conditionsOf('long-1'));
    expect(shortageOf(conditionsOf('long-1'))).toEqual([5, 'pay-cost', 80, 80, 40, 200]);
    expect([run.records.length, run.records[run.firstShortage!]!.state.balances.workInProgress / MAN]).toEqual([175, 120]);
    expect(monthEndsOf(run).slice(0, 4).map((end) => end.cash / MAN)).toEqual([180, 140, 80, 0]);
  });

  it('delay-first-1（1 か月目の代金の遅れ）は、3 か月目の原価 80 の支払いで 40 不足。利益の累計 60、売掛金 300。月末の現金は 120、40', () => {
    const run = createRun(conditionsOf('delay-first-1'));
    expect(shortageOf(conditionsOf('delay-first-1'))).toEqual([3, 'pay-cost', 80, 40, 60, 300]);
    expect(run.records).toHaveLength(146);
    expect(monthEndsOf(run).slice(0, 2).map((end) => end.cash / MAN)).toEqual([120, 40]);
  });

  it('delay-sixth-1（6 か月目の代金の遅れ）の月末の現金は、8 か月目だけ、横ばいの会社より 100 少ない 60。伸びの上限は 4', () => {
    const [flat, late] = (['flat-1', 'delay-sixth-1'] as const).map((id) => monthEndsOf(createRun(conditionsOf(id))).map((end) => end.cash / MAN)) as [number[], number[]];
    expect([flat[7], late[7], late[8]]).toEqual([160, 60, 180]);
    expect(late.map((cash, index) => cash - flat[index]!)).toEqual(Array.from({ length: 36 }, (_, index) => (index === 7 ? -100 : 0)));
    expect(growthLimit(conditionsOf('delay-sixth-1'))).toMatchObject({ kind: 'limit', growth: 4 * MAN });
  });

  it('long-1 は、初めの元手が 280 なら足りる。long-advance-1 の伸びの上限は 30', () => {
    expect([280, 279].map((capital) => shortageOf({ ...conditionsOf('long-1'), capital: capital * MAN }) === null)).toEqual([true, false]);
    expect([growthLimit(conditionsOf('long-1')).kind, growthLimit(conditionsOf('long-advance-1'))]).toMatchObject(['short-at-zero', { kind: 'limit', growth: 30 * MAN }]);
  });

  it('late-payment-1 では、すき間が取引先（買掛金）へ移っている（EXP-01）', () => {
    // 伸びる会社が止まる 3 か月目の月末: 売掛金は同じ 290 で、原価 128 をまだ払っていない
    const end = monthEndsOf(createRun(conditionsOf('late-payment-1')))[2];
    const { balances } = createRun(conditionsOf('late-payment-1')).records[end?.position ?? 0]?.state ?? {};
    expect([balances?.receivable, balances?.payable, balances?.cash]).toEqual([290 * MAN, 128 * MAN, 116 * MAN]);
  });
});
