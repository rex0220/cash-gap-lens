import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, divergenceOf, type Kind, type Run, type TransactionRecord } from '../src/engine';
import { explain, type Scene, type Story } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { type Language, man, TEXTS, tellStory } from '../src/text';
import { company, ENDS, MAN, profitOf } from './helpers';

// 解説（UI-03・04、EXP-01、GEN-04・05、BIZ-07、設計書 5.10）。文の中の数を、記録から別に求めたものと比べる

const LANGUAGES = ['ja', 'en'] as const satisfies readonly Language[];
const FLAT = company();
const GROWING = company({ growth: 30 * MAN });
const LOAN = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };

const told = (story: Story, language: Language) => tellStory(story, TEXTS[language]);
const written = (story: Story, language: Language): string => {
  const { title, paragraphs } = told(story, language);
  return [title, ...paragraphs].join('\n');
};
const positionOf = ({ records }: Run, month: number, kind: Kind): number => {
  const found = records.findIndex((record) => record.month === month && record.kind === kind);
  if (found < 0) throw new Error(`記録がない: ${month} ${kind}`);
  return found;
};
/** 条件の会社の、ある月の、ある取引の解説 */
const at = (conditions: Conditions, month: number, kind: Kind, before: Conditions | null = null): Story => {
  const run = createRun(conditions);
  return explain(run, positionOf(run, month, kind), before && createRun(before));
};
const both = (story: Story): readonly (readonly string[])[] => LANGUAGES.map((language) => written(story, language).split('\n'));

/** 記録の後の利益の累計と、現金 */
const amounts = (record: TransactionRecord | undefined): readonly [number, number] => (record === undefined ? [0, 0] : [profitOf(record.state.balances), record.state.balances.cash]);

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

/** 総当たりに使う会社。範囲の端の組、7 つの実験、端でない組 */
const COMPANIES: readonly Conditions[] = [...ENDS, ...EXPERIMENTS.map(({ conditions }) => conditions), company({ growth: 17 * MAN, costRate: 83, advanceRate: 20, receiptLag: 1, paymentLag: 1, loan: LOAN })];

