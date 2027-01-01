import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, divergenceOf, type Loan } from '../src/engine';
import { explain } from '../src/explain';
import { company, MAN } from './helpers';
import { at, both, FLAT, LANGUAGES, LATE_FIRST, LATE_SIXTH, LATES, LOAN, positionOf, told, written } from './stories';

// 代金が 1 件だけ遅れて入る会社の、場面ごとの文（UI-24・26、EXP-08、GEN-04・05、設計書 8.9）。
// 文の中の月と額は story-months.test.ts と story-amounts.test.ts、言い切らない言葉は story.test.ts で、ほかの会社と一緒に見る

const late = (deal: number, months: number, changes: Partial<Conditions> = {}): Conditions => company({ ...changes, delay: { deal, months } });
/** 題と 1 段落目を除いた、ほかの段落 */
const rest = (story: Parameters<typeof told>[0]): readonly (readonly string[])[] => LANGUAGES.map((language) => told(story, language).paragraphs.slice(1));

describe('入金の遅れと、その前後（UI-24、BIZ-14・16、EXP-08、設計書 8.9）', () => {
  it('始まり。どの注文の代金が、何か月遅れるか。遅れの無い会社では書かない', () => {
    expect(both(at(LATE_FIRST, 0, 'start')).map((lines) => lines[4])).toEqual(['1 か月目の代金だけは、予定より 1 か月遅れて入る。', 'Only the money for month 1 comes in 1 month later than planned.']);
    expect(both(at(late(2, 3, { developmentMonths: 3, advanceRate: 20 }), 0, 'start')).map((lines) => lines[6])).toEqual(['2 か月目の注文の代金の残りだけは、予定より 3 か月遅れて入る。', 'Only the rest of the money for the order of month 2 comes in 3 months later than planned.']);
    expect(both(at(FLAT, 0, 'start')).join()).not.toMatch(/遅れ|later/);
  });

  it('遅れる注文の納品。予定の月と、遅れる月数と、入る月。ほかの注文は、これまでの文', () => {
    expect(rest(at(LATE_FIRST, 1, 'deliver')).map(([line]) => line)).toEqual(['代金 100 が入る予定は、3 か月目の月末。でも 1 か月遅れて、4 か月目の月末に入る。それまでは、売掛金（まだ入金されていない売上）。', 'The 100 is due at the end of month 3, but it comes 1 month late, at the end of month 4. Until then, it is accounts receivable (sales not yet paid for).']);
    expect(rest(at(late(1, 2, { receiptLag: 0, advanceRate: 30 }), 1, 'deliver')).map(([line]) => line)).toEqual(['代金の残り 70 が入る予定は、この月の月末。でも 2 か月遅れて、3 か月目の月末に入る。それまでは、売掛金（まだ入金されていない売上）。', 'The remaining 70 is due at the end of this month, but it comes 2 months late, at the end of month 3. Until then, it is accounts receivable (sales not yet paid for).']);
    expect(both(at(LATE_FIRST, 2, 'deliver'))).toEqual(both(at(FLAT, 2, 'deliver')));
  });

  it('入金の遅れ。利益も現金も動かないこと、いつ入るか、売掛金として残ること、仮の決まりと実際の会計', () => {
    expect(both(at(LATE_FIRST, 3, 'late'))).toEqual([
      [
        '3 か月目・1 か月目の代金が入らない。利益も現金も動かない',
        '100 万円は、遅れて、4 か月目の月末に入る。',
        '予定は、この月の月末だった。売上と利益は、1 か月目に納品したときに数えたまま、変わらない。代金が入るまで、売掛金（まだ入金されていない売上）として残る。',
        '代金は、後で必ず全部入る（仮の決まり）。実際の会計では、入らないおそれのある分を、見積もって費用にすることもある。',
      ],
      [
        'Month 3: The money for month 1 did not come in. Profit and cash did not move',
        'The 100 comes in late, at the end of month 4.',
        'It was due at the end of this month. Sales and profit stay as they were counted at the delivery in month 1. Until the money comes in, it stays in accounts receivable (sales not yet paid for).',
        'The money always comes in later, in full (an assumption). In real accounting, part of it may be counted as an expense if it might never be paid.',
      ],
    ]);
  });

  it('入金の遅れの題。前金があれば「代金の残り」、開発が長ければ「注文の」、納品した月が予定の月なら「この月」', () => {
    const titles = (conditions: Conditions, month: number): readonly string[] => both(at(conditions, month, 'late')).map(([title]) => title!);
    expect(titles(late(2, 1, { developmentMonths: 3, advanceRate: 20 }), 6)).toEqual(['6 か月目・2 か月目の注文の代金の残りが入らない。利益も現金も動かない', 'Month 6: The rest of the money for the month 2 order did not come in. Profit and cash did not move']);
    expect(titles(late(2, 1, { receiptLag: 0 }), 2)).toEqual(['2 か月目・この月の代金が入らない。利益も現金も動かない', 'Month 2: The money for this month did not come in. Profit and cash did not move']);
    const same = both(at(late(2, 1, { receiptLag: 0 }), 2, 'late')).map((lines) => lines[2]);
    expect(same).toEqual([expect.stringContaining('この月に納品したときに'), expect.stringContaining('at the delivery this month.')]);
  });

  it('遅れた入金。何か月目の予定から、何か月遅れたか。ほかの入金には書かない', () => {
    expect(both(at(LATE_FIRST, 4, 'receive-late'))).toEqual([
      ['4 か月目・1 か月目の代金が入った。現金だけが増えた', '100 万円が入金された。利益が増えないのは、1 か月目に納品したときに、もう数えたため。', '予定の 3 か月目から、1 か月遅れて入った。'],
      ['Month 4: Received payment for month 1. Only cash went up', 'The customer paid 100. Profit did not change, because it was counted at the delivery in month 1.', 'It was due in month 3, and came 1 month late.'],
    ]);
    expect(both(at(LATE_FIRST, 4, 'receive'))).toEqual(both(at(FLAT, 4, 'receive')));
  });

  it('遅れた注文の原価の支払い。代金は、翌月末に払っても、まだ入っていない（8.9「そのままでは誤りになるもの」）', () => {
    const conditions = { receiptLag: 0, paymentLag: 1 } as const;
    const said = (each: Conditions): readonly (string | undefined)[] => rest(at(each, 3, 'pay-cost')).map(([line]) => line);
    expect(said(company(conditions))).toEqual(['その売上の代金は、もう入っている。', 'The money for those sales has already come in.']);
    expect(said(late(2, 3, conditions))).toEqual(['その売上の代金が入るのは、5 か月目の月末。払うほうが、2 か月早い。', 'The money for those sales comes in at the end of month 5. The cost went out 2 months earlier.']);
    // 遅れている間だけ、すき間がある
    const gaps = [2, 3, 4, 5].map((month) => written(at(late(2, 3, conditions), month, 'pay-cost'), 'ja').includes('すき間は小さい'));
    expect(gaps).toEqual([true, true, true, false]);
  });
});

