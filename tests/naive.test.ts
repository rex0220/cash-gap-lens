import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, monthEndsOf } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { company, ENDS, MAN } from './helpers';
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
  });

  it.each(EXPERIMENTS)('実験 $id の、月末の現金・不足・足した合計', ({ conditions }) => {
    expect(fromEngine(conditions)).toEqual(naive(conditions));
  });

  it('範囲の端の、すべての組み合わせ', () => {
    expect(differing(ENDS)).toEqual([]);
  });

  it('標準の会社で、伸び 0〜50 万円と、入金・支払いの時期、前金の割合の、すべての組み合わせ', () => {
    const all = Array.from({ length: 51 }, (_, growth) => growth * MAN).flatMap((growth) =>
      [0, 1, 2].flatMap((receiptLag) => [0, 1].flatMap((paymentLag) => [0, 10, 20, 30, 40, 50].map((advanceRate) => company({ growth, receiptLag, paymentLag, advanceRate })))),
    );
    expect(all).toHaveLength(1836);
    expect(differing(all)).toEqual([]);
  });
});
