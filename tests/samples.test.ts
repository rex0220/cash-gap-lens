import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, monthEndsOf, outcomeOf, parseConditions } from '../src/engine';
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

describe('7 つの実験の条件（要件 7.1、設計書 3.8）', () => {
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
  ];

  it('中身・並び・「前」が、表のとおり（EXP-02・03）', () => {
    expect(EXPERIMENTS).toEqual(EXPECTED.map(([id, before, changes]) => ({ id, before, conditions: company(changes) })));
  });

  it('並びから借入の中まで凍結してあり、書き換えて次の結果を変えられない（ENG-03）', () => {
    expect(EXPERIMENTS.some(({ conditions }) => conditions.loan !== null)).toBe(true);
    const values = [EXPERIMENTS, ...EXPERIMENTS.flatMap((experiment) => [experiment, experiment.conditions, experiment.conditions.loan])];
    expect(values.filter((value) => !Object.isFrozen(value))).toEqual([]); // null は、凍結済みとみなされる
  });

  it.each(EXPERIMENTS)('$id は、条件の検査を通る（DEF-01）', ({ conditions }) => {
    expect(parseConditions(conditions)).toEqual({ ok: true, conditions });
  });
});

describe('7 つの実験の結末（要件 7.1 の数値、TST-02）', () => {
  // 期待する値は、要件の表から直に書く。単位は万円
  it.each<[ExperimentId, lowest: number, months: number[], records: number]>([
    ['flat-1', 40, [2], 143],
    ['limit-1', 0, [5, 6], 143],
    ['early-receipt-1', 116, [2], 144],
    ['advance-1', 71, [4], 179],
    ['late-payment-1', 116, [3], 142],
    ['loan-1', 6, [12], 145],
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

  it('late-payment-1 では、すき間が取引先（買掛金）へ移っている（EXP-01）', () => {
    // 伸びる会社が止まる 3 か月目の月末: 売掛金は同じ 290 で、原価 128 をまだ払っていない
    const end = monthEndsOf(createRun(conditionsOf('late-payment-1')))[2];
    const { balances } = createRun(conditionsOf('late-payment-1')).records[end?.position ?? 0]?.state ?? {};
    expect([balances?.receivable, balances?.payable, balances?.cash]).toEqual([290 * MAN, 128 * MAN, 116 * MAN]);
  });
});
