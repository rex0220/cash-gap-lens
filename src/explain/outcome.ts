// いまの条件の結末と、伸びの上限（設計書 5.8、UI-09）。文は持たない。
import { CONDITION_RANGES, type Conditions, type GrowthLimit, growthLimit, outcomeOf, type Run, type Shortage } from '../engine';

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

/** 36 か月、足りるのに要る初めの元手（DEF-04） */
export type Needed =
  /** いまの初めの元手で足りる */
  | { readonly kind: 'enough' }
  /** `exact` はちょうどの額、`capital` は、つまみのきざみに切り上げた額。`isSelectable` は、画面で選べる額か */
  | { readonly kind: 'more'; readonly exact: number; readonly capital: number; readonly isSelectable: boolean };

/** 不足のたびに足した場合の、36 か月の終わりの元手。続けることを選んでいなくても求める */
export function neededOf({ firstShortage, records }: Run): Needed {
  if (firstShortage === null) return { kind: 'enough' };
  const { max, step } = CONDITION_RANGES.capital;
  const exact = records.at(-1)!.state.balances.capital;
  const capital = Math.ceil(exact / step) * step;
  return { kind: 'more', exact, capital, isSelectable: capital <= max };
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
