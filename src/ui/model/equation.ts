// 式の欄（UI-09・14、設計書 5.8・6.8）: 現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 作りかけ（仕掛品） ＋ 買掛金 ＋ 前受金 ＋ 借入金。
import type { Run, Session, State } from '../../engine';

/** 式の順 */
export const TERMS = ['cash', 'capital', 'profit', 'receivable', 'workInProgress', 'payable', 'advances', 'loan'] as const;
export type TermKey = (typeof TERMS)[number];

/** 作りかけ（仕掛品）を出すか（UI-14、AD-27）。`before` は、比べている相手。「前」があっても、比べていなければ `null` を渡す */
export const hasWork = (run: Run, before: Run | null): boolean => [run, before].some((each) => each !== null && each.conditions.developmentMonths > 1);
/** 並べるもののうち、いま出すもの */
export const shownOf = <Key extends string>(keys: readonly Key[], isWorkShown: boolean): readonly Key[] => keys.filter((key) => isWorkShown || key !== 'workInProgress');

const amountOf = ({ balances }: State, key: TermKey): number => (key === 'profit' ? balances.sales - balances.costOfSales : balances[key]);

export interface Term {
  readonly key: TermKey;
  readonly amount: number;
  /** いまの取引で動いた額。始まりでは、初めの元手の分 */
  readonly change: number;
}

/** いまの記録の、8 つの額と、動いた額（円） */
export function termsAt({ run, position }: Pick<Session, 'run' | 'position'>): readonly Term[] {
  const [before, now] = [run.records[position - 1], run.records[position]!];
  return TERMS.map((key) => ({ key, amount: amountOf(now.state, key), change: amountOf(now.state, key) - (before ? amountOf(before.state, key) : 0) }));
}
