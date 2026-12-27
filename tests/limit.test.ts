import { describe, expect, it } from 'vitest';
import { type Conditions, type GrowthLimit, growthLimit, type Loan } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { company, MAN } from './helpers';
import { naive } from './naive';

const limitOf = (changes: Partial<Conditions> = {}): number | string => {
  const limit = growthLimit(company(changes));
  return limit.kind === 'limit' ? limit.growth / MAN : limit.kind;
};
/** 別に書いた計算で、伸び 0〜50 万円を 1 つずつ動かし、不足するかどうかを並べる */
const shortsByGrowth = (conditions: Conditions): boolean[] => Array.from({ length: 51 }, (_, growth) => naive({ ...conditions, growth: growth * MAN }).shortages.length > 0);

describe('伸びの上限（DEF-03、要件 7.1 の数値）', () => {
  it('標準の会社は 20。元手を 264 にすると 30。前金を 30% もらうと、範囲の中では不足しない', () => {
    expect([limitOf(), limitOf({ capital: 264 * MAN }), limitOf({ advanceRate: 30 })]).toEqual([20, 30, 'none-in-range']);
  });

  it('条件を変えると、上限が動く', () => {
    expect([limitOf({ capital: 300 * MAN }), limitOf({ costRate: 90 }), limitOf({ costRate: 70 }), limitOf({ advanceRate: 10 }), limitOf({ receiptLag: 1 }), limitOf({ paymentLag: 1 })]).toEqual([
      35,
      7,
      37,
      27,
      'none-in-range',
      'none-in-range',
    ]);
  });

  it('伸び 0 でぎりぎり足りれば 0。1 万円少なければ「伸び 0 でも不足する」', () => {
    expect([limitOf({ capital: 160 * MAN }), limitOf({ capital: 159 * MAN })]).toEqual([0, 'short-at-zero']);
  });

  it('範囲のいちばん上の、伸び 50 まで調べる。50 でだけ不足すれば 49', () => {
    // 伸び 50 で動かし続けるには、元手が 410 要る
    expect(naive(company({ growth: 50 * MAN })).topUps).toBe(210 * MAN);
    expect([limitOf({ capital: 409 * MAN }), limitOf({ capital: 410 * MAN })]).toEqual([49, 'none-in-range']);
  });

  it('渡した条件の伸びは見ない。ほかの条件は、借入も含めて使う', () => {
    expect([0, 21, 50].map((growth) => limitOf({ growth: growth * MAN }))).toEqual([20, 20, 20]);
    expect(limitOf({ loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 } })).toBe(30);
  });

  it('伸び 0 で不足し、もっと伸びると不足しなくなる条件もある。それでも「伸び 0 でも不足する」とする（P2）', () => {
    const conditions = company({ capital: 0, costRate: 70, advanceRate: 30, paymentLag: 1 });
    expect(growthLimit(conditions)).toEqual({ kind: 'short-at-zero' });
    expect(shortsByGrowth(conditions).indexOf(false)).toBe(34);
  });

  it('36 か月の中だけを調べる。37 か月目に不足する伸びは、上限の中に入る（P2）', () => {
    expect(limitOf({ capital: 995 * MAN, costRate: 95 })).toBe(26);
  });
});

describe('別に書いた計算で、伸びを 1 つずつ動かした結果と同じ（DEF-03、TST-02・TST-03）', () => {
  const loans: readonly (Loan | null)[] = [null, { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 }, { amount: 300 * MAN, borrowMonth: 6, repayMonth: 24 }];
  const all = [0, 100, 160, 300, 1000].flatMap((capital) =>
    [50, 80, 95].flatMap((costRate) =>
      [1, 2].flatMap((receiptLag) =>
        [0, 1].flatMap((paymentLag) => [0, 30].flatMap((advanceRate) => loans.map((loan) => company({ capital: capital * MAN, costRate, receiptLag, paymentLag, advanceRate, loan })))),
      ),
    ),
  );
  const found = [...all, ...EXPERIMENTS.map(({ conditions }) => conditions)].map((conditions) => ({ conditions, limit: growthLimit(conditions), shorts: shortsByGrowth(conditions) }));

  it('3 種類の答えが、どれも出ている', () => {
    const count = (kind: GrowthLimit['kind']): number => found.filter(({ limit }) => limit.kind === kind).length;
    expect(found).toHaveLength(367);
    expect(Math.min(count('limit'), count('short-at-zero'), count('none-in-range'))).toBeGreaterThan(30);
  });

  it('上限までは不足せず、それより上は 50 万円まで、どれも不足する', () => {
    const wrong = found.filter(({ limit, shorts }) => {
      if (limit.kind === 'short-at-zero') return !shorts[0];
      if (limit.kind === 'none-in-range') return shorts.includes(true);
      return shorts.some((short, growth) => short !== (growth * MAN > limit.growth));
    });
    expect(wrong).toEqual([]);
  });
});
