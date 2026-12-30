import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES } from '../src/engine';
import { isLanguage, LANGUAGES, languageFor, TEXTS } from '../src/text';

// 2 つの言語の文（UI-06、設計書 5.8・5.10）。解説の、場面ごとの文は story.test.ts

const KINDS = ['start', 'order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay', 'shortage', 'top-up'] as const;
const [ONE, TWO, THREE, FOUR] = ['〈1〉', '〈2〉', '〈3〉', '〈4〉'];

/** 目印の文字を並べて渡せない関数と、渡すもの。取引の種類、月の並び、`null` を受け取る */
const ARGUMENTS: Readonly<Record<string, readonly (readonly unknown[])[]>> = {
  '.at': KINDS.map((kind) => [ONE, kind]),
  '.in': KINDS.map((kind) => [ONE, kind]),
  '.outcome.short': [[ONE, 'pay-cost', TWO], [ONE, 'repay', TWO]],
  '.outcome.enough': [[ONE, [TWO]], [ONE, [TWO, THREE]]],
  '.versus.stoppedAt': [[ONE, 'pay-cost'], [ONE, 'repay']],
  '.versus.lines': [[true], [false]],
  '.versus.noSplit.profit': [[true], [false]],
  '.versus.noSplit.cash': [[true], [false]],
  '.gaze.short': [[ONE, 'pay-cost', TWO], [ONE, 'repay', TWO]],
  '.gap.name': [[ONE, TWO, THREE, FOUR, true], [ONE, TWO, THREE, null, false]],
  '.values.needed.more': [[ONE, TWO], [ONE, null]],
  '.values.needed.tooMuch': [[ONE, TWO, THREE], [ONE, TWO, null]],
  '.month': [[ONE], [0]],
  '.story.heading': [[ONE, TWO], [0, TWO]],
};
/** 文を、すべて集める */
const texts = (value: unknown, at = ''): readonly (readonly [at: string, text: string])[] => {
  if (typeof value === 'string') return [[at, value]];
  if (value === null || at === '.story.scene' || at === '.story.split') return [];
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
    expect(TEXTS.en.story.accounts).toEqual({ cash: 'Cash', receivable: 'Accounts receivable', costOfSales: 'Cost of goods sold', payable: 'Accounts payable', advances: 'Unearned revenue', loan: 'Loans payable', capital: 'Capital', sales: 'Sales' });
    // 3 つの表、式の欄、「比べる」でも、同じ言葉を使う
    for (const { story, equation, values, versus } of [TEXTS.ja, TEXTS.en]) {
      const { cash, receivable, payable, advances, loan } = story.accounts;
      for (const terms of [equation.terms, values.balanceSheet]) expect([terms.cash, terms.receivable, terms.payable, terms.advances, terms.loan]).toEqual([cash, receivable, payable, advances, loan]);
      expect([versus.rows.cash, versus.rows.receivable, versus.rows.profit]).toEqual([cash, receivable, equation.terms.profit]);
      expect([values.profitAndLoss.sales, values.profitAndLoss.costOfSales]).toEqual([story.accounts.sales, story.accounts.costOfSales]);
    }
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
      for (const text of [outcome.limit.limit('20'), outcome.limit['none-in-range'](), versus.limits['none-in-range']]) expect(text).toContain(String(CONDITION_RANGES.growth.max / 10_000));
    }
  });
});
