// エンジンとは別に書いた計算（TST-03）。仕訳も記録も使わず、月末の現金を、初めからの合計の足し算と引き算だけで求める。
// 同じ誤りを 2 度しないよう、エンジンからは型だけを読み込む。
import type { Conditions } from '../src/engine';

export interface Naive {
  /** 不足のたびに元手を足した場合の、36 か月ぶんの月末の現金 */
  readonly monthEndCash: readonly number[];
  readonly shortages: readonly { readonly month: number; readonly payment: 'pay-cost' | 'repay'; readonly short: number }[];
  readonly topUps: number;
}

export function naive({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, developmentMonths, delay, loan }: Conditions): Naive {
  /** 1 か月目から n か月目までに受けた注文の、額の合計（等差数列の和）の、ある割合 */
  const shareOfOrders = (n: number, percent: number): number => (n <= 0 ? 0 : ((n * firstSales + (growth * n * (n - 1)) / 2) * percent) / 100);

  /**
   * 1 か月目から n か月目までに出た原価の合計。できあがった注文の原価は、全部。
   * 作りかけの、受けてから `age` か月目（受けた月が 1）の注文では、100 円に満たない分を切り捨てた 1 か月分の、`age` 倍（BIZ-09）
   */
  const costUntil = (n: number): number => {
    let sum = shareOfOrders(n - developmentMonths + 1, costRate);
    for (let age = 1; age < developmentMonths && age <= n; age += 1) {
      const hundreds = ((firstSales + growth * (n - age)) * costRate) / 100 / 100;
      sum += age * 100 * ((hundreds - (hundreds % developmentMonths)) / developmentMonths);
    }
    return sum;
  };

  /** 予定では入っているのに、まだ入っていない代金（BIZ-13・15） */
  const lateIn = (month: number): number => {
    if (delay === null) return 0;
    const monthsAfterDelivery = month - (delay.deal + developmentMonths - 1);
    const isWaiting = monthsAfterDelivery >= receiptLag && monthsAfterDelivery < receiptLag + delay.months;
    return isWaiting ? shareOfOrders(delay.deal, 100 - advanceRate) - shareOfOrders(delay.deal - 1, 100 - advanceRate) : 0;
  };

  const monthEndCash: number[] = [];
  const shortages: { month: number; payment: 'pay-cost' | 'repay'; short: number }[] = [];
  let topUps = 0;
  for (let month = 1; month <= 36; month += 1) {
    // 前金は受けた月に、残りは、納品した月から数えて、入金の時期に入る（BIZ-08・12）
    const received = shareOfOrders(month, advanceRate) + shareOfOrders(month - (developmentMonths - 1) - receiptLag, 100 - advanceRate) - lateIn(month);
    const borrowed = loan && month >= loan.borrowMonth ? loan.amount : 0;
    const repaidBefore = loan && month > loan.repayMonth ? loan.amount : 0;
    const repaidNow = loan && month === loan.repayMonth ? loan.amount : 0;
    // 1 円も足さないとしたときの、原価を払った後と、返済した後の現金。マイナスになれば、その深さが、足りない元手の合計
    const afterCost = capital + received + borrowed - costUntil(month - paymentLag) - repaidBefore;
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