describe('不足のときの、まだ入っていない代金（UI-26、設計書 8.9）', () => {
  it('理由の 1 文のすぐ次に、予定の月と、額と、入る月。「遅れのせいで」とは書かない', () => {
    expect(both(at(LATE_FIRST, 3, 'shortage'))).toEqual([
      ['3 か月目・現金が 40 足りず、支払えない', '仕入れ先に払う 80 万円に対し、現金は 40。', '3 か月目に入る予定の 100 が、まだ入っていない。入るのは、この後の 4 か月目の月末。', 'ここまでの利益の累計は 60 で、黒字のまま。支払っていないので、帳簿は動かない。'],
      ['Month 3: 40 short. The company cannot pay', 'It has to pay the suppliers 80, but has only 40 in cash.', '100, due in month 3, has not come in yet. It comes in later, at the end of month 4.', 'Its total profit so far is 60, so it is still profitable. Nothing was paid, so the books do not change.'],
    ]);
  });

  it('予定の月の前の不足と、入った後の不足には書かない。ボタンに添える「遅れ」も、同じ', () => {
    const conditions = late(1, 1, { capital: 0, growth: 50 * MAN, costRate: 95 }); // 1〜3 か月目と、5 か月目に足りない
    const run = createRun(conditions);
    const found = run.records.filter(({ kind, month }) => kind === 'shortage' && month <= 5).map(({ position, month }) => {
      const story = explain(run, position, null);
      return [month, LANGUAGES.map((language) => /まだ入っていない|has not come in yet/.test(written(story, language))), story.unpaid.map(({ deal, isOverdue }) => `${deal}${isOverdue ? '遅れ' : ''}`).join()];
    });
    expect(found).toEqual([[1, [false, false], '1'], [2, [false, false], '1,2'], [3, [true, true], '1遅れ,2,3'], [5, [false, false], '4,5']]);
  });
});

