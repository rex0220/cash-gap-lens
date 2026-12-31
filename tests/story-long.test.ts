import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, divergenceOf, type Kind, type Run } from '../src/engine';
import { explain } from '../src/explain';
import { man } from '../src/text';
import { company, MAN, profitOf } from './helpers';
import { at, both, check, FLAT, GROWING, LANGUAGES, LOAN, LONGS, told, written } from './stories';

// 開発が 2 か月以上の会社の解説（UI-16、EXP-05、STP-04、BIZ-10、設計書 6.9）。どの会社でも同じ決まりは story.test.ts

describe('開発が 2 か月以上の会社の、場面ごとの文（UI-16、EXP-05、設計書 6.9）', () => {
  const LONG = company({ developmentMonths: 4 });
  const long = (changes: Partial<Conditions>): Conditions => company({ developmentMonths: 4, ...changes });

  it('始まり。注文の額、納品までの月数、原価の出方、利益を数える月、仮の決まり。「毎月、必ず利益が出る」は書かない', () => {
    expect(both(at(LONG, 0, 'start'))).toEqual([
      ['始まり・会社を始めた', '元手（会社に入れたお金）200 万円を、現金で用意した。元手は、利益ではない。', '注文は、1 か月目が 100 万円で、その後も毎月同じ。受けてから納品まで 4 か月かかるので、初めの納品は 4 か月目。', '原価（仕入れ先に払う代金）は注文の額の 80% で、4 か月に分けて出る。どの注文にも必ず利益が出るが、数えるのは納品した月なので、4 か月目より前の月の利益は 0。', '売上と利益は、納品したときに、一度に数える（仮の決まり）。実際の会計では、進み具合に応じて数えることもある。', '月末は、入金を先、支払いを後にする（仮の決まり）。', '数字は、すべて仮のもの。固定費・税・利息・できあがった品物の在庫は入れていない。自分の会社の予測や診断には使えない。'],
      ['Start: The company starts', 'It has 200 of capital (money put into the company) in cash. Capital is not profit.', 'Orders are 100 in month 1 and stay the same after that. Each takes 4 months from the order to the delivery, so the first delivery is in month 4.', 'Costs (paid to the suppliers) are 80% of an order, spread over the 4 months. Every order makes a profit, but it is counted in the month of the delivery, so profit is 0 before month 4.', 'Sales and profit are counted all at once at the delivery (an assumption). In real accounting, they are sometimes counted as the work goes on.', 'At the end of a month, money comes in before it goes out (an assumption).', 'All numbers are made up. Fixed costs, taxes, interest and inventory of finished goods are left out. They cannot forecast or diagnose your own company.'],
    ]);
  });

  it('受注。納品する月。36 か月の中で納品しない注文なら、そう書く', () => {
    const rest = (month: number): readonly (string | undefined)[] => both(at(LONG, month, 'order')).map((lines) => lines[2]);
    expect(rest(1)).toEqual(['納品するのは、4 か月目。それまで毎月、原価が出る。', 'It will be delivered in month 4. Until then, costs come up every month.']);
    expect(rest(33)[0]).toBe('納品するのは、36 か月目。それまで毎月、原価が出る。');
    expect(rest(34)).toEqual(['36 か月の中では、納品しない。それでも、この月から毎月、原価が出る。', 'It is not delivered within the 36 months, but costs come up every month from now on.']);
    expect(both(at(FLAT, 1, 'order')).map((lines) => lines.length)).toEqual([2, 2]); // 1 か月の会社では、書かない
  });

  it('開発を進める。作っている注文の数、かかった原価、払う月。費用にせず、仕掛品にする', () => {
    expect(both(at(LONG, 4, 'work'))).toEqual([
      ['4 か月目・開発を進めた。利益も現金も動かない', '作っている 4 件の注文に、この月は 80 万円の原価がかかった。払うのは、この月の月末。', 'まだ納品していないので、費用には数えない。仕掛品（作りかけのものに、かけた原価）とする。'],
      ['Month 4: Work went on. Neither profit nor cash moved', 'This month cost 80 for 4 orders in progress. It goes out at the end of this month.', 'The work is not delivered yet, so this is not counted as an expense. It is kept as work in progress (what was spent on unfinished orders).'],
    ]);
    expect(both(at(long({ paymentLag: 1 }), 1, 'work')).map((lines) => lines[1])).toEqual(['作っている 1 件の注文に、この月は 20 万円の原価がかかった。払うのは、2 か月目の月末。', 'This month cost 20 for 1 order in progress. It goes out at the end of month 2.']);
  });

  it('納品。どの月の注文か。原価は、仕掛品として持っていた分。払う月は書かない', () => {
    expect(both(at(LONG, 5, 'deliver'))).toEqual([
      ['5 か月目・2 か月目の注文を納品した。利益だけが増えた', '売上 100 から原価 80 を引いた 20 万円が、利益になった。現金は動いていない。', '代金 100 が入るのは、7 か月目の月末。それまでは、売掛金（まだ入金されていない売上）。', '原価 80 は、これまで仕掛品（作りかけのものに、かけた原価）として持っていた分。納品したので、費用（売上原価）になった。'],
      ['Month 5: Delivered the month 2 order. Only profit went up', 'Sales of 100 minus costs of 80 added 20 to profit. Cash did not move.', 'The 100 comes in at the end of month 7. Until then, it is accounts receivable (sales not yet paid for).', 'The cost of 80 was kept as work in progress (what was spent on unfinished orders) until now. With the delivery, it became an expense (cost of goods sold).'],
    ]);
  });

  it('入金。利益を数えたのは、注文を受けた月でなく、納品した月', () => {
    expect(both(at(LONG, 6, 'receive'))).toEqual([
      ['6 か月目・1 か月目の注文の代金が入った。現金だけが増えた', '100 万円が入金された。利益が増えないのは、4 か月目に納品したときに、もう数えたため。'],
      ['Month 6: Received payment for the month 1 order. Only cash went up', 'The customer paid 100. Profit did not change, because it was counted at the delivery in month 4.'],
    ]);
    expect(both(at(long({ receiptLag: 0, advanceRate: 30 }), 4, 'receive'))).toEqual([
      ['4 か月目・1 か月目の注文の代金の残りが入った。現金だけが増えた', '70 万円が入金された。利益が増えないのは、この月に納品したときに、もう数えたため。'],
      ['Month 4: Received the rest for the month 1 order. Only cash went up', 'The customer paid 70. Profit did not change, because it was counted at the delivery this month.'],
    ]);
  });

  it('原価の支払い。何月に出た、何件の注文の分か。そのうち、まだ納品していない数。いちばん新しい注文の代金が入る月', () => {
    const body = (changes: Partial<Conditions>, month: number): readonly (readonly string[])[] => both(at(company({ developmentMonths: 4, ...changes }), month, 'pay-cost')).map((lines) => lines.slice(1, -1));
    expect(body({}, 4)).toEqual([
      ['この月に出た原価 80 万円を払った。4 件の注文の分で、そのうち 3 件は、まだ納品していない。', 'その中でいちばん新しい 4 か月目の注文の代金が入るのは、9 か月目の月末。払うほうが、5 か月早い。'],
      ['The company paid 80, the costs of this month. They are for 4 orders, 3 of them not delivered yet.', 'The money for the newest of them, the month 4 order, comes in at the end of month 9. The costs went out 5 months earlier.'],
    ]);
    expect(body({ advanceRate: 30 }, 1)).toEqual([
      ['この月に出た原価 20 万円を払った。1 件の注文の分で、まだ納品していない。', 'その 1 か月目の注文の代金の残りが入るのは、6 か月目の月末。払うほうが、5 か月早い。'],
      ['The company paid 20, the costs of this month. They are for 1 order, not delivered yet.', 'The rest of the money for the month 1 order comes in at the end of month 6. The costs went out 5 months earlier.'],
    ]);
    expect(body({}, 2).map((lines) => lines[0])).toEqual(['この月に出た原価 40 万円を払った。2 件の注文の分で、どれも、まだ納品していない。', 'The company paid 40, the costs of this month. They are for 2 orders, none delivered yet.']);
    // 36 か月目に入る代金までは月を書き、その後の分は、36 か月の中では入らないと書く
    expect(body({}, 31).map((lines) => lines[1])).toEqual([expect.stringMatching(/が入るのは、36 か月目の月末。払うほうが、5 か月早い。$/), expect.stringMatching(/ at the end of month 36\. The costs went out 5 months earlier\.$/)]);
    expect(body({}, 32).map((lines) => lines[1])).toEqual(['その中でいちばん新しい 32 か月目の注文の代金は、36 か月の中では、入らない。', 'The money for the newest of them, the month 32 order, does not come in within the 36 months.']);
    // 開発 2 か月、当月末の入金、翌月末の支払い: 払う時には、もう納品して、代金も入っている
    const paidLate = { developmentMonths: 2, receiptLag: 0, paymentLag: 1 };
    expect(body(paidLate, 3)).toEqual([
      ['2 か月目に出た原価 80 万円を払った。2 件の注文の分で、どれも、もう納品している。', 'その中でいちばん新しい 2 か月目の注文の代金は、もう入っている。', 'いま支払いを待ってもらっている 80（買掛金）の分だけ、すき間は小さい。その分が取引先へ移っただけで、取引先の入金は 1 か月遅くなる。'],
      ['The company paid 80, the costs of month 2. They are for 2 orders, all delivered already.', 'The money for the newest of them, the month 2 order, has already come in.', 'The suppliers are now waiting for 80 (accounts payable). The gap is smaller by only that much, and that part has just moved to them: they get their money one month later.'],
    ]);
    expect(body(paidLate, 2).map((lines) => lines.slice(0, 2))).toEqual([
      ['1 か月目に出た原価 40 万円を払った。1 件の注文の分で、もう納品している。', 'その 1 か月目の注文の代金は、もう入っている。'],
      ['The company paid 40, the costs of month 1. They are for 1 order, delivered already.', 'The money for the month 1 order has already come in.'],
    ]);
  });

  it('不足。1 件も納品していなければ、「黒字のまま」と書かず、売上も利益も 0 と書く。納品した後なら、これまでの文', () => {
    const early = createRun(company({ developmentMonths: 6, capital: 10 * MAN }));
    expect(both(explain(early, early.firstShortage!, null))).toEqual([
      ['1 か月目・現金が 3.33 足りず、支払えない', '仕入れ先に払う 13.33 万円に対し、現金は 10。', 'まだ 1 件も納品していないので、売上も利益も 0。支払っていないので、帳簿は動かない。'],
      ['Month 1: 3.33 short. The company cannot pay', 'It has to pay the suppliers 13.33, but has only 10 in cash.', 'Not even 1 order has been delivered yet, so sales and profit are both 0. Nothing was paid, so the books do not change.'],
    ]);
    expect(both(at(LONG, 5, 'shortage')).map((lines) => lines[2])).toEqual([expect.stringMatching(/^ここまでの利益の累計は 40 で、黒字のまま。/), expect.stringMatching(/^Its total profit so far is 40, so it is still profitable\./)]);
  });

  it('不足の、2 つの組。入金を待つ注文は納品した所へ、作りかけの注文は受けた所へ（STP-04）', () => {
    const run = createRun(LONG);
    const { unpaid, works } = explain(run, run.firstShortage!, null);
    expect([unpaid.map(({ deal, amount, delivery }) => [deal, amount / MAN, run.records[delivery]!.month, run.records[delivery]!.kind]), works.map(({ deal, amount, order }) => [deal, amount / MAN, run.records[order]!.month, run.records[order]!.kind])]).toEqual([
      [[1, 100, 4, 'deliver'], [2, 100, 5, 'deliver']],
      [[3, 60, 3, 'order'], [4, 40, 4, 'order'], [5, 20, 5, 'order']],
    ]);
  });
});

