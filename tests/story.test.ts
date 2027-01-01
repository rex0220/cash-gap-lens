import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type TransactionRecord } from '../src/engine';
import { explain, type Scene } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { man } from '../src/text';
import { company, ENDS, MAN, profitOf } from './helpers';
import { amounts, at, both, check, FLAT, GROWING, LANGUAGES, LOAN, LATES, LONGS, positionOf, told, written } from './stories';

// 解説（UI-03・04、EXP-01、GEN-04・05、BIZ-07、設計書 5.10）。文の中の数を、記録から別に求めたものと比べる。分かれ目の段落は story-split.test.ts、開発が 2 か月以上の会社だけの文は story-long.test.ts

describe('場面ごとの文（UI-03・04、設計書 5.10）', () => {
  it('始まり。用意した現金、売上と伸び、入金が先という仮の決まり（BIZ-02）、使えないこと（GEN-04）', () => {
    expect(both(at(GROWING, 0, 'start'))).toEqual([
      ['始まり・会社を始めた', '元手（会社に入れたお金）200 万円を、現金で用意した。元手は、利益ではない。', '売上は、1 か月目が 100 万円で、毎月 30 万円ずつ増える。原価（仕入れ先に払う代金）は売上の 80% なので、毎月、必ず利益が出る。', '月末は、入金を先、支払いを後にする（仮の決まり）。', '数字は、すべて仮のもの。固定費・税・利息・在庫は入れていない。自分の会社の予測や診断には使えない。'],
      ['Start: The company starts', 'It has 200 of capital (money put into the company) in cash. Capital is not profit.', 'Sales are 100 in month 1 and grow by 30 every month. Costs (paid to the suppliers) are 80% of sales, so every month makes a profit.', 'At the end of a month, money comes in before it goes out (an assumption).', 'All numbers are made up. Fixed costs, taxes, interest and inventory are left out. They cannot forecast or diagnose your own company.'],
    ]);
    const [ja, en] = both(at(company({ capital: 0 }), 0, 'start'));
    expect([ja!.slice(1, 3), en!.slice(1, 3)]).toEqual([
      ['元手（会社に入れたお金）は 0。現金は無い。', '売上は、1 か月目が 100 万円で、その後も毎月同じ。原価（仕入れ先に払う代金）は売上の 80% なので、毎月、必ず利益が出る。'],
      ['Its capital (money put into the company) is 0. It has no cash.', 'Sales are 100 in month 1 and stay the same after that. Costs (paid to the suppliers) are 80% of sales, so every month makes a profit.'],
    ]);
  });

  it('受注と、前金の入金', () => {
    expect(both(at(GROWING, 2, 'order'))).toEqual([
      ['2 か月目・注文を受けた', '130 万円の注文。まだ納品していないので、利益も現金も変わらない。'],
      ['Month 2: An order came in', 'An order for 130. Nothing is delivered yet, so neither profit nor cash changes.'],
    ]);
    expect(both(at(company({ growth: 30 * MAN, advanceRate: 30 }), 2, 'advance'))).toEqual([
      ['2 か月目・前金が入った。現金だけが増えた', '注文の 30% の 39 万円を、先に受け取った。まだ納品していないので、売上ではなく、前受金（納品の前に受け取った代金）になる。'],
      ['Month 2: A deposit came in. Only cash went up', 'The customer paid 30% of the order, 39, in advance. Nothing is delivered yet, so it is not a sale but unearned revenue (paid before delivery).'],
    ]);
  });

  it('納品。代金が入る月と、原価を払う月。前金があれば「残り」。この月に入る会社、来月に払う会社', () => {
    expect(both(at(GROWING, 2, 'deliver'))).toEqual([
      ['2 か月目・納品した。利益だけが増えた', '売上 130 から原価 104 を引いた 26 万円が、利益になった。現金は動いていない。', '代金 130 が入るのは、4 か月目の月末。それまでは、売掛金（まだ入金されていない売上）。', '原価 104 を払うのは、この月の月末。それまでは、買掛金（まだ払っていない代金）。'],
      ['Month 2: Delivered. Only profit went up', 'Sales of 130 minus costs of 104 added 26 to profit. Cash did not move.', 'The 130 comes in at the end of month 4. Until then, it is accounts receivable (sales not yet paid for).', 'The cost of 104 goes out at the end of this month. Until then, it is accounts payable (costs not yet paid).'],
    ]);
    const [ja, en] = both(at(company({ growth: 30 * MAN, advanceRate: 30, receiptLag: 0, paymentLag: 1 }), 2, 'deliver'));
    expect([ja!.slice(2, 4), en!.slice(2, 4)]).toEqual([
      ['代金の残り 91 が入るのは、この月の月末。それまでは、売掛金（まだ入金されていない売上）。', '原価 104 を払うのは、3 か月目の月末。それまでは、買掛金（まだ払っていない代金）。'],
      ['The remaining 91 comes in at the end of this month. Until then, it is accounts receivable (sales not yet paid for).', 'The cost of 104 goes out at the end of month 3. Until then, it is accounts payable (costs not yet paid).'],
    ]);
  });

  it('月末の入金。利益は、納品した月に、もう数えている', () => {
    expect(both(at(FLAT, 3, 'receive'))).toEqual([
      ['3 か月目・1 か月目の代金が入った。現金だけが増えた', '100 万円が入金された。利益が増えないのは、1 か月目に納品したときに、もう数えたため。'],
      ['Month 3: Received payment for month 1. Only cash went up', 'The customer paid 100. Profit did not change, because it was counted at the delivery in month 1.'],
    ]);
    expect(both(at(company({ receiptLag: 0, advanceRate: 10 }), 3, 'receive'))).toEqual([
      ['3 か月目・この月の代金の残りが入った。現金だけが増えた', '90 万円が入金された。利益が増えないのは、この月に納品したときに、もう数えたため。'],
      ['Month 3: Received the rest for this month. Only cash went up', 'The customer paid 90. Profit did not change, because it was counted at the delivery this month.'],
    ]);
  });

  it('借入と返済。借りたお金は利益でなく、返しても利益は減らない', () => {
    const company3 = company({ growth: 30 * MAN, loan: LOAN });
    expect(both(at(company3, 3, 'borrow'))).toEqual([
      ['3 か月目・借りた。現金だけが増えた', '100 万円を借りた。借りたお金は、利益ではない。12 か月目の月末に返す（利息は、計算に入れていない）。'],
      ['Month 3: Borrowed money. Only cash went up', 'The company borrowed 100. Borrowed money is not profit. It is repaid at the end of month 12 (interest is left out).'],
    ]);
    expect(both(at(company3, 12, 'repay')).map((lines) => lines.slice(0, 2))).toEqual([
      ['12 か月目・借りたお金を返した。現金だけが減った', '100 万円を返した。返しても、利益は減らない。'],
      ['Month 12: Repaid the loan. Only cash went down', 'The company repaid 100. Repaying does not reduce profit.'],
    ]);
  });

  it('原価の支払い。代金が入るより何か月早いか、もう入っているか、待ってもらっている額（EXP-01）', () => {
    const body = (changes: Partial<Conditions>, month = 2): readonly (readonly string[])[] => both(at(company({ growth: 30 * MAN, ...changes }), month, 'pay-cost')).map((lines) => lines.slice(1, -1)); // 終わりは、月の合計
    expect(body({})).toEqual([
      ['2 か月目の売上 130 の原価 104 万円を払った。', 'その売上の代金が入るのは、4 か月目の月末。払うほうが、2 か月早い。'],
      ['The company paid 104, the cost of the month 2 sales of 130.', 'The money for those sales comes in at the end of month 4. The cost went out 2 months earlier.'],
    ]);
    expect(body({ receiptLag: 1, advanceRate: 30 }).map((lines) => lines[1])).toEqual(['その売上の代金の残りが入るのは、3 か月目の月末。払うほうが、1 か月早い。', 'The rest of the money for those sales comes in at the end of month 3. The cost went out 1 month earlier.']);
    expect(body({ receiptLag: 0 }).map((lines) => lines[1])).toEqual(['その売上の代金は、もう入っている。', 'The money for those sales has already come in.']);
    expect(body({ paymentLag: 1 })).toEqual([
      ['1 か月目の売上 100 の原価 80 万円を払った。', 'その売上の代金が入るのは、3 か月目の月末。払うほうが、1 か月早い。', 'いま支払いを待ってもらっている 104（買掛金）の分だけ、すき間は小さい。その分が取引先へ移っただけで、取引先の入金は 1 か月遅くなる。'],
      ['The company paid 80, the cost of the month 1 sales of 100.', 'The money for those sales comes in at the end of month 3. The cost went out 1 month earlier.', 'The suppliers are now waiting for 104 (accounts payable). The gap is smaller by only that much, and that part has just moved to them: they get their money one month later.'],
    ]);
    expect(body({ paymentLag: 1, receiptLag: 0 }).map((lines) => lines[2])).toEqual(['いま支払いを待ってもらっている 104（買掛金）の分だけ、現金が多い。その分、取引先の入金は 1 か月遅くなる。', 'The suppliers are now waiting for 104 (accounts payable). Cash is higher by only that much: they get their money one month later.']);
  });

  it('不足。足りない額を題に書き、相手、払う額、いまの現金、利益の累計、「黒字のまま」（UI-04）。足した元手は、仮の続き', () => {
    expect(both(at(GROWING, 3, 'shortage'))).toEqual([
      ['3 か月目・現金が 12 足りず、支払えない', '仕入れ先に払う 128 万円に対し、現金は 116。', 'ここまでの利益の累計は 78 で、黒字のまま。支払っていないので、帳簿は動かない。'],
      ['Month 3: 12 short. The company cannot pay', 'It has to pay the suppliers 128, but has only 116 in cash.', 'Its total profit so far is 78, so it is still profitable. Nothing was paid, so the books do not change.'],
    ]);
    expect(both(at(GROWING, 3, 'top-up'))).toEqual([
      ['3 か月目・原価の支払いのために、元手を足した。現金だけが増えた', '足りない 12 万円を、元手に足した。足りていたらどうなったかを見るための、仮の続き。足した元手は利益ではなく、返さない。'],
      ['Month 3: Added capital for the cost payment. Only cash went up', 'The missing 12 was added as capital, to see what would have happened with enough cash. Added capital is not profit, and it is not paid back.'],
    ]);
    const lender = createRun(company({ capital: 0, receiptLag: 1, loan: { amount: 100 * MAN, borrowMonth: 1, repayMonth: 2 } })); // 2 か月目の返済で足りない
    const found = lender.records.findIndex(({ shortage }) => shortage?.payment === 'repay');
    expect(both(explain(lender, found, null)).map((lines) => lines[1])).toEqual([expect.stringMatching(/^貸し手に返す 100 万円に対し、現金は \S+。$/), expect.stringMatching(/^It has to pay the lender 100, but has only \S+ in cash\.$/)]);
  });

  it('月の終わりと、36 か月の終わり', () => {
    const run = createRun(GROWING);
    const ends = LANGUAGES.map((language) => told(explain(run, positionOf(run, 2, 'pay-cost'), null), language).paragraphs.at(-1));
    expect(ends).toEqual(['2 か月目の合計: 利益 +26、現金 −104。', 'Month 2 in total: profit +26, cash −104.']);
    expect(LANGUAGES.map((language) => told(explain(run, run.records.length - 1, null), language).paragraphs.slice(-2))).toEqual([
      [expect.stringMatching(/^36 か月目の合計: 利益 \+\S+、現金 \+\S+。$/), '36 か月の終わり。'],
      [expect.stringMatching(/^Month 36 in total: profit \+\S+, cash \+\S+\.$/), 'This is the end of the 36 months.'],
    ]);
  });
});
/** 総当たりに使う会社。範囲の端の組、実験、端でない組、開発が 2 か月以上の会社、遅れる代金のある会社 */
const COMPANIES: readonly Conditions[] = [...ENDS, ...LONGS, ...LATES, ...EXPERIMENTS.map(({ conditions }) => conditions), company({ growth: 17 * MAN, costRate: 83, advanceRate: 20, receiptLag: 1, paymentLag: 1, loan: LOAN })];