describe('遅れた月を、足さずに支払えたとき（EXP-08、P62・P64、設計書 8.9）', () => {
  /** その月の最後の取引の、1 段落目のすぐ次 */
  const said = (conditions: Conditions, month: number, before: Conditions | null = null): readonly (string | undefined)[] => {
    const run = createRun(conditions);
    const last = run.records.filter((record) => record.month === month).at(-1)!;
    return LANGUAGES.map((language) => told(explain(run, last.position, before && createRun(before)), language).paragraphs[1]);
  };
  const OWN = (deal: number, amount: string): readonly string[] => [`${deal} か月目の代金${amount} は、まだ入っていない。それでも、手元にあった現金で支払えた。同じ額、同じ長さの遅れでも、足りるかどうかは、そのときの現金で変わる。`];

  it('借りなくても足りたとき。次の段落の「その売上」は、どの月のことか分からないので、月を書く', () => {
    expect(rest(at(LATE_SIXTH, 8, 'pay-cost'))).toEqual([
      [...OWN(6, ' 100'), '8 か月目の売上の代金が入るのは、10 か月目の月末。払うほうが、2 か月早い。', '8 か月目の合計: 利益 +20、現金 −80。'],
      ['The 100 for month 6 has not come in yet. Even so, the cash on hand was enough. For the same amount and delay, that depends on the cash at the time.', 'The money for the month 8 sales comes in at the end of month 10. The cost went out 2 months earlier.', 'Month 8 in total: profit +20, cash −80.'],
    ]);
    expect(said(late(6, 1, { advanceRate: 20 }), 8)[0]).toBe(OWN(6, 'の残り 80')[0]);
  });

  it('この月に借りなければ、足りなかったとき。借りなくても足りた会社では、借りても「手元にあった現金で」', () => {
    const borrowed = (changes: Partial<Loan>): Conditions => late(1, 1, { loan: { ...LOAN, ...changes } });
    expect(said(borrowed({}), 3)).toEqual(['1 か月目の代金 100 は、まだ入っていない。この月に 100 を借りたので、支払えた。', 'The 100 for month 1 has not come in yet. The company could pay because it borrowed 100 this month.']);
    expect(said(borrowed({ amount: 40 * MAN }), 3)[0]).toBe('1 か月目の代金 100 は、まだ入っていない。この月に 40 を借りたので、支払えた。'); // ちょうど足りた
    expect(said({ ...borrowed({}), capital: 240 * MAN }, 3)[0]).toBe(OWN(1, ' 100')[0]); // 借りなくても、ちょうど足りた
    expect(said(borrowed({ borrowMonth: 2 }), 3)[0]).toBe(OWN(1, ' 100')[0]); // 前の月に借りた分は、手元にあった現金
  });

  it('不足した月、支払いの無い月、予定の月でない月には、書かない（設計書 8.9、付録 G.1）', () => {
    const isSaid = (conditions: Conditions, month: number): boolean => /まだ入っていない。(?:それでも|この月に)/.test(said(conditions, month)[0] ?? '');
    expect([isSaid(LATE_FIRST, 3), isSaid(LATE_SIXTH, 7), isSaid(LATE_SIXTH, 9), isSaid(FLAT, 3)]).toEqual([false, false, false, false]);
    const unpaid = late(1, 1, { receiptLag: 0, paymentLag: 1 }); // 1 か月目は、入金の遅れの後に、支払いが無い
    expect(createRun(unpaid).records.filter(({ month }) => month === 1).map(({ kind }) => kind)).toEqual(['order', 'deliver', 'late']);
    expect(both(at(unpaid, 1, 'late')).join()).not.toMatch(/支払えた|could pay|was enough/);
    expect(isSaid(late(1, 1, { receiptLag: 1, paymentLag: 1 }), 2)).toBe(true);
  });

  it('どの会社でも、多くて 1 回。比べていて、同じ所が分かれ目なら、分かれ目の段落より前に書く', () => {
    for (const conditions of LATES) {
      const run = createRun(conditions);
      expect(run.records.filter(({ position }) => explain(run, position, null).managed !== null).length).toBeLessThanOrEqual(1);
    }
    const before = { ...LATE_SIXTH, costRate: 70, delay: null };
    const run = createRun({ ...before, delay: LATE_SIXTH.delay, loan: { amount: 10 * MAN, borrowMonth: 7, repayMonth: 8 } });
    const other = createRun({ ...run.conditions, loan: { amount: 10 * MAN, borrowMonth: 7, repayMonth: 9 } });
    const position = divergenceOf(run, other, 'cash')!.position;
    expect(run.records[position]).toMatchObject({ month: 8, kind: 'repay' });
    const { paragraphs } = told(explain(run, position, other), 'ja');
    expect([paragraphs[1]!.startsWith(OWN(6, ' 100')[0]!), paragraphs[2]]).toEqual([true, expect.stringMatching(/^現金が「前」と分かれた/)]);
  });
});