describe('開発が 2 か月以上の会社の、どの取引でも（UI-16、EXP-05、BIZ-10、設計書 6.9・6.12）', () => {
  it('文に書いた月と数が、記録から別に求めたものと同じ。1 か月の会社だけの文は、出ない', () => {
    const seen = new Set<string>();
    for (const conditions of LONGS) {
      const { records, ...rest } = createRun(conditions);
      const run: Run = { records, ...rest };
      /** その注文の、その取引の月。36 か月の中で起きなければ `null` */
      const monthOf = (deal: number, kind: Kind): number | null => records.find((each) => each.deal === deal && each.kind === kind)?.month ?? null;
      const received = (deal: number): number | null => { const month = deal + conditions.developmentMonths - 1 + conditions.receiptLag; return month > 36 ? null : month; };
      for (const { month, kind, deal, amount, position, state } of records) {
        const story = explain(run, position, null);
        const [ja, en] = [written(story, 'ja'), written(story, 'en')];
        const fail = (): never => { throw new Error(`${JSON.stringify(conditions)} の ${position}\n${ja}\n${en}`); };
        if (/毎月、必ず利益が出る|の売上 \S+ の原価/.test(ja) || /every month makes a profit|the cost of the month/.test(en)) fail();
        if (ja.includes('黒字のまま') !== (kind === 'shortage' && profitOf(state.balances) > 0)) fail();
        if (ja.includes('まだ 1 件も納品していない') !== (kind === 'shortage' && !records.slice(0, position).some((each) => each.kind === 'deliver'))) fail();
        if (kind === 'order') {
          const delivered = monthOf(month, 'deliver');
          if (!ja.includes(delivered === null ? '36 か月の中では、納品しない。' : `納品するのは、${delivered} か月目。`)) fail();
        }
        if (kind === 'deliver') {
          if (!ja.startsWith(`${month} か月目・${deal} か月目の注文を納品した。`)) fail();
          const due = month + conditions.receiptLag;
          if (monthOf(deal!, 'receive') !== (due > 36 ? null : due) || !ja.includes(`が入るのは、${due === month ? 'この月' : `${due} か月目`}の月末。`)) fail();
        }
        if (kind === 'receive') {
          const delivered = monthOf(deal!, 'deliver')!;
          if (!ja.includes(`${deal} か月目の注文の代金`) || !ja.includes(`利益が増えないのは、${delivered === month ? 'この月' : `${delivered} か月目`}に納品したときに`)) fail();
        }
        if (kind === 'work') {
          // その月に作っている注文は、受けていて、この月より前には納品していないもの
          const making = records.filter((each) => each.kind === 'order' && each.month <= month && (monthOf(each.month, 'deliver') ?? 99) >= month);
          if (!ja.includes(`作っている ${making.length} 件の注文`) || !en.includes(`for ${making.length} order`)) fail();
        }
        if (kind === 'pay-cost') {
          const cost = month - conditions.paymentLag;
          const from = records.find((each) => each.kind === 'work' && each.month === cost)!;
          if (from.amount !== amount || !ja.includes(`${cost === month ? 'この月' : `${cost} か月目`}に出た原価 ${man(amount)} 万円を払った。`)) fail();
          const making = records.filter((each) => each.kind === 'order' && each.month <= cost && (monthOf(each.month, 'deliver') ?? 99) >= cost).map((each) => each.month);
          const open = making.filter((each) => (monthOf(each, 'deliver') ?? 99) > month).length;
          const newest = making.at(-1)!;
          const money = received(newest);
          if (money !== monthOf(newest, 'receive')) fail();
          const [paid, count] = [money === null ? 'は、36 か月の中では、入らない。' : money <= month ? 'は、もう入っている。' : `が入るのは、${money} か月目の月末。払うほうが、${money - month} か月早い。`, open === 0 ? 'もう納品している。' : open === making.length ? 'まだ納品していない。' : `そのうち ${open} 件は、まだ納品していない。`];
          if (newest !== cost || !ja.includes(`${making.length} 件の注文の分で、`) || !ja.includes(count) || !ja.includes(`${newest} か月目の注文の代金${conditions.advanceRate > 0 ? 'の残り' : ''}${paid}`)) fail();
          seen.add(money === null ? 'beyond' : money <= month ? 'in' : 'later').add(open === 0 ? 'done' : open === making.length ? 'open' : 'some');
        }
      }
    }
    expect([...seen].sort()).toEqual(['beyond', 'done', 'in', 'later', 'open', 'some']);
  });
});

