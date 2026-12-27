// 伸びの上限（DEF-03、設計書の AD-10）。実験と同じ計算で、伸びを 1 つずつ変えて動かす。
import { CONDITION_RANGES, type Conditions } from './conditions';
import { frozen } from './frozen';
import { createRun } from './run';

/** 36 か月の中で調べた、伸びの上限 */
export type GrowthLimit =
  /** 不足しない、いちばん大きな伸び（円）。それより上は、範囲の終わりまで、どれも不足する（設計書の付録 A.2） */
  | { readonly kind: 'limit'; readonly growth: number }
  /** 伸び 0 でも不足する。もっと伸びると不足しなくなる条件もある */
  | { readonly kind: 'short-at-zero' }
  /** 伸びの範囲の中では、不足しない */
  | { readonly kind: 'none-in-range' };

/** ほかの条件はそのままで、伸びだけを変えて調べる。渡された条件の伸びは見ない。元手を足すことはしない */
export function growthLimit(conditions: Conditions): GrowthLimit {
  const { min, max, step } = CONDITION_RANGES.growth;
  for (let growth = min; growth <= max; growth += step)
    if (createRun({ ...conditions, growth }).firstShortage !== null) return frozen(growth === min ? { kind: 'short-at-zero' } : { kind: 'limit', growth: growth - step });
  return frozen({ kind: 'none-in-range' });
}