describe('どの会社の、どの取引でも（UI-03・04、GEN-04・05、BIZ-07、EXP-01）', () => {
  it('題に、動いたほうだけを書く（UI-03）。動いた額、月の合計、まだ入金されていない売上、作りかけの注文が、記録と合う。不足のときの注文は、多くて 7 件。代金が遅れている会社では、8 件', () => {
    const most = { usual: 0, late: 0 };
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      run.records.forEach((record, position) => {
        const story = explain(run, position, null);
        const { moved, entry, monthTotal, isEnd, unpaid, works, splits, turn } = story;
        const [[profit, cash], [earlierProfit, earlierCash]] = [amounts(record), amounts(run.records[position - 1])];
        if (moved.profit !== profit - earlierProfit || moved.cash !== cash - earlierCash || entry !== record.entry || isEnd !== (position === run.records.length - 1)) throw new Error(`${JSON.stringify(conditions)} の ${position}`);
        if (moved.profit !== 0 && moved.cash !== 0) throw new Error('利益と現金が、一緒に動く取引は無い');
        const [ja, en] = LANGUAGES.map((language) => told(story, language).title) as [string, string];
        const said = position === 0 || (moved.profit === 0 && moved.cash === 0) ? [null, null] : moved.profit !== 0 ? ['利益だけが増えた', 'Only profit went up'] : moved.cash > 0 ? ['現金だけが増えた', 'Only cash went up'] : ['現金だけが減った', 'Only cash went down'];
        check([/(?:利益|現金)だけが\S+/.exec(ja)?.[0] ?? null, /Only .+/.exec(en)?.[0] ?? null], said);
        const isMonthEnd = record.month > 0 && run.records[position + 1]?.month !== record.month;
        const last = run.records.filter(({ month }) => month < record.month).at(-1);
        check(monthTotal, isMonthEnd ? { profit: profit - amounts(last)[0], cash: cash - amounts(last)[1] } : null);
        check([splits, turn], [[], null]); // 比べていない
        if (record.kind !== 'shortage') return check([unpaid, works], [[], []]);
        // STP-04: 納品したのに、まだ入金の記録が無い注文と、受けたのに、まだ納品の記録が無い注文を、別に数える
        const upTo = run.records.slice(0, position + 1);
        const waiting = upTo.filter(({ kind, deal }) => kind === 'deliver' && !upTo.some((other) => (other.kind === 'receive' || other.kind === 'receive-late') && other.deal === deal));
        // UI-26: 「入金の遅れ」の記録がもうある注文だけが、予定の月を過ぎている
        expect(unpaid.map(({ deal, delivery, isOverdue }) => [deal, delivery, isOverdue])).toEqual(waiting.map(({ deal, position: delivery }) => [deal, delivery, upTo.some((other) => other.kind === 'late' && other.deal === deal)]));
        const making = conditions.developmentMonths === 1 ? [] : upTo.filter(({ kind, month }) => kind === 'order' && !upTo.some((other) => other.kind === 'deliver' && other.deal === month));
        expect(works.map(({ deal, order }) => [deal, order])).toEqual(making.map(({ month, position: order }) => [month, order]));
        expect(works.reduce((sum, { amount }) => sum + amount, 0)).toBe(record.state.balances.workInProgress);
        expect(unpaid.length + works.length).toBeGreaterThan(0);
        const key = conditions.delay === null ? 'usual' : 'late';
        most[key] = Math.max(most[key], unpaid.length + works.length);
        expect(unpaid.reduce((sum, { amount }) => sum + amount, 0)).toBe(record.state.balances.receivable);
      });
    }
    expect(most).toEqual({ usual: 7, late: 8 });
  });

  it('2 つの言語で、同じ数が、同じだけ出る（UI-06）。日本語の文には、金額の単位が必ずある', () => {
    const numbers = (text: string): readonly string[] => [...(text.match(/[+−]?\d+(?:,\d{3})*(?:\.\d+)?%?/g) ?? [])].sort();
    const scenes = new Set<Scene['kind']>();
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      const other = createRun(FLAT);
      run.records.forEach((record, position) => {
        const story = explain(run, position, other);
        const [ja, en] = [written(story, 'ja'), written(story, 'en')];
        scenes.add(story.scene.kind);
        // 英語の「one month later」は、数字で書かない
        const later = 'waiting' in story.scene && story.scene.waiting !== null ? ['1'] : [];
        if (numbers(ja).join(' ') !== [...numbers(en), ...later].sort().join(' ')) throw new Error(`${ja}\n${en}`);
        check([ja.includes('万円'), /[ぁ-んァ-ヶ一-龠、。（）「」]/.test(en)], [true, false]);
        if (/ {2}| [.,]|[a-z)]\.[A-Z]/.test(en)) throw new Error(`文と文の間が空いていない: ${en}`);
        if (/倒産|破産|bankrupt|insolven|おすすめ|べき|ましょう|ください|良い|よい方法|せいで|遅れのせい|守らな|約束|should|recommend|please|because of the delay|fault|promise/i.test(`${ja}\n${en}`)) throw new Error(`言い切り、勧め、良し悪し: ${ja}\n${en}`); // BIZ-07、GEN-04・EXP-01。遅れのせいとも、取引先が悪いとも書かない（EXP-08、UI-26）
      });
    }
    expect(scenes.size).toBe(14);
  });

  it('支払いが翌月末なら、どの支払いでも、取引先の入金が遅くなることを書く。待ってもらっている額は、当月末に払うときとの、すき間の差と同じ（EXP-01）', () => {
    let checked = 0;
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      const sooner = createRun({ ...conditions, paymentLag: 0 });
      /** その月の、支払いの直後の、元手＋利益と現金の差 */
      const gap = ({ state: { balances } }: TransactionRecord): number => balances.capital + profitOf(balances) - balances.cash;
      for (const record of run.records) {
        if (record.kind !== 'pay-cost') continue;
        const story = explain(run, record.position, null);
        if (!('waiting' in story.scene)) throw new Error('原価の支払いの場面でない');
        const { waiting } = story.scene;
        const text = written(story, 'ja');
        // 開発が 1 か月で、当月末に入る会社では、すき間が無いか、前金の分だけマイナス。代金が遅れている間だけは、すき間がある（8.9）
        const { receiptLag, developmentMonths, paymentLag, delay } = conditions;
        const isWaiting = delay !== null && record.month >= delay.deal && record.month < delay.deal + delay.months;
        check([text.includes('取引先の入金は 1 か月遅くなる'), text.includes('その分が取引先へ移っただけ')], [paymentLag === 1, paymentLag === 1 && (receiptLag > 0 || developmentMonths > 1 || isWaiting)]);
        if (waiting === null) continue;
        const paidSooner = sooner.records.find(({ month, kind }) => month === record.month && kind === 'pay-cost')!;
        check([waiting.amount, text.includes(`待ってもらっている ${man(waiting.amount)}（買掛金）の分だけ`)], [gap(paidSooner) - gap(record), true]);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });

  it('専門の言葉には、場面の中で、短い説明を付ける（GEN-05）', () => {
    const terms = [['売掛金（', 'accounts receivable ('], ['買掛金（', 'accounts payable ('], ['前受金（', 'unearned revenue (']] as const;
    const scenes = [at(FLAT, 1, 'deliver'), at(FLAT, 1, 'deliver'), at(company({ advanceRate: 10 }), 1, 'advance')] as const;
    terms.forEach(([ja, en], index) => expect([written(scenes[index]!, 'ja'), written(scenes[index]!, 'en')]).toEqual([expect.stringContaining(ja), expect.stringContaining(en)]));
  });
});
