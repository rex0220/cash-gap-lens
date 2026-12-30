// いま起きたことの解説（UI-03・04、設計書 5.10）。記録と条件から場面を 1 つ選び、書く値をまとめる。文は持たない。
// 実験の名前では選ばない（AD-19）。同じ条件なら、どこから開いても、同じ解説になる。金額は円。
import { deliveryOf, type Divergence, divergenceOf, type Entry, type Kind, type Lot, type Measure, placesOf, type Run, type Shortage, statementsAt } from '../engine';
import { differencesOf } from './differences';

/** どの支払いか */
export type Payment = Shortage['payment'];

/** その記録が、どの支払いの不足か。足した元手なら、その手前の不足のもの。ほかの取引は `null` */
export function paymentAt({ records }: Run, position: number): Payment | null {
  const { kind, shortage } = records[position]!;
  return (kind === 'top-up' ? records[position - 1]!.shortage : shortage)?.payment ?? null;
}

/** 1 つの項目の、「前」と「後」 */
export interface Pair {
  readonly before: number;
  readonly after: number;
}

/** 場面と、その文に書く値 */
export type Scene =
  | { readonly kind: 'start'; readonly capital: number; readonly firstSales: number; readonly growth: number; readonly costRate: number }
  | { readonly kind: 'order'; readonly sales: number }
  | { readonly kind: 'advance'; readonly amount: number; readonly rate: number }
  /** `orders` は、作っている注文の数。`payMonth` は、この月の原価を払う月 */
  | { readonly kind: 'work'; readonly month: number; readonly amount: number; readonly orders: number; readonly payMonth: number }
  /** `rest` は、後から入る代金。`receiveMonth` と `payMonth` は、代金が入る月と、原価を払う月 */
  | { readonly kind: 'deliver'; readonly month: number; readonly sales: number; readonly cost: number; readonly profit: number; readonly rest: number; readonly hasAdvance: boolean; readonly receiveMonth: number; readonly payMonth: number }
  | { readonly kind: 'receive'; readonly month: number; readonly deal: number; readonly amount: number; readonly hasAdvance: boolean }
  | { readonly kind: 'borrow'; readonly amount: number; readonly repayMonth: number }
  | {
      readonly kind: 'pay-cost';
      readonly deal: number;
      readonly sales: number;
      readonly amount: number;
      /** その売上の代金がまだなら、入る月と、払うほうが何か月早いか。もう入っていれば `null` */
      readonly later: { readonly receiveMonth: number; readonly months: number; readonly hasAdvance: boolean } | null;
      /** 支払いが翌月末なら、待ってもらっている額（EXP-01）。`hasGap` は、入金が翌月末より先か。当月末に入る会社では、すき間でなく、現金の多さで書く */
      readonly waiting: { readonly amount: number; readonly hasGap: boolean } | null;
    }
  | { readonly kind: 'repay'; readonly amount: number }
  /** `profit` は、ここまでの利益の累計 */
  | ({ readonly kind: 'shortage'; readonly profit: number } & Shortage)
  | { readonly kind: 'top-up'; readonly amount: number; readonly payment: Payment };

/** いまの取引が、「前」との分かれ目なら（CMP-04） */
export interface Split extends Pair {
  readonly what: Measure;
  /** 分かれ目の取引と、それがどちらにあるか */
  readonly kind: Kind;
  readonly who: Divergence['who'];
  /** その取引で動いた額。利益の分かれ目では、増えた利益。片方だけにある取引と、始まりでは `null` */
  readonly moved: Pair | null;
  /**
   * 現金の分かれ目に添える、利益の比べ方。どれにも当てはまらなければ `null`。
   * always: 36 か月、ずっと同じ。so-far: この取引の後まで、どこでも同じ。now: 前に分かれて、いまちょうど同じ。
   * more: 「後」は利益が多いのに、払う額も多いので、現金は少ない
   */
  readonly profit: 'always' | 'so-far' | 'now' | ({ readonly kind: 'more' } & Pair) | null;
}

/** 利益と現金の、動いた額 */
export interface Moved {
  readonly profit: number;
  readonly cash: number;
}

export interface Story {
  readonly month: number;
  readonly scene: Scene;
  readonly moved: Moved;
  readonly entry: Entry | null;
  readonly splits: readonly Split[];
  /** 違う条件が 2 つ以上あるか（CMP-06） */
  readonly hasManyDifferences: boolean;
  /** その月の最後の取引なら、月の合計 */
  readonly monthTotal: Moved | null;
  readonly isEnd: boolean;
  /** 不足のとき、まだ入金されていない売上と、その納品の番号（STP-04）。古い順 */
  readonly unpaid: readonly (Lot & { readonly delivery: number })[];
}

