// v1.0.0 の記録の控えに使う、条件の書き方と要約（TST-06、設計書 6.12）。
// v1.0.0 のエンジンにも、いまのエンジンにも、同じものを使う。どちらの型にも頼らず、scripts/write-records.mjs からも読み込む。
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

/** 条件を、版 1 の共有 URL と同じ順と単位（万円・%・月）で書く */
export const written = ({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, loan }: FirstConditions): string =>
  [capital / 10_000, firstSales / 10_000, growth / 10_000, costRate, receiptLag, paymentLag, advanceRate, ...(loan ? [loan.amount / 10_000, loan.borrowMonth, loan.repayMonth] : [])].join('.');

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 値の全部の要約（SHA-256）。項目が 1 つでも増えるか減るか、値が違えば、変わる。項目の並ぶ順にはよらない */
export const digestOf = (value: unknown): string =>
  createHash('sha256')
    .update(JSON.stringify(value, (_, inner: unknown) => (isObject(inner) ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1))) : inner)))
    .digest('hex');
