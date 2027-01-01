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

  // 借入なしと、借入 6 通りの、調べた全部（約 6,962 万通り）のうち、上限より上に、また足りる伸びがあるのは、この 13 通りだけ（設計書の付録 E.2）
  const [EARLY, MIDDLE, LATE, LONG_LOAN]: readonly Loan[] = [
    { amount: 50 * MAN, borrowMonth: 1, repayMonth: 2 },
    { amount: 300 * MAN, borrowMonth: 6, repayMonth: 24 },
    { amount: 300 * MAN, borrowMonth: 35, repayMonth: 36 },
    { amount: 200 * MAN, borrowMonth: 10, repayMonth: 30 },
  ] as const;
  const THREE = { developmentMonths: 3, costRate: 68, receiptLag: 1, advanceRate: 30, capital: 46 * MAN };
  const SIX = { developmentMonths: 6, costRate: 52, receiptLag: 1, advanceRate: 20 };
  const AGAIN: readonly (readonly [changes: Partial<Conditions>, limit: number, enough: number])[] = [
    ...[null, EARLY!, MIDDLE!, LATE!, LONG_LOAN!].map((loan) => [{ ...THREE, loan }, 1, 3] as const),
    ...[null, EARLY!, LATE!, LONG_LOAN!].flatMap((loan) => [[{ ...SIX, capital: 62 * MAN, loan }, 1, 3], [{ ...SIX, capital: 63 * MAN, loan }, 31, 33]] as const),
  ];

  it('開発が 2 か月以上では、上限より上に、また足りる伸びがあることがある。そのときは「どれも不足する」としない（DEF-03、設計書 6.7）', () => {
    expect(AGAIN).toHaveLength(13);
    for (const [changes, limit, enough] of AGAIN) {
      expect(growthLimit(company(changes))).toEqual({ kind: 'limit', growth: limit * MAN, isShortAbove: false });
      const shorts = shortsByGrowth(company(changes));
      expect([shorts.indexOf(true) - 1, shorts.findIndex((short, growth) => growth > limit && !short)]).toEqual([limit, enough]);
    }
  });

  it('上限のすぐ上だけでなく、範囲の終わりまで調べる。4 つ続けて不足した後に、また足りる条件', () => {
    // 選べる範囲では、どれも、すぐ次の伸びで足りる。初めの注文の額と元手を、範囲の外の値にして、検査を通さずに渡す（設計書 3.7）
    const conditions = { ...company({ developmentMonths: 6, costRate: 77, receiptLag: 1, advanceRate: 30 }), firstSales: 110 * MAN, capital: 983_500 };
    expect(shortsByGrowth(conditions).slice(0, 6)).toEqual([false, true, true, true, true, false]);
    expect(growthLimit(conditions)).toEqual({ kind: 'limit', growth: 0, isShortAbove: false });
  });

  it('その隣の条件（元手・原価の割合・開発の月数が 1 つ違う）では、上限より上は、どれも不足する', () => {
    for (const [changes] of AGAIN) {
      const { capital, costRate, developmentMonths } = company(changes);
      const near = [{ capital: capital - MAN }, { capital: capital + MAN }, { costRate: costRate - 1 }, { costRate: costRate + 1 }, { developmentMonths: developmentMonths - 1 }].map((each) => company({ ...changes, ...each })).filter((each) => !AGAIN.some(([other]) => JSON.stringify(company(other)) === JSON.stringify(each)));
      for (const conditions of near) {
        const limit = growthLimit(conditions);
        const shorts = shortsByGrowth(conditions);
        if (limit.kind === 'limit') expect([limit.isShortAbove, shorts.slice(limit.growth / MAN + 1).every(Boolean)]).toEqual([true, true]);
        else expect(limit.kind).toBe(shorts[0] ? 'short-at-zero' : 'none-in-range');
      }
    }
  });

  it('「長い開発で前金をもらう」の上限は 30（要件 7.1）。開発が長い会社は、伸び 0 でも不足する', () => {
    expect([limitOf({ developmentMonths: 4, advanceRate: 30 }), limitOf({ developmentMonths: 4 })]).toEqual([30, 'short-at-zero']);
  });

  it('6 か月目の代金が遅れる会社の上限は 4（要件 7.1）。1 か月目の代金が遅れると、伸び 0 でも不足する。遅れの無いときの上限 20 まで伸ばすと、8 か月目に 188 不足する（EXP-08）', () => {
    const delay = { deal: 6, months: 1 };
    expect([limitOf({ delay }), limitOf({ delay: { deal: 1, months: 1 } })]).toEqual([4, 'short-at-zero']);
    expect(naive(company({ growth: 20 * MAN, delay })).shortages[0]).toEqual({ month: 8, payment: 'pay-cost', short: 188 * MAN });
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
  // 開発の月数は、1 か月のほかに、2〜6 か月を順に割り当てたものも調べる
  const long = all.map((conditions, index) => company({ ...conditions, developmentMonths: (index % 5) + 2 }));
  // 遅れる代金のある会社。開発が 1 か月のものと、2〜6 か月のものを、交互にする
  const late = all.map((conditions, index) => company({ ...conditions, developmentMonths: index % 2 === 0 ? 1 : (index % 5) + 2, delay: { deal: ((index * 5) % 12) + 1, months: (index % 3) + 1 } }));
  const found = [...all, ...long, ...late, ...EXPERIMENTS.map(({ conditions }) => conditions)].map((conditions) => ({ conditions, limit: growthLimit(conditions), shorts: shortsByGrowth(conditions) }));

  it('3 種類の答えが、どれも出ている', () => {
    const count = (kind: GrowthLimit['kind']): number => found.filter(({ limit }) => limit.kind === kind).length;
    expect(found).toHaveLength(1080 + EXPERIMENTS.length);
    expect(Math.min(count('limit'), count('short-at-zero'), count('none-in-range'))).toBeGreaterThan(30);
  });

  it('上限までは不足せず、その 1 つ上で不足する。`isShortAbove` は、それより上が 50 万円まで、どれも不足するか', () => {
    const wrong = found.filter(({ limit, shorts }) => {
      if (limit.kind === 'short-at-zero') return !shorts[0];
      if (limit.kind === 'none-in-range') return shorts.includes(true);
      const above = shorts.slice(limit.growth / MAN + 1);
      return shorts.slice(0, limit.growth / MAN + 1).includes(true) || above[0] !== true || limit.isShortAbove !== above.every(Boolean);
    });
    expect(wrong).toEqual([]);
    // 開発が 1 か月なら、いつも、どれも不足する。v1.0.0 の文を変えない（TST-06）。遅れる代金があっても同じ（設計書 8.7）
    expect(found.filter(({ conditions, limit }) => conditions.developmentMonths === 1 && limit.kind === 'limit' && !limit.isShortAbove)).toEqual([]);
  });
});