describe('入れ替わりの段落と、分けて払うことの 1 文（EXP-05、CMP-06、設計書 6.9）', () => {
  const [LONG, LESS] = [company({ developmentMonths: 4 }), company({ capital: 130 * MAN, developmentMonths: 4 })];
  /** 入れ替わりの段落が出る所と、2 つの言語の段落 */
  const turnsOf = (after: Conditions, before: Conditions | null): readonly (readonly [month: number, kind: Kind, ja: string, en: string])[] => {
    const [run, other] = [createRun(after), before && createRun(before)];
    return run.records.flatMap(({ month, kind }, position) => {
      const story = explain(run, position, other);
      const [ja, en] = LANGUAGES.map((language) => told(story, language).paragraphs.filter((each) => /で「前」と逆になった|^At this month end/.test(each)));
      if (ja!.length !== en!.length || ja!.length > 1) throw new Error('2 つの言語でそろわない');
      return ja!.length === 0 ? [] : [[month, kind, ja![0]!, en![0]!] as const];
    });
  };

  it('開発だけが違う 2 つの会社。逆になった月の終わりに 1 回だけ。2 つの理由を、一緒に書く。「前」だけが長くても出る', () => {
    expect(turnsOf(LONG, FLAT)).toEqual([
      [4, 'pay-cost', '月末の現金は、ここで「前」と逆になった（前 80、後 0）。初めは、開発の長い「後」が多かった。原価を、何か月かに分けて払うため。でも、納品が遅い分、代金が入るのも遅い。', 'At this month end, the one with more cash has changed (before 80, after 0). At first, “after”, with the longer project, had more, because its costs are paid over several months. But it also delivers later, so the money comes in later too.'],
    ]);
    expect(turnsOf(FLAT, LONG).map(([month, , ja]) => [month, ja.slice(0, 46)])).toEqual([[4, '月末の現金は、ここで「前」と逆になった（前 0、後 80）。初めは、開発の長い「前」が多かっ']]);
    // 前金があれば、後から入るのは「残り」。支払いが翌月末なら、差が付くのは 2 か月目から
    const [advance] = turnsOf(company({ developmentMonths: 4, advanceRate: 30 }), company({ advanceRate: 30 }));
    expect(advance!.slice(2)).toEqual([expect.stringMatching(/納品が遅い分、代金の残りが入るのも遅い。$/), expect.stringMatching(/so the rest of the money comes in later too\.$/)]);
    const [later] = turnsOf(company({ developmentMonths: 3, paymentLag: 1 }), company({ paymentLag: 1 }));
    expect(later!.slice(2)).toEqual([expect.stringContaining('。2 か月目からは、開発の長い「後」が多かった。'), expect.stringContaining('. From month 2, “after”, with the longer project, had more,')]);
  });

  it('ほかの条件も違えば、理由を書かず、「決められない」と書く。初めに多いのが、開発の短いほうのこともある', () => {
    expect(turnsOf(LESS, FLAT)).toEqual([
      [2, 'pay-cost', '月末の現金は、ここで「前」と逆になった（前 40、後 70）。初めは、「前」が多かった。どの条件のせいかは、ここでは決められない。', 'At this month end, the one with more cash has changed (before 40, after 70). At first, “before” had more. This alone cannot tell which condition is the cause.'],
    ]);
    expect([LESS, FLAT].map((each) => createRun(each).records.filter(({ month, kind }) => month <= 3 && kind === 'pay-cost').map(({ state }) => state.balances.cash / MAN))).toEqual([[110, 70, 10], [120, 40, 60]]);
  });

  it('比べていないとき、開発の月数が同じとき、逆にならないときは、出さない', () => {
    expect(turnsOf(LONG, null)).toEqual([]);
    expect(turnsOf(GROWING, company({ growth: 30 * MAN, paymentLag: 1, capital: 150 * MAN }))).toEqual([]);
    expect(turnsOf(company({ developmentMonths: 4, capital: 1000 * MAN }), FLAT)).toEqual([]);
  });

  it('「利益は、ずっと同じ」は、開発の月数が違う組で出ない。分けて払うことは、開発だけが違い、長いほうの現金が多いときだけ', () => {
    const spreads = (after: Conditions, before: Conditions): readonly (readonly string[])[] => {
      const [run, other] = [createRun(after), createRun(before)];
      return LANGUAGES.map((language) => run.records.flatMap((_, position) => told(explain(run, position, other), language).paragraphs.filter((each) => /開発の長いほうの現金が多い|The longer project spreads/.test(each))));
    };
    expect(spreads(LONG, FLAT)).toEqual([
      ['現金が「前」と分かれた（前 120、後 180）。原価の支払いで動いた額が違う（前 80、後 20）。原価が後の月に分かれるので、初めは、開発の長いほうの現金が多い。'],
      ['Cash splits from “before” here (before 120, after 180). The amount moved at this step (cost payment) differs (before 80, after 20). The longer project spreads its costs over later months, so at first that company has more cash.'],
    ]);
    expect(spreads(FLAT, LONG).map((each) => each.length)).toEqual([1, 1]);
    for (const [after, before] of [[LESS, FLAT], [company({ developmentMonths: 4, growth: 30 * MAN }), FLAT], [GROWING, FLAT], [LONG, LESS]] as const) expect(spreads(after, before)).toEqual([[], []]);
    // 入金が当月末で、支払いが翌月末なら、先に入金で分かれ、開発の長いほうが初めから少ない
    const [quick, slow] = [1, 4].map((developmentMonths) => company({ developmentMonths, receiptLag: 0, paymentLag: 1 })) as [Conditions, Conditions];
    for (const [after, before] of [[slow, quick], [quick, slow]] as const) {
      const [run, other] = [createRun(after), createRun(before)];
      const { kind, position, before: theirs, after: mine } = divergenceOf(run, other, 'cash')!;
      expect([kind, explain(run, position, other).splits.at(-1)!.what, after === slow ? mine < theirs : theirs < mine]).toEqual(['receive', 'cash', true]);
      expect(spreads(after, before)).toEqual([[], []]);
    }
  });

  it('どの組でも、出る月・初めに多いほう・額が、2 つの会社の月末の現金から別に求めたものと同じ', () => {
    const forms = new Set<string>();
    /** 開発だけが違う組と、ほかの条件も違う組。支払いが翌月末の会社、元手が多くて不足しない会社、また逆になる会社も入れる */
    const others: readonly Partial<Conditions>[] = [{}, { paymentLag: 1 }, { growth: 30 * MAN }, { capital: 1000 * MAN }, { capital: 130 * MAN }, { receiptLag: 0, advanceRate: 30 }, { costRate: 55, receiptLag: 1 }, { capital: 600 * MAN, loan: LOAN }];
    const months = [1, 2, 4, 6];
    for (const [number, mine] of others.entries())
      for (const [developmentMonths, theirMonths, theirs] of months.flatMap((a) => months.flatMap((b) => [[a, b, mine], [a, b, others[(number + a + b) % others.length]!]] as const))) {
        const [after, before] = [company({ ...mine, developmentMonths }), company({ ...theirs, developmentMonths: theirMonths })];
        const [run, other] = [createRun(after), createRun(before)];
        /** 月末の現金。どちらかが初めて不足する月より前だけを見る（6.6） */
        const until = Math.min(...[run, other].map(({ records }) => records.find(({ kind }) => kind === 'shortage')?.month ?? 37));
        const closing = ({ records }: Run): readonly number[] => Array.from({ length: until - 1 }, (_, index) => records.filter(({ month }) => month === index + 1).at(-1)!.state.balances.cash);
        const [ends, otherEnds] = [closing(run), closing(other)];
        const signs = ends.map((cash, index) => Math.sign(cash - otherEnds[index]!));
        const since = signs.findIndex((sign) => sign !== 0);
        const month = since < 0 ? -1 : signs.findIndex((sign) => sign === -signs[since]!);
        const isDue = after.developmentMonths !== before.developmentMonths && month >= 0;
        const last = isDue ? run.records.filter((each) => each.month === month + 1).at(-1)!.position : null;
        const turns = run.records.flatMap(({ position }) => { const { turn } = explain(run, position, other); return turn === null ? [] : [{ position, turn }]; });
        check(turns.map(({ position }) => position), last === null ? [] : [last]);
        if (last === null) continue;
        const { reason, ...crossing } = turns[0]!.turn;
        expect(crossing).toEqual({ month: month + 1, since: since + 1, first: signs[since]! > 0 ? 'after' : 'before', before: otherEnds[month], after: ends[month] });
        const onlyDevelopment = JSON.stringify({ ...after, developmentMonths: 0 }) === JSON.stringify({ ...before, developmentMonths: 0 });
        const isLongerFirst = (crossing.first === 'after') === after.developmentMonths > before.developmentMonths;
        expect(reason.kind).toBe(onlyDevelopment && isLongerFirst ? 'longer' : 'unsure');
        forms.add(`${reason.kind} ${crossing.first}`);
      }
    expect([...forms].sort()).toEqual(['longer after', 'longer before', 'unsure after', 'unsure before']);
  });
});