describe('片方だけの代金が遅れる組の、分かれ目の文（CMP-04、EXP-08、設計書 8.9）', () => {
  const splitAt = (after: Conditions, before: Conditions): readonly string[] => {
    const [run, other] = [createRun(after), createRun(before)];
    const { position } = divergenceOf(run, other, 'cash')!;
    return LANGUAGES.map((language) => told(explain(run, position, other), language).paragraphs[1]!);
  };

  it('「後」だけが遅れる組と、「前」だけが遅れる組。代金が入ったほうと、まだのほうを書く', () => {
    expect(splitAt(LATE_FIRST, FLAT)).toEqual(['現金が「前」と分かれた（前 140、後 40）。「前」には、ここで代金 100 が入った。「後」は、まだ入っていない。利益は、ずっと同じ。', 'Cash splits from “before” here (before 140, after 40). “Before” received 100 here. “After” is still waiting for it. Profit is the same all the way.']);
    expect(splitAt(FLAT, LATE_FIRST)).toEqual(['現金が「前」と分かれた（前 40、後 140）。「後」には、ここで代金 100 が入った。「前」は、まだ入っていない。利益は、ずっと同じ。', 'Cash splits from “before” here (before 40, after 140). “After” received 100 here. “Before” is still waiting for it. Profit is the same all the way.']);
  });

  it('前金があれば「代金の残り」。遅れる代金が違う組と、遅れの月数だけが違う組', () => {
    const advance = { advanceRate: 20 } as const;
    expect(splitAt(late(1, 1, advance), company(advance))).toEqual([expect.stringContaining('「前」には、ここで代金の残り 80 が入った。'), expect.stringContaining('“Before” received the remaining 80 here.')]);
    expect(splitAt(LATE_SIXTH, LATE_FIRST)[0]).toContain('（前 40、後 140）。「後」には、ここで代金 100 が入った。「前」は、まだ入っていない。');
    // 入金の遅れの月は同じで、動いた額も 0 どうし。分かれるのは、先に入ったほうの「遅れた入金」
    expect(splitAt(late(1, 2, { capital: 300 * MAN }), late(1, 1, { capital: 300 * MAN }))).toEqual([expect.stringContaining('「前」だけに、遅れた入金があった。'), expect.stringContaining('Only “before” had this: late receipt.')]);
  });
});

it('専門の言葉の短い説明は、遅れる代金の場面にもある（GEN-05）', () => {
  for (const kind of ['deliver', 'late'] as const) {
    const story = at(LATE_FIRST, kind === 'late' ? 3 : 1, kind);
    expect(both(story).map((lines) => lines.join('\n'))).toEqual([expect.stringContaining('売掛金（まだ入金されていない売上）'), expect.stringContaining('accounts receivable (sales not yet paid for)')]);
  }
  expect(positionOf(createRun(LATE_FIRST), 3, 'late')).toBe(9);
});
