import type { Run } from '../engine';
import { endingOf } from './outcome';

/** 見どころの文に入れる数（UI-18）。金額は円。どれも、条件か、「前」の計算の結果で、いまの会社の結末は入れない */
export interface GuideFacts {
  readonly growth: number;
  readonly advanceRate: number;
  readonly developmentMonths: number;
  readonly loan: { readonly amount: number; readonly borrowMonth: number; readonly repayMonth: number } | null;
  /** 「前」の初めの不足。「前」が無いか、足りれば `null` */
  readonly before: { readonly month: number; readonly short: number } | null;
}

export function guideFactsOf({ conditions: { growth, advanceRate, developmentMonths, loan } }: Run, before: Run | null): GuideFacts {
  const ending = before && endingOf(before);
  return { growth, advanceRate, developmentMonths, loan, before: ending?.kind === 'short' ? { month: ending.month, short: ending.short } : null };
}