describe('どの会社の、どの取引でも（UI-03・04、GEN-04・05、BIZ-07、EXP-01）', () => {
  it('動いた額、月の合計、まだ入金されていない売上が、記録と合う', () => {
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      run.records.forEach((record, position) => {
        const { moved, entry, monthTotal, isEnd, unpaid, splits } = explain(run, position, null);
        const [[profit, cash], [earlierProfit, earlierCash]] = [amounts(record), amounts(run.records[position - 1])];
        if (moved.profit !== profit - earlierProfit || moved.cash !== cash - earlierCash || entry !== record.entry || isEnd !== (position === run.records.length - 1)) throw new Error(`${JSON.stringify(conditions)} の ${position}`);
        const isMonthEnd = record.month > 0 && run.records[position + 1]?.month !== record.month;
        const last = run.records.filter(({ month }) => month < record.month).at(-1);
        expect(monthTotal).toEqual(isMonthEnd ? { profit: profit - amounts(last)[0], cash: cash - amounts(last)[1] } : null);
        expect(splits).toEqual([]); // 比べていない
        if (record.kind !== 'shortage') return void expect(unpaid).toEqual([]);
        // STP-04: 納品したのに、まだ入金の記録が無い注文を、別に数える
        const upTo = run.records.slice(0, position + 1);
        const waiting = upTo.filter(({ kind, deal }) => kind === 'deliver' && !upTo.some((other) => other.kind === 'receive' && other.deal === deal));
        expect(unpaid.map(({ deal, delivery }) => [deal, delivery])).toEqual(waiting.map(({ deal, position: delivery }) => [deal, delivery]));
        expect(unpaid.length).toBeGreaterThan(0);
        expect(unpaid.reduce((sum, { amount }) => sum + amount, 0)).toBe(record.state.balances.receivable);
      });
    }
  });

  it('2 つの言語で、同じ数が、同じだけ出る（UI-06）。日本語の文には、金額の単位が必ずある', () => {
    const numbers = (text: string): readonly string[] => [...(text.match(/[+−]?\d+(?:,\d{3})*(?:\.\d+)?%?/g) ?? [])].sort();
    const scenes = new Set<Scene['kind']>();
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      const other = createRun(FLAT);
      run.records.forEach((record, position) => {
        if (record.month > 13 && record.month < 36) return;
        const story = explain(run, position, other);
        const [ja, en] = [written(story, 'ja'), written(story, 'en')];
        scenes.add(story.scene.kind);
        // 英語の「one month later」は、数字で書かない
        const later = story.scene.kind === 'pay-cost' && story.scene.waiting !== null ? ['1'] : [];
        if (numbers(ja).join(' ') !== [...numbers(en), ...later].sort().join(' ')) throw new Error(`${ja}\n${en}`);
        expect(ja).toContain('万円');
        expect(en).not.toMatch(/[ぁ-んァ-ヶ一-龠、。（）「」]/);
        expect(`${ja}\n${en}`).not.toMatch(/倒産|破産|bankrupt|insolven|おすすめ|べき|ましょう|ください|良い|よい方法|should|recommend|please/i); // BIZ-07、GEN-04・EXP-01
        expect(en).not.toMatch(/ {2}| [.,]|[a-z)]\.[A-Z]/); // 文と文の間が空いている
      });
    }
    expect(scenes.size).toBe(10);
  });

  it('題に、動いたほうだけを書く。何も動かなければ書かない（UI-03）', () => {
    for (const conditions of COMPANIES) {
      const run = createRun(conditions);
      for (const position of run.records.keys()) {
        const story = explain(run, position, null);
        const { profit, cash } = story.moved;
        const [ja, en] = LANGUAGES.map((language) => told(story, language).title) as [string, string];
        const expected = story.scene.kind === 'start' || (profit === 0 && cash === 0) ? [null, null] : profit !== 0 ? ['利益だけが増えた', 'Only profit went up'] : cash > 0 ? ['現金だけが増えた', 'Only cash went up'] : ['現金だけが減った', 'Only cash went down'];
        expect([/(?:利益|現金)だけが\S+/.exec(ja)?.[0] ?? null, /Only .+/.exec(en)?.[0] ?? null]).toEqual(expected);
        if (profit !== 0 && cash !== 0) throw new Error('利益と現金が、一緒に動く取引は無い');
      }
    }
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
        if (story.scene.kind !== 'pay-cost') throw new Error('原価の支払いの場面でない');
        const { waiting } = story.scene;
        const text = written(story, 'ja');
        expect(text.includes('取引先の入金は 1 か月遅くなる')).toBe(conditions.paymentLag === 1);
        expect(text.includes('その分が取引先へ移っただけ')).toBe(conditions.paymentLag === 1 && conditions.receiptLag > 0); // 当月末に入る会社では、すき間が無いか、前金の分だけマイナス
        if (waiting === null) continue;
        const paidSooner = sooner.records.find(({ month, kind }) => month === record.month && kind === 'pay-cost')!;
        expect(waiting.amount).toBe(gap(paidSooner) - gap(record));
        expect(text).toContain(`待ってもらっている ${man(waiting.amount)}（買掛金）の分だけ`);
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

describe('分かれ目の段落（CMP-04・06、設計書 5.10）', () => {
  /** 分かれ目へ移った所の、分かれ目の段落 */
  const splitAt = (after: Conditions, before: Conditions, what: 'cash' | 'profit'): readonly string[] => {
    const [run, other] = [createRun(after), createRun(before)];
    const { position } = divergenceOf(run, other, what)!;
    const word = { cash: ['現金が「前」と', 'Cash splits', '初めの元手が', 'The starting capital'], profit: ['利益が「前」と', 'Profit splits'] }[what];
    return LANGUAGES.map((language) => {
      const { paragraphs } = told(explain(run, position, other), language);
      const index = paragraphs.findIndex((each) => word.some((start) => each.startsWith(start)));
      expect(index, '1 段落目のすぐ次か、利益の分かれ目の次').toBeGreaterThan(0);
      return paragraphs[index]!;
    });
  };

  it('どちらにもある取引。伸びる会社の、利益と現金（EXP-03）', () => {
    expect(splitAt(GROWING, FLAT, 'profit')).toEqual(['利益が「前」と分かれた（前 40、後 46）。納品で増えた利益が違う（前 20、後 26）。', 'Profit splits from “before” here (before 40, after 46). The profit added at this step (delivery) differs (before 20, after 26).']);
    expect(splitAt(GROWING, FLAT, 'cash')).toEqual(['現金が「前」と分かれた（前 40、後 16）。原価の支払いで動いた額が違う（前 80、後 104）。利益は多い（前 40、後 46）のに、払う額も多いので、現金は少ない。', 'Cash splits from “before” here (before 40, after 16). The amount moved at this step (cost payment) differs (before 80, after 104). Profit is higher (before 40, after 46), but the payment is larger too, so cash is lower.']);
  });

  it('片方だけにある取引と、始まり。伸びと原価の割合が同じなら「ずっと同じ」', () => {
    expect(splitAt(company({ growth: 30 * MAN, loan: LOAN }), GROWING, 'cash')).toEqual([expect.stringMatching(/^現金が「前」と分かれた（前 116、後 216）。「後」だけに、借入があった。利益は、ずっと同じ。$/), 'Cash splits from “before” here (before 116, after 216). Only “after” had this: borrowing. Profit is the same all the way.']);
    expect(splitAt(company({ growth: 30 * MAN, paymentLag: 1 }), GROWING, 'cash')).toEqual(['現金が「前」と分かれた（前 120、後 200）。「前」だけに、原価の支払いがあった。利益は、ずっと同じ。', 'Cash splits from “before” here (before 120, after 200). Only “before” had this: cost payment. Profit is the same all the way.']);
    expect(splitAt(company({ capital: 100 * MAN }), FLAT, 'cash')).toEqual(['初めの元手が「前」と違う（前 200、後 100）。利益は、ずっと同じ。', 'The starting capital differs from “before” (before 200, after 100). Profit is the same all the way.']);
    expect(splitAt(company({ capital: 100 * MAN, growth: 30 * MAN }), FLAT, 'cash')).toEqual(['初めの元手が「前」と違う（前 200、後 100）。', 'The starting capital differs from “before” (before 200, after 100).']); // 始まりで、「ここまで同じ」や「決められない」とは書かない
  });

  it('「ここまで同じ」。元手 70 で、伸び 0 と、伸び 30・前金 10% では、利益はこの後で分かれる（CMP-06）', () => {
    const [ja, en] = splitAt(company({ capital: 70 * MAN, growth: 30 * MAN, advanceRate: 10 }), company({ capital: 70 * MAN }), 'cash');
    expect([ja, en]).toEqual([expect.stringMatching(/利益は、ここまで同じ。どの条件のせいかは、ここでは決められない。$/), expect.stringMatching(/Profit is the same so far\. This alone cannot tell which condition is the cause\.$/)]);
  });

  it('利益が前に分かれて、いまちょうど同じなら、「ここまで同じ」と書かない。前後を逆にしても同じ（CMP-04）', () => {
    const pair = [company({ costRate: 78, paymentLag: 1 }), company({ growth: 20 * MAN, paymentLag: 1 })] as const;
    for (const [before, after] of [pair, [pair[1], pair[0]] as const]) {
      const [run, other] = [createRun(after), createRun(before)];
      expect((['profit', 'cash'] as const).map((what) => divergenceOf(run, other, what)).map((each) => [each!.month, each!.kind])).toEqual([[1, 'deliver'], [2, 'pay-cost']]);
      expect([run, other].map(({ records }) => records.filter(({ month, kind }) => month <= 2 && kind === 'deliver').map(({ state }) => profitOf(state.balances) / MAN)).map(String).sort()).toEqual(['20,44', '22,44']);
      const [ja, en] = splitAt(after, before, 'cash');
      expect([ja, en]).toEqual([expect.stringMatching(/。いまの利益の累計は、同じ。どの条件のせいかは、ここでは決められない。$/), expect.stringMatching(/ Total profit is the same now\. This alone cannot tell/)]);
      expect(ja + en!).not.toMatch(/ここまで同じ|so far/);
    }
  });

  /** 分かれ目が、いろいろな形で出る組 */
  const COMPARED = [FLAT, GROWING, ...EXPERIMENTS.map(({ conditions }) => conditions), ...[{ costRate: 95 }, { costRate: 50, growth: 50 * MAN }, { capital: 70 * MAN }, { capital: 70 * MAN, growth: 30 * MAN, advanceRate: 10 }, { receiptLag: 0, paymentLag: 1 }, { receiptLag: 1, advanceRate: 50, costRate: 60 }, { loan: LOAN }, { loan: { ...LOAN, amount: 50 * MAN }, costRate: 81 }, { capital: 1000 * MAN, growth: 5 * MAN, paymentLag: 1 }, { costRate: 78, paymentLag: 1 }, { growth: 20 * MAN, paymentLag: 1 }].map(company)];

  it('どの組でも、書いた額が、その取引の動きと合う。書くのは、起きたことだけ', () => {
    const [forms, comparisons] = [new Set<string>(), new Set<string>()];
    const unsure = [TEXTS.ja.story.unsure, TEXTS.en.story.unsure];
    for (const after of COMPARED)
      for (const before of COMPARED) {
        const [run, other] = [createRun(after), createRun(before)];
        const monthly = [run, other].map(({ records }) => records.filter(({ kind }) => kind === 'deliver').map(({ state }) => profitOf(state.balances)));
        const isAlwaysSame = monthly[0]!.join() === monthly[1]!.join();
        const differing = (Object.keys(after) as (keyof Conditions)[]).filter((key) => JSON.stringify(after[key]) !== JSON.stringify(before[key])).length;
        const stories = run.records.map((_, position) => explain(run, position, other));
        for (const what of ['profit', 'cash'] as const) {
          const divergence = divergenceOf(run, other, what);
          expect(stories.flatMap((story, position) => (story.splits.some((split) => split.what === what) ? [position] : []))).toEqual(divergence === null ? [] : [divergence.position]);
          if (divergence === null) continue;
          const { position, who, kind } = divergence;
          const split = stories[position]!.splits.find((each) => each.what === what)!;
          forms.add(kind === 'start' ? 'start' : who);
          /** 分かれる前の、2 つに共通の値 */
          const common = amounts(run.records[who === 'before' ? position : position - 1])[what === 'profit' ? 0 : 1];
          const sign = kind === 'pay-cost' || kind === 'repay' ? -1 : 1;
          if (kind === 'start') expect([split.before, split.after, split.moved]).toEqual([before.capital, after.capital, null]);
          else if (who === 'both') expect([common + sign * split.moved!.before, common + sign * split.moved!.after]).toEqual([split.before, split.after]);
          else expect([split.moved, who === 'after' ? split.before : split.after]).toEqual([null, common]);

          // 利益の比べ方は、現金の分かれ目にだけ添える
          const earned = other.records.filter(({ month, kind: each }) => each === 'deliver' && (month < divergence.month || (month === divergence.month && kind !== 'advance'))).at(-1); // 前金が入るのは、その月の納品の前
          const profits = { before: amounts(earned)[0], after: amounts(run.records[position])[0] };
          if (what === 'profit') expect(split.profit).toBeNull();
          else if (isAlwaysSame) expect(split.profit).toBe('always');
          else if (kind === 'start') expect(split.profit).toBeNull();
          else if (split.profit === 'so-far' || split.profit === 'now') {
            expect(profits.before).toBe(profits.after);
            // 「ここまで同じ」は、それまでのどの納品の後でも、同じときだけ
            const [mine, theirs] = monthly.map((all) => all.slice(0, earned?.month ?? 0).join());
            expect(split.profit).toBe(mine === theirs ? 'so-far' : 'now');
          }
          else if (split.profit !== null) {
            expect(split.profit).toEqual({ kind: 'more', ...profits });
            expect([kind, who, split.after < split.before, profits.after > profits.before]).toEqual(['pay-cost', 'both', true, true]); // 「後」が払って、現金を減らしている
          } else expect(profits.before).not.toBe(profits.after);
          if (what === 'cash') comparisons.add(typeof split.profit === 'string' ? split.profit : split.profit === null ? 'none' : split.profit.kind);
        }
        for (const { story, language } of stories.flatMap((each) => (each.splits.length === 0 ? [] : LANGUAGES.map((name) => ({ story: each, language: name }))))) {
          const { paragraphs } = told(story, language);
          const plain = told({ ...story, splits: [], hasManyDifferences: false }, language).paragraphs;
          expect([paragraphs[0], ...paragraphs.slice(1 + story.splits.length)]).toEqual(plain); // 1 段落目のすぐ次に入る
          const added = paragraphs.slice(1, 1 + story.splits.length).join('\n');
          for (const { before: a, after: b } of story.splits) expect(added).toContain(language === 'ja' ? `（前 ${man(a)}、後 ${man(b)}）` : `(before ${man(a)}, after ${man(b)})`);
          expect(added.split(unsure[LANGUAGES.indexOf(language)]!).length - 1).toBe(differing > 1 && story.month > 0 ? 1 : 0); // CMP-06。2 つの分かれ目が重なっても 1 回
        }
      }
    expect([forms, comparisons]).toEqual([new Set(['start', 'both', 'after', 'before']), new Set(['always', 'so-far', 'now', 'more', 'none'])]);
  });

  it('同じ所へ移る 2 つの分かれ目は、利益、現金の順に、続けて書く', () => {
    const [run, other] = [createRun(company({ costRate: 70, paymentLag: 1 })), createRun(FLAT)];
    const { splits, scene } = explain(run, positionOf(run, 1, 'deliver'), other);
    expect([scene.kind, splits.map(({ what, who, kind }) => [what, who, kind])]).toEqual(['deliver', [['profit', 'both', 'deliver'], ['cash', 'before', 'pay-cost']]]);
  });

  it('題と本文は、比べているかどうかで変わらない（AD-19）', () => {
    const run = createRun(GROWING);
    for (const position of run.records.keys()) {
      const [alone, compared] = [null, createRun(FLAT)].map((before) => explain(run, position, before));
      expect({ ...compared, splits: [], hasManyDifferences: false }).toEqual(alone);
    }
  });
});
