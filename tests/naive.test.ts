import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, monthEndsOf } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { company, ENDS, endsWith, MAN } from './helpers';
import { naive, type Naive } from './naive';

/** エンジンの記録から、別に書いた計算と同じ形の値を取り出す */
function fromEngine(conditions: Conditions): Naive {
  const run = createRun(conditions);
  return {
    monthEndCash: monthEndsOf(run).map(({ cash }) => cash),
    shortages: run.records.flatMap(({ month, shortage }) => (shortage ? [{ month, payment: shortage.payment, short: shortage.short }] : [])),
    topUps: run.records.at(-1)?.state.topUps ?? Number.NaN,
  };
}
const differing = (all: readonly Conditions[]): Conditions[] => all.filter((conditions) => JSON.stringify(fromEngine(conditions)) !== JSON.stringify(naive(conditions)));

describe('仕訳を使わない、別に書いた計算と同じ（TST-03）', () => {
  it('別に書いた計算が、手で計算した値と合う', () => {
    expect(naive(company()).monthEndCash.slice(0, 4)).toEqual([120, 40, 60, 80].map((man) => man * MAN));
    expect(naive(company({ growth: 30 * MAN })).shortages[0]).toEqual({ month: 3, payment: 'pay-cost', short: 12 * MAN });
    // 開発が何か月もかかる会社（要件 7.1・EXP-05）。3 か月では、毎月の原価が 26.66、26.66、26.68
    expect(naive(company({ developmentMonths: 4 })).monthEndCash.slice(0, 4)).toEqual([180, 140, 80, 0].map((man) => man * MAN));
    expect(naive(company({ developmentMonths: 3 })).shortages[0]).toEqual({ month: 4, payment: 'pay-cost', short: 399_800 });
  });

  it.each(EXPERIMENTS)('実験 $id の、月末の現金・不足・足した合計', ({ conditions }) => {
    expect(fromEngine(conditions)).toEqual(naive(conditions));
  });

  it('範囲の端の、すべての組み合わせ', () => {
    expect(differing(ENDS)).toEqual([]);
  });

  it.each([2, 3, 4, 5, 6])('開発が %d か月の、範囲の端の、すべての組み合わせ', (developmentMonths) => {
    expect(differing(endsWith(developmentMonths))).toEqual([]);
  });

  it.each([2, 3, 4, 5, 6])('開発が %d か月で、伸びと原価の割合の端数と、入金・支払いの時期、前金の割合の、すべての組み合わせ', (developmentMonths) => {
    const all = [0, 7, 13, 30, 41].flatMap((growth) =>
      [53, 80, 91].flatMap((costRate) => [0, 1, 2].flatMap((receiptLag) => [0, 1].flatMap((paymentLag) => [0, 10, 30, 50].map((advanceRate) => company({ growth: growth * MAN, costRate, receiptLag, paymentLag, advanceRate, developmentMonths }))))),
    );
    expect(all).toHaveLength(360);
    expect(differing(all)).toEqual([]);
  });

  it('標準の会社で、伸び 0〜50 万円と、入金・支払いの時期、前金の割合の、すべての組み合わせ', () => {
    const all = Array.from({ length: 51 }, (_, growth) => growth * MAN).flatMap((growth) =>
      [0, 1, 2].flatMap((receiptLag) => [0, 1].flatMap((paymentLag) => [0, 10, 20, 30, 40, 50].map((advanceRate) => company({ growth, receiptLag, paymentLag, advanceRate })))),
    );
    expect(all).toHaveLength(1836);
    expect(differing(all)).toEqual([]);
  });
});
