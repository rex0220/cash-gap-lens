import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES, createRun } from '../src/engine';
import { explain, type GuideFacts, paymentAt } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { isLanguage, LANGUAGES, languageFor, tellStory, TEXTS } from '../src/text';
import { company, ENDS, endsWith, MAN } from './helpers';
import { LATES } from './stories';

// 2 つの言語の文（UI-06、設計書 5.8・5.10）。解説の、場面ごとの文は story.test.ts

const KINDS = ['start', 'order', 'advance', 'work', 'deliver', 'receive', 'late', 'receive-late', 'borrow', 'pay-cost', 'repay', 'shortage', 'top-up'] as const;
const [ONE, TWO, THREE, FOUR] = ['〈1〉', '〈2〉', '〈3〉', '〈4〉'];

/** 見どころに渡すもの（円）。入れた数が、文に残るかは guide.test.ts で見る */
const FACTS: GuideFacts = { growth: 20 * MAN, advanceRate: 30, developmentMonths: 4, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 }, late: { deal: 6, amount: 100 * MAN, due: 8, receipt: 9 }, before: { month: 3, short: 12 * MAN } };

/** 目印の文字を並べて渡せない関数と、渡すもの。取引の種類、月や額の並び、`null` を受け取る */
const ARGUMENTS: Readonly<Record<string, readonly (readonly unknown[])[]>> = {
  '.at': KINDS.flatMap((kind) => (kind === 'shortage' || kind === 'top-up' ? [[ONE, kind, 'pay-cost'], [ONE, kind, 'repay']] : [[ONE, kind, null]])),
  '.in': KINDS.map((kind) => [ONE, kind]),
  '.outcome.short': [[ONE, 'pay-cost', TWO], [ONE, 'repay', TWO]],
  '.outcome.enough': [[ONE, [TWO]], [ONE, [TWO, THREE]]],
  '.outcome.limit.limit': [[ONE, true], [ONE, false]],
  '.versus.stoppedAt': [[ONE, 'pay-cost'], [ONE, 'repay']],
  '.versus.crossing': [[ONE, TWO, 'before', THREE, FOUR], [ONE, TWO, 'after', THREE, FOUR], [ONE, 1, 'before', THREE, FOUR], [ONE, 1, 'after', THREE, FOUR]],
  '.versus.noCrossing': [[true], [false]],
  '.versus.lines': [[true], [false]],
  '.versus.noSplit.profit': [[true], [false]],
  '.versus.noSplit.cash': [[true], [false]],
  '.gaze.short': [[ONE, 'pay-cost', TWO], [ONE, 'repay', TWO]],
  '.flow.longRow': [[ONE, TWO, [THREE], FOUR, true], [ONE, TWO, [THREE], FOUR, false]],
  '.story.toDelivery': [[ONE, TWO, true], [ONE, TWO, false]],
  '.story.toLot': [[ONE, TWO, true], [ONE, TWO, false]],
  '.gap.name': [[ONE, TWO, THREE, FOUR, true], [ONE, TWO, THREE, null, false]],
  '.values.needed.more': [[ONE, TWO], [ONE, null]],
  '.values.needed.tooMuch': [[ONE, TWO, THREE], [ONE, TWO, null]],
  '.month': [[ONE], [0]],
  '.story.heading': [[ONE, TWO], [0, TWO]],
  ...Object.fromEntries(EXPERIMENTS.map(({ id }) => [`.guide.looks.${id}`, [[FACTS]]])),
};
/** 文を、すべて集める */
const texts = (value: unknown, at = ''): readonly (readonly [at: string, text: string])[] => {
  if (typeof value === 'string') return [[at, value]];
  if (value === null || at === '.story.scene' || at === '.story.split' || at === '.story.turn' || at === '.story.managed') return [];
  if (typeof value !== 'function') return Object.entries(value as object).flatMap(([key, inner]) => texts(inner, `${at}.${key}`));
  const write = value as (...values: readonly unknown[]) => string;
  return (ARGUMENTS[at] ?? [[ONE, TWO, THREE, FOUR]]).map((values, index) => [`${at}/${index}`, write(...values)]);
};
const [ja, en] = [texts(TEXTS.ja), texts(TEXTS.en)];

