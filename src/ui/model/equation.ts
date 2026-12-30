// 式の欄（UI-09、設計書 5.8）: 現金 ＝ 元手 ＋ 利益の累計 − 売掛金 ＋ 買掛金 ＋ 前受金 ＋ 借入金。
import type { Session, State } from '../../engine';

/** 式の順 */
export const TERMS = ['cash', 'capital', 'profit', 'receivable', 'payable', 'advances', 'loan'] as const;
export type TermKey = (typeof TERMS)[number];

const amountOf = ({ balances }: State, key: TermKey): number => (key === 'profit' ? balances.sales - balances.costOfSales : balances[key]);

export interface Term {
  readonly key: TermKey;
  readonly amount: number;
  /** いまの取引で動いた額。始まりでは、初めの元手の分 */
  readonly change: number;
}

/** いまの記録の、7 つの額と、動いた額（円） */
export function termsAt({ run, position }: Pick<Session, 'run' | 'position'>): readonly Term[] {
  const [before, now] = [run.records[position - 1], run.records[position]!];
  return TERMS.map((key) => ({ key, amount: amountOf(now.state, key), change: amountOf(now.state, key) - (before ? amountOf(before.state, key) : 0) }));
}
