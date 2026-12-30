// 伸びの上限（DEF-03、設計書の AD-10・6.7）。実験と同じ計算で、伸びを 1 つずつ変えて動かす。
import { CONDITION_RANGES, type Conditions } from './conditions';
import { frozen } from './frozen';
import { createRun } from './run';

/** 36 か月の中で調べた、伸びの上限 */
export type GrowthLimit =
  /**
   * 伸びを 0 から 1 ずつ上げて、初めて不足する 1 つ手前（円）。`isShortAbove` は、それより上が、範囲の終わりまで、どれも不足するか。
   * 開発が 1 か月なら、いつも `true`。2 か月以上では、原価を月に分けるときの切り捨てのために、まれに、また足りる伸びがある（設計書の付録 E.2）
   */
  | { readonly kind: 'limit'; readonly growth: number; readonly isShortAbove: boolean }
  /** 伸び 0 でも不足する。もっと伸びると不足しなくなる条件もある */
  | { readonly kind: 'short-at-zero' }
  /** 伸びの範囲の中では、不足しない */
  | { readonly kind: 'none-in-range' };

/** ほかの条件はそのままで、伸びだけを変えて調べる。渡された条件の伸びは見ない。元手を足すことはしない */
export function growthLimit(conditions: Conditions): GrowthLimit {
  const { min, max, step } = CONDITION_RANGES.growth;
  const isShort = (growth: number): boolean => createRun({ ...conditions, growth }).firstShortage !== null;
  let first = min;
  while (first <= max && !isShort(first)) first += step;
  if (first > max) return frozen({ kind: 'none-in-range' });
  if (first === min) return frozen({ kind: 'short-at-zero' });
  let above = first + step;
  while (above <= max && isShort(above)) above += step;
  return frozen({ kind: 'limit', growth: first - step, isShortAbove: above > max });
}