describe('言語の選び方（UI-06）', () => {
  it('ブラウザーの言語が日本語なら日本語、ほかは英語で始める', () => {
    expect(['ja', 'ja-JP', 'JA', 'en-US', 'fr', 'jam', ''].map(languageFor)).toEqual(['ja', 'ja', 'ja', 'en', 'en', 'en', 'en']);
    expect(['ja', 'en', 'fr', null, 'toString'].map(isLanguage)).toEqual([true, true, false, false, false]);
    expect(Object.keys(TEXTS)).toEqual(Object.keys(LANGUAGES));
  });
});

describe('2 つの言語の文（UI-06）', () => {
  it('同じ場所に、空でない文がある', () => {
    expect(en.map(([at]) => at)).toEqual(ja.flatMap(([at]) => (at === '.story.entry' ? ['.story.unit', at] : [at]))); // 解説の行の端の単位は、英語にだけある（5.8）
    expect(ja.length).toBeGreaterThan(200);
    // 文と文の間だけは、日本語では何も入れない
    for (const [at, text] of [...ja, ...en]) if (at !== '.space') expect(text.trim(), at).not.toBe('');
  });

  it('英語の文に、日本語の字が残らない。日本語の文は、題名などのほかは、日本語で書いてある', () => {
    for (const [at, text] of en) expect(text, at).not.toMatch(/[ぁ-んァ-ヶ一-龠、。（）「」]/);
    const plain = ja.filter(([, text]) => !/[ぁ-んァ-ヶ一-龠]/.test(text)).map(([at]) => at);
    expect(plain).toEqual(['.title', '.space', '.comma', '.controls.run', '.controls.pause', '.controls.stepBack', '.controls.step', '.controls.speeds.1', '.controls.speeds.2', '.controls.speeds.0.5', '.controls.reset', '.outcome.between', '.versus.splitName/0', '.versus.stop']);
  });

  it('渡した値を、どちらの言語でも捨てない', () => {
    const marks = (text: string): string => [...new Set(text.match(/〈\d〉/g))].sort().join('');
    const other = new Map(en);
    for (const [at, text] of ja) expect(marks(other.get(at)!), at).toBe(marks(text));
    for (const [at, text] of ja) for (const mark of (ARGUMENTS[at.split('/')[0]!]?.[Number(at.split('/')[1])] ?? []).flat().filter((value) => [ONE, TWO, THREE, FOUR].includes(value as string))) expect(text, at).toContain(mark);
  });

  it('単位が、どの言語でも、結末の 1 行、図、式の欄、値の欄の読み上げにある（UI-06）', () => {
    for (const { unit, unitIs, outcome, gap, flow } of [TEXTS.ja, TEXTS.en]) {
      expect(unitIs).toMatch(/^(?:単位|unit)$/);
      for (const text of [outcome.lead, gap.name('1', '2', '3', null, false), flow.name(1, '2', 3, '4')]) expect(text).toContain(unit);
    }
    expect([TEXTS.ja.unit, TEXTS.en.unit, TEXTS.en.story.unit]).toEqual(['万円', '¥10,000', '(unit: ¥10,000)']);
  });

  it('英語の勘定科目は、教科書で広く使われる言い方にそろえる（UI-06、設計書 5.10）', () => {
    expect(TEXTS.en.story.accounts).toEqual({ cash: 'Cash', receivable: 'Accounts receivable', workInProgress: 'Work in progress', costOfSales: 'Cost of goods sold', payable: 'Accounts payable', advances: 'Unearned revenue', loan: 'Loans payable', capital: 'Capital (money put in)', sales: 'Sales' });
    // 3 つの表、式の欄、「比べる」でも、同じ言葉を使う
    for (const { story, equation, values, versus } of [TEXTS.ja, TEXTS.en]) {
      const { cash, receivable, workInProgress, payable, advances, loan } = story.accounts;
      for (const terms of [equation.terms, values.balanceSheet]) expect([terms.cash, terms.receivable, terms.payable, terms.advances, terms.loan]).toEqual([cash, receivable, payable, advances, loan]);
      expect([versus.rows.cash, versus.rows.receivable, versus.rows.profit]).toEqual([cash, receivable, equation.terms.profit]);
      expect([values.balanceSheet.workInProgress, versus.rows.workInProgress]).toEqual([workInProgress, equation.terms.workInProgress]);
      expect([values.profitAndLoss.sales, values.profitAndLoss.costOfSales]).toEqual([story.accounts.sales, story.accounts.costOfSales]);
    }
  });

  it('仕掛品は、図・式の欄・「比べる」では「作りかけ」、仕訳と貸借対照表では「仕掛品（作りかけ）」。英語は、どちらも work in progress（P27、設計書 6.8）', () => {
    expect([TEXTS.ja, TEXTS.en].map(({ equation, values }) => [equation.terms.workInProgress, values.balanceSheet.workInProgress, equation.hints.workInProgress])).toEqual([['作りかけ', '仕掛品（作りかけ）', '納品前の原価'], ['Work in progress', 'Work in progress', 'pre-delivery costs']]);
  });

  it('いる所の名前と、解説の題は、1 つの会社の中で重ならない。同じ月に 2 回不足しても、どの支払いかで分かる（STP-06、UI-03・12、設計書 5.14）', () => {
    let twice = 0;
    for (const conditions of [...EXPERIMENTS.map((each) => each.conditions), ...ENDS]) {
      const run = createRun(conditions);
      const months = run.records.flatMap(({ kind, month }) => (kind === 'shortage' ? [month] : []));
      const isTwice = new Set(months).size < months.length;
      if (isTwice) twice += 1;
      for (const text of [TEXTS.ja, TEXTS.en]) {
        expect(new Set(run.records.map(({ month, kind }, position) => text.at(month, kind, paymentAt(run, position)))).size).toBe(run.records.length);
        if (isTwice) expect(new Set(run.records.map((_, position) => tellStory(explain(run, position, null), text).title)).size).toBe(run.records.length);
      }
    }
    expect(twice).toBe(18);
    const run = createRun(company({ capital: 0, loan: { amount: 80 * MAN, borrowMonth: 1, repayMonth: 2 } })); // 足りない額まで同じになる
    const names = [7, 8, 10, 11].map((position) => [TEXTS.ja, TEXTS.en].map((text) => [text.at(2, run.records[position]!.kind, paymentAt(run, position)), tellStory(explain(run, position, null), text).title]));
    expect(names).toEqual([
      [['2 か月目・原価の支払いで不足', '2 か月目・現金が 80 足りず、支払えない'], ['Month 2: short at the cost payment', 'Month 2: 80 short. The company cannot pay']],
      [['2 か月目・足した元手（原価の支払い）', '2 か月目・原価の支払いのために、元手を足した。現金だけが増えた'], ['Month 2: capital added (cost payment)', 'Month 2: Added capital for the cost payment. Only cash went up']],
      [['2 か月目・返済で不足', '2 か月目・現金が 80 足りず、借りたお金を返せない'], ['Month 2: short at the repayment', 'Month 2: 80 short. The company cannot repay the loan']],
      [['2 か月目・足した元手（返済）', '2 か月目・返済のために、元手を足した。現金だけが増えた'], ['Month 2: capital added (repayment)', 'Month 2: Added capital for the repayment. Only cash went up']],
    ]);
  });

  it('開発が 2 か月以上の会社でも、遅れる代金のある会社でも、いる所の名前と、解説の題は、1 つの会社の中で重ならない', () => {
    for (const developmentMonths of [2, 4, 6])
      for (const conditions of [...endsWith(developmentMonths).filter((_, index) => index % 11 === developmentMonths), ...LATES.filter((each) => each.developmentMonths === developmentMonths - 1)]) {
        const run = createRun(conditions);
        for (const text of [TEXTS.ja, TEXTS.en]) {
          expect(new Set(run.records.map(({ month, kind }, position) => text.at(month, kind, paymentAt(run, position)))).size).toBe(run.records.length);
          expect(new Set(run.records.map((_, position) => tellStory(explain(run, position, null), text).title)).size).toBe(run.records.length);
        }
      }
  });

  it('上限より上にも足りる所があれば、「どれも不足する」と書かない（DEF-03、設計書 6.7）', () => {
    const { ja: { outcome: j }, en: { outcome: e } } = TEXTS;
    expect([true, false].map((isShortAbove) => j.limit.limit('1', isShortAbove))).toEqual(['伸びの上限は 1。それより上は、50 まで、どれも不足する', '伸びの上限は 1。それより上にも、足りる所がある']);
    expect([true, false].map((isShortAbove) => e.limit.limit('1', isShortAbove))).toEqual(['Limit on growth: 1. Anything above it, up to 50, runs short', 'Limit on growth: 1. Some growth above it also has enough cash']);
  });

  it('仕訳と表の専門の言葉に、短い説明がある。行の移り先を、そのとおりに書く（GEN-05、UI-02、2D-02、設計書 5.7・5.8・5.10・6.8）', () => {
    expect([TEXTS.ja, TEXTS.en].map(({ story: { debit, credit, accounts } }) => [debit, credit, accounts.capital])).toEqual([['借方（左）', '貸方（右）', '資本金（元手）'], ['Debit (left)', 'Credit (right)', 'Capital (money put in)']]);
    expect([TEXTS.ja.flow.note, TEXTS.en.flow.note]).toEqual([expect.stringContaining('納品まで進んだ行を押すと、その納品の直後へ移る'), expect.stringContaining('Select a row that has been delivered to go to just after its delivery')]);
    // 開発が 2 か月以上の会社では、まだ納品まで進んでいない行も押せる。戻った後も、一度着いた納品へ移る（6.8）
    expect([TEXTS.ja.flow.long.note, TEXTS.en.flow.long.note]).toEqual([expect.stringContaining('一度でも納品まで進んだ注文は、納品の直後へ、まだなら、注文を受けた所へ移る'), expect.stringContaining('just after its delivery if you have reached it before or, if not, to where the order came in')]);
  });

  it('言い切らない言葉、勧める言葉、「初めて」「唯一」が無い（BIZ-07、GEN-04、EXP-01）', () => {
    for (const [at, text] of [...ja, ...en]) expect(text, at).not.toMatch(/倒産|破産|おすすめ|べき|ましょう|史上|世界で|唯一|bankrupt|insolven|should|recommend|the first ever|unique/i);
  });

  it('支払いを待ってもらうと、取引先の入金が遅くなることを、図の説明と「眺める」の文に書く（EXP-01）', () => {
    for (const text of [TEXTS.ja.gap.moved, TEXTS.ja.gap.later]) expect(text).toMatch(/支払いを待ってもらう分だけ.*取引先の入金は 1 か月遅くなる/);
    for (const text of [TEXTS.en.gap.moved, TEXTS.en.gap.later]) expect(text).toMatch(/only by the amount the suppliers wait for.*get their money one month later/);
    expect([TEXTS.ja.gaze.looks['late-payment-1'], TEXTS.en.gaze.looks['late-payment-1']]).toEqual([expect.stringContaining('取引先へ移っただけ'), expect.stringContaining('only moved to them')]);
  });

  it('時期の選び方の数と、上限の「50」が、条件の範囲と合う（DEF-01・03）', () => {
    for (const { conditions, outcome, versus } of [TEXTS.ja, TEXTS.en]) {
      expect(conditions.lags).toHaveLength(CONDITION_RANGES.receiptLag.max + 1);
      for (const text of [outcome.limit.limit('20', true), outcome.limit['none-in-range'](), versus.limits['none-in-range']]) expect(text).toContain(String(CONDITION_RANGES.growth.max / 10_000));
    }
  });
});
