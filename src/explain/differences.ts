// 「前」と違う条件（CMP-06、設計書 5.9・6.8）。文は持たない。
import type { Conditions, Loan } from '../engine';

/** 画面に出す順。初めの注文の額は、いつも同じなので、比べない */
const KEYS = ['growth', 'capital', 'costRate', 'advanceRate', 'receiptLag', 'paymentLag', 'developmentMonths'] as const satisfies readonly (keyof Conditions)[];

export type Difference =
  | { readonly key: (typeof KEYS)[number]; readonly before: number; readonly after: number }
  /** 借入は、額と 2 つの月を合わせて 1 つ */
  | { readonly key: 'loan'; readonly before: Loan | null; readonly after: Loan | null };

const isSameLoan = (a: Loan | null, b: Loan | null): boolean => a?.amount === b?.amount && a?.borrowMonth === b?.borrowMonth && a?.repayMonth === b?.repayMonth;

/** 違う条件。同じ条件どうしなら、空 */
export function differencesOf(before: Conditions, after: Conditions): readonly Difference[] {
  const numbers = KEYS.filter((key) => before[key] !== after[key]).map((key): Difference => ({ key, before: before[key], after: after[key] }));
  return isSameLoan(before.loan, after.loan) ? numbers : [...numbers, { key: 'loan', before: before.loan, after: after.loan }];
}