/** いまの記録の解説。`before` は、比べている相手。比べていなければ `null`（CMP-01） */
export function explain(run: Run, position: number, before: Run | null): Story {
  const { month, entry, state, shortage } = run.records[position]!;
  const { cashFlow, profitAndLoss } = statementsAt(run, position);
  return {
    month,
    scene: sceneAt(run, position),
    moved: movedAt(run, position),
    entry,
    splits: before === null ? [] : (['profit', 'cash'] as const).flatMap((what) => splitAt(run, position, before, what) ?? []),
    hasManyDifferences: before !== null && differencesOf(before.conditions, run.conditions).length > 1,
    monthTotal: month > 0 && run.records[position + 1]?.month !== month ? { profit: profitAndLoss.month.profit, cash: cashFlow.month.closing - cashFlow.month.opening } : null,
    isEnd: position === run.records.length - 1,
    unpaid: shortage === null ? [] : state.receivables.map((lot) => ({ ...lot, delivery: deliveryOf(run, lot.deal) })),
  };
}

/** 記録の後の、利益の累計と現金。始まりの前は 0 */
function amountsAt({ records }: Run, position: number): Moved {
  const balances = records[position]?.state.balances;
  return { profit: (balances?.sales ?? 0) - (balances?.costOfSales ?? 0), cash: balances?.cash ?? 0 };
}
function movedAt(run: Run, position: number): Moved {
  const [now, last] = [amountsAt(run, position), amountsAt(run, position - 1)];
  return { profit: now.profit - last.profit, cash: now.cash - last.cash };
}

function sceneAt(run: Run, position: number): Scene {
  const { conditions, records } = run;
  const { month, kind, amount, deal, shortage, state } = records[position]!;
  const { receiptLag, paymentLag, advanceRate } = conditions;
  const hasAdvance = advanceRate > 0;
  switch (kind) {
    case 'start':
      return { kind, capital: conditions.capital, firstSales: conditions.firstSales, growth: conditions.growth, costRate: conditions.costRate };
    case 'order':
      return { kind, sales: amount };
    case 'advance':
      return { kind, amount, rate: advanceRate };
    case 'work':
      return { kind, month, amount, orders: state.works.length, payMonth: month + paymentLag };
    case 'deliver': {
      const { profit } = movedAt(run, position);
      return { kind, month, sales: amount, cost: amount - profit, profit, rest: state.receivables.at(-1)!.amount, hasAdvance, receiveMonth: month + receiptLag, payMonth: month + paymentLag };
    }
    case 'receive':
      return { kind, month, deal: deal!, amount, hasAdvance };
    case 'borrow':
      return { kind, amount, repayMonth: conditions.loan!.repayMonth };
    case 'pay-cost':
      return {
        kind,
        deal: deal!,
        sales: records[deliveryOf(run, deal!)]!.amount,
        amount,
        later: receiptLag > paymentLag ? { receiveMonth: deal! + receiptLag, months: receiptLag - paymentLag, hasAdvance } : null,
        waiting: paymentLag === 0 ? null : { amount: state.balances.payable, hasGap: receiptLag > 0 },
      };
    case 'repay':
      return { kind, amount };
    case 'top-up':
      return { kind, amount, payment: paymentAt(run, position)! };
    case 'shortage':
      return { kind, ...shortage!, profit: amountsAt(run, position).profit };
  }
}

/** いまの記録が、`what` の分かれ目へ移った先なら、その取引で起きたこと */
function splitAt(run: Run, position: number, before: Run, what: Measure): Split | null {
  const divergence = divergenceOf(run, before, what);
  if (divergence?.position !== position) return null;
  const { place, kind, who, before: theirs, after: mine } = divergence;
  /** 取引の後の記録の番号。取引が片方だけにあれば、もう片方では、その手前の記録 */
  const at = (each: Run): number => placesOf(each).filter((other) => other <= place).length - 1;
  const moved = who === 'both' && kind !== 'start' ? { before: Math.abs(movedAt(before, at(before))[what]), after: Math.abs(movedAt(run, at(run))[what]) } : null;
  const profits = { before: amountsAt(before, at(before)).profit, after: amountsAt(run, at(run)).profit };

  /** 36 か月の利益がすべて同じになるのは、伸びと原価の割合が、どちらも同じときだけ（付録 D.1） */
  const isAlwaysSame = run.conditions.growth === before.conditions.growth && run.conditions.costRate === before.conditions.costRate;
  let profit: Split['profit'] = null;
  if (what === 'cash') {
    if (isAlwaysSame) profit = 'always';
    else if (kind === 'start') profit = null; // まだ何も売っていないので、「ここまで同じ」とは書かない
    else if (profits.before === profits.after) profit = (divergenceOf(run, before, 'profit')?.place ?? Infinity) < place ? 'now' : 'so-far';
    else if (kind === 'pay-cost' && moved !== null && moved.after > moved.before && profits.after > profits.before) profit = { kind: 'more', ...profits };
  }
  return { what, kind, who, before: theirs, after: mine, moved, profit };
}
