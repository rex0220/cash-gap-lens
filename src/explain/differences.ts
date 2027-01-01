// 「前」と違う条件（CMP-06、設計書 5.9・6.8）。文は持たない。
import type { Conditions, Delay, Loan } from '../engine';

/** 画面に出す順。初めの注文の額は、いつも同じなので、比べない */
const KEYS = ['growth', 'capital', 'costRate', 'advanceRate', 'receiptLag', 'paymentLag', 'developmentMonths'] as const satisfies readonly (keyof Conditions)[];

export type Difference =
  | { readonly key: (typeof KEYS)[number]; readonly before: number; readonly after: number }
  /** 遅れる代金は、どの注文かと、遅れの月数を合わせて 1 つ */
  | { readonly key: 'delay'; readonly before: Delay | null; readonly after: Delay | null }
  /** 借入は、額と 2 つの月を合わせて 1 つ */
  | { readonly key: 'loan'; readonly before: Loan | null; readonly after: Loan | null };

const isSameDelay = (a: Delay | null, b: Delay | null): boolean => a?.deal === b?.deal && a?.months === b?.months;
const isSameLoan = (a: Loan | null, b: Loan | null): boolean => a?.amount === b?.amount && a?.borrowMonth === b?.borrowMonth && a?.repayMonth === b?.repayMonth;

/** 違う条件。同じ条件どうしなら、空 */
export function differencesOf(before: Conditions, after: Conditions): readonly Difference[] {
  const numbers = KEYS.filter((key) => before[key] !== after[key]).map((key): Difference => ({ key, before: before[key], after: after[key] }));
  return [
    ...numbers,
    ...(isSameDelay(before.delay, after.delay) ? [] : [{ key: 'delay', before: before.delay, after: after.delay } as const]),
    ...(isSameLoan(before.loan, after.loan) ? [] : [{ key: 'loan', before: before.loan, after: after.loan } as const]),
  ];
}
