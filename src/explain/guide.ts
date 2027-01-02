import { dealOf, dueMonthOf, receiptMonthOf, type Run } from '../engine';
import { endingOf } from './outcome';

/** 見どころの文に入れる数（UI-18）。金額は円。どれも、条件か、「前」の計算の結果で、いまの会社の結末は入れない */
export interface GuideFacts {
  readonly growth: number;
  readonly advanceRate: number;
  readonly developmentMonths: number;
  readonly loan: { readonly amount: number; readonly borrowMonth: number; readonly repayMonth: number } | null;
  /** 遅れる代金。何か月目に受けた注文の分か、前金を除いた額、予定の月、入る月 */
  readonly late: { readonly deal: number; readonly amount: number; readonly due: number; readonly receipt: number } | null;
  /** 「前」の初めの不足。「前」が無いか、足りれば `null` */
  readonly before: { readonly month: number; readonly short: number } | null;
}

export function guideFactsOf({ conditions }: Run, before: Run | null): GuideFacts {
  const { growth, advanceRate, developmentMonths, delay, loan } = conditions;
  const ending = before && endingOf(before);
  const order = delay && dealOf(conditions, delay.deal);
  const late = delay && order && { deal: delay.deal, amount: order.sales - order.advance, due: dueMonthOf(conditions, delay.deal), receipt: receiptMonthOf(conditions, delay.deal) };
  return { growth, advanceRate, developmentMonths, loan, late, before: ending?.kind === 'short' ? { month: ending.month, short: ending.short } : null };
}
