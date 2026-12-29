// いまの条件の結末と、伸びの上限（設計書 5.8、UI-09）。文は持たない。
import { type Conditions, type GrowthLimit, growthLimit, outcomeOf, type Run, type Shortage } from '../engine';

export type Ending =
  /** 初めの不足。元手を足して続けても、変わらない */
  | ({ readonly kind: 'short'; readonly month: number } & Pick<Shortage, 'payment' | 'short'>)
  /** 36 か月、足りる。月末の現金の最少と、その月（同じ額の月は全部） */
  | { readonly kind: 'enough'; readonly lowest: number; readonly months: readonly number[] };

export function endingOf(run: Run): Ending {
  const { shortage: record, lowestCash } = outcomeOf(run);
  if (record?.shortage) return { kind: 'short', month: record.month, payment: record.shortage.payment, short: record.shortage.short };
  return { kind: 'enough', lowest: lowestCash!.amount, months: lowestCash!.months }; // 不足しなければ、月末が必ずある
}

/** 伸びのほかの条件ごとに、前に求めた上限 */
const known = new Map<string, GrowthLimit>();
/** 伸びの上限（DEF-03）。51 通りを動かすので、同じ条件では計算し直さない。いまの伸びは、結果に関わらない */
export function limitOf(conditions: Conditions): GrowthLimit {
  const key = JSON.stringify({ ...conditions, growth: 0 });
  const found = known.get(key) ?? growthLimit(conditions);
  known.set(key, found);
  return found;
}
