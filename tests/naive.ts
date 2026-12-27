// エンジンとは別に書いた計算（TST-03）。仕訳も記録も使わず、月末の現金を、初めからの合計の足し算と引き算だけで求める。
// 同じ誤りを 2 度しないよう、エンジンからは型だけを読み込む。
import type { Conditions } from '../src/engine';

export interface Naive {
  /** 不足のたびに元手を足した場合の、36 か月ぶんの月末の現金 */
  readonly monthEndCash: readonly number[];
  readonly shortages: readonly { readonly month: number; readonly payment: 'pay-cost' | 'repay'; readonly short: number }[];
  readonly topUps: number;
}

export function naive({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, loan }: Conditions): Naive {
  /** 1 か月目から n か月目までの、売上の合計（等差数列の和）の、ある割合 */
  const shareOfSales = (n: number, percent: number): number => (n <= 0 ? 0 : ((n * firstSales + (growth * n * (n - 1)) / 2) * percent) / 100);

  const monthEndCash: number[] = [];
  const shortages: { month: number; payment: 'pay-cost' | 'repay'; short: number }[] = [];
  let topUps = 0;
  for (let month = 1; month <= 36; month += 1) {
    const received = shareOfSales(month, advanceRate) + shareOfSales(month - receiptLag, 100 - advanceRate);
    const borrowed = loan && month >= loan.borrowMonth ? loan.amount : 0;
    const repaidBefore = loan && month > loan.repayMonth ? loan.amount : 0;
    const repaidNow = loan && month === loan.repayMonth ? loan.amount : 0;
    // 1 円も足さないとしたときの、原価を払った後と、返済した後の現金。マイナスになれば、その深さが、足りない元手の合計
    const afterCost = capital + received + borrowed - shareOfSales(month - paymentLag, costRate) - repaidBefore;
    const afterRepay = afterCost - repaidNow;
    for (const [payment, cash] of [['pay-cost', afterCost], ['repay', afterRepay]] as const) {
      const short = -cash - topUps;
      if (short > 0) {
        shortages.push({ month, payment, short });
        topUps += short;
      }
    }
    monthEndCash.push(afterRepay + topUps);
  }
  return { monthEndCash, shortages, topUps };
}
