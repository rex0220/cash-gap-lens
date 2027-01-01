// 公開した版の記録の控えに使う、条件の書き方と要約（TST-06・08、設計書 6.12・8.12）。
// 控えを作る版のコードにも、いまのコードにも、同じものを使う。どちらの型にも頼らず、scripts/write-records.mjs からも読み込む。
import { createHash } from 'node:crypto';

/** 控えに書く条件。開発の月数は無い（v1.0.0 には無かった） */
interface FirstConditions {
  readonly capital: number;
  readonly firstSales: number;
  readonly growth: number;
  readonly costRate: number;
  readonly receiptLag: number;
  readonly paymentLag: number;
  readonly advanceRate: number;
  readonly loan: { readonly amount: number; readonly borrowMonth: number; readonly repayMonth: number } | null;
}

/** 開発の月数を足した形。入金の遅れは無い（v1.2.0 には無かった） */
interface SecondConditions extends FirstConditions {
  readonly developmentMonths: number;
}

const numbersOf = ({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate }: FirstConditions): readonly number[] => [capital / 10_000, firstSales / 10_000, growth / 10_000, costRate, receiptLag, paymentLag, advanceRate];
const loanOf = ({ loan }: FirstConditions): readonly number[] => (loan ? [loan.amount / 10_000, loan.borrowMonth, loan.repayMonth] : []);
/** 条件を、版 1 の共有 URL と同じ順と単位（万円・%・月）で書く */
export const written = (conditions: FirstConditions): string => [...numbersOf(conditions), ...loanOf(conditions)].join('.');
/** 同じく、版 2 の共有 URL と同じ順で書く */
export const writtenLong = (conditions: SecondConditions): string => [...numbersOf(conditions), conditions.developmentMonths, ...loanOf(conditions)].join('.');
/** いまの会社と、比べている「前」の組。共有 URL の鍵と同じ名前を付けて、記録の控えの行と見分ける */
export const writtenPair = (now: SecondConditions, was: SecondConditions | null): string => `now=${writtenLong(now)}${was === null ? '' : `&was=${writtenLong(was)}`}`;

/** すべての記録の、2 つの言語の解説。`tell` は、ある番号の、ある言語の、題と段落 */
export const toldAll = (length: number, tell: (position: number, language: 'ja' | 'en') => unknown): readonly unknown[] => Array.from({ length }, (_, position) => [tell(position, 'ja'), tell(position, 'en')]);

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 値の全部の要約（SHA-256）。項目が 1 つでも増えるか減るか、値が違えば、変わる。項目の並ぶ順にはよらない */
export const digestOf = (value: unknown): string =>
  createHash('sha256')
    .update(JSON.stringify(value, (_, inner: unknown) => (isObject(inner) ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1))) : inner)))
    .digest('hex');
