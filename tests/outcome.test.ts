import { describe, expect, it } from 'vitest';
import { createRun, growthLimit } from '../src/engine';
import { endingOf, limitOf } from '../src/explain';
import { man, signedMan } from '../src/text';
import { company, ENDS, MAN, profitOf } from './helpers';

describe('結末（UI-09、設計書 5.8）', () => {
  it('不足すれば、初めの不足の月・支払い・額。足して続けた後の不足は見ない', () => {
    expect(endingOf(createRun(company({ growth: 30 * MAN })))).toEqual({ kind: 'short', month: 3, payment: 'pay-cost', short: 12 * MAN });
    expect(endingOf(createRun(company({ growth: 30 * MAN, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 11 } })))).toEqual({ kind: 'short', month: 11, payment: 'repay', short: 20 * MAN });
  });

  it('足りれば、月末の現金の最少と、その月。同じ額の月は全部', () => {
    expect(endingOf(createRun(company()))).toEqual({ kind: 'enough', lowest: 40 * MAN, months: [2] });
    expect(endingOf(createRun(company({ growth: 20 * MAN })))).toEqual({ kind: 'enough', lowest: 0, months: [5, 6] });
  });

  it('範囲の端の、どの条件でも、記録から別に探したものと同じ', () => {
    for (const conditions of ENDS) {
      const run = createRun(conditions);
      const first = run.records.find(({ kind }) => kind === 'shortage');
      const ending = endingOf(run);
      expect(ending.kind).toBe(first ? 'short' : 'enough');
      if (ending.kind === 'short') expect([ending.month, ending.payment, ending.short]).toEqual([first?.month, first?.shortage?.payment, first?.shortage?.short]);
    }
  });
});

describe('覚えておく上限（DEF-03、設計書 5.8）', () => {
  it('エンジンで求めたものと同じ。伸びだけが違えば、求め直さない', () => {
    const conditions = company({ capital: 264 * MAN });
    const limit = limitOf(conditions);
    expect(limit).toEqual({ kind: 'limit', growth: 30 * MAN, isShortAbove: true });
    expect(limitOf({ ...conditions, growth: 50 * MAN })).toBe(limit);
  });

  it('伸びのほかの条件が 1 つでも違えば、取り違えない', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };
    const list = [{}, { capital: 100 * MAN }, { costRate: 81 }, { receiptLag: 1 }, { paymentLag: 1 }, { advanceRate: 10 }, { developmentMonths: 2 }, { loan }, { loan: { ...loan, amount: 101 * MAN } }, { loan: { ...loan, borrowMonth: 4 } }, { loan: { ...loan, repayMonth: 13 } }].map(company);
    for (const _ of [1, 2]) for (const conditions of list) expect(limitOf(conditions)).toEqual(growthLimit(conditions));
  });
});

describe('金額の書き方（ENG-02、設計書 5.8）', () => {
  it.each([
    [0, '0'],
    [-0, '0'],
    [120_000, '12'],
    [818_100, '81.81'],
    [500, '0.05'],
    [-1_120_000, '−112'],
    [12_345_600, '1,234.56'],
    [175_500_000, '17,550'],
    [-10_000_000_000, '−1,000,000'],
  ])('%d 円は「%s」', (yen, written) => {
    expect(man(yen)).toBe(written);
  });

  it('動いた額は、増えたら「+」、減ったら「−」', () => {
    expect([signedMan(300_000), signedMan(-80_000), signedMan(0)]).toEqual(['+30', '−8', '0']);
  });

  it('範囲の端の、どの記録の、どの額も、丸めずに書ける。書いた数を読み戻すと、元の円になる', () => {
    const read = (written: string): number => Math.round(Number(written.replaceAll(',', '').replace('−', '-')) * MAN);
    for (const conditions of ENDS.filter((_, index) => index % 7 === 0))
      for (const { state } of createRun(conditions).records)
        for (const yen of [...Object.values(state.balances), profitOf(state.balances), state.topUps]) {
          expect(man(yen)).toMatch(/^−?\d{1,3}(,\d{3})*(\.\d{1,2})?$/);
          expect(read(man(yen))).toBe(yen);
        }
  });
});
