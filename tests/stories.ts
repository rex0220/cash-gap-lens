import { expect } from 'vitest';
import { type Conditions, createRun, type Kind, type Run, type TransactionRecord } from '../src/engine';
import { explain, type Story } from '../src/explain';
import { type Language, TEXTS, tellStory } from '../src/text';
import { company, endsWith, MAN, profitOf } from './helpers';

// 解説のテスト（story.test.ts、story-split.test.ts、story-long.test.ts）の、共通の道具

export const LANGUAGES = ['ja', 'en'] as const satisfies readonly Language[];
export const FLAT = company();
export const GROWING = company({ growth: 30 * MAN });
export const LOAN = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };

export const told = (story: Story, language: Language) => tellStory(story, TEXTS[language]);
export const written = (story: Story, language: Language): string => {
  const { title, paragraphs } = told(story, language);
  return [title, ...paragraphs].join('\n');
};
export const positionOf = ({ records }: Run, month: number, kind: Kind): number => {
  const found = records.findIndex((record) => record.month === month && record.kind === kind);
  if (found < 0) throw new Error(`記録がない: ${month} ${kind}`);
  return found;
};
/** 条件の会社の、ある月の、ある取引の解説 */
export const at = (conditions: Conditions, month: number, kind: Kind, before: Conditions | null = null): Story => {
  const run = createRun(conditions);
  return explain(run, positionOf(run, month, kind), before && createRun(before));
};
export const both = (story: Story): readonly (readonly string[])[] => LANGUAGES.map((language) => written(story, language).split('\n'));

/** 何十万回も比べる所で使う。`expect` は 1 回ずつが重いので、違うときだけ呼んで、違いを見せる */
export const check = (actual: unknown, expected: unknown): void => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) expect(actual).toEqual(expected);
};

/** 記録の後の利益の累計と、現金 */
export const amounts = (record: TransactionRecord | undefined): readonly [number, number] => (record === undefined ? [0, 0] : [profitOf(record.state.balances), record.state.balances.cash]);

/** 開発が 2〜6 か月の会社。範囲の端の組から、偏らないように選ぶ */
export const LONGS: readonly Conditions[] = [2, 3, 4, 5, 6].flatMap((months) => [...endsWith(months).filter((_, index) => index % 11 === months), company({ developmentMonths: months }), company({ developmentMonths: months, growth: 17 * MAN, costRate: 83, advanceRate: 20, receiptLag: 1, paymentLag: 1, loan: LOAN })]);

/** 「1 か月目の代金の遅れ」と「6 か月目の代金の遅れ」（要件 7.1）。実験に足すまでは、条件を直に書く */
export const [LATE_FIRST, LATE_SIXTH] = [company({ delay: { deal: 1, months: 1 } }), company({ delay: { deal: 6, months: 1 } })];
/** 遅れる代金のある会社（BIZ-13）。開発 1〜6 か月の、範囲の端の組から偏らないように選び、遅れる代金と月数も端から取る。ほかに、借りて足りた会社、前金で足りた会社、2 つの実験 */
export const LATES: readonly Conditions[] = [
  ...[1, 2, 3, 4, 5, 6].flatMap((months) => endsWith(months).filter((_, index) => index % 29 === months).map((each, index) => ({ ...each, delay: { deal: [1, 12, 2, 7][index % 4]!, months: [1, 3, 2][index % 3]! } }))),
  company({ delay: { deal: 1, months: 1 }, loan: LOAN }),
  company({ developmentMonths: 2, delay: { deal: 1, months: 1 }, loan: { ...LOAN, borrowMonth: 4 } }),
  company({ advanceRate: 20, delay: { deal: 1, months: 1 } }),
  company({ advanceRate: 20, capital: 300 * MAN, developmentMonths: 3, paymentLag: 1, growth: 17 * MAN, delay: { deal: 5, months: 2 } }),
  company({ receiptLag: 0, paymentLag: 1, delay: { deal: 1, months: 1 } }),
  LATE_FIRST,
  LATE_SIXTH,
];
