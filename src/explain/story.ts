// いま起きたことの解説（UI-03・04・16・24・26、EXP-05・08、設計書 5.10・6.9・8.9）。記録と条件から場面を 1 つ選び、書く値をまとめる。文は持たない。
// 実験の名前では選ばない（AD-19）。同じ条件なら、どこから開いても、同じ解説になる。金額は円。
import { crossingOf, type Crossing, deliveryOf, type Divergence, divergenceOf, dueMonthOf, type Entry, type Kind, type Lot, type Measure, orderOf, placesOf, receiptMonthOf, type Run, type Shortage, statementsAt } from '../engine';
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

/** 支払いが翌月末なら、待ってもらっている額（EXP-01）。`hasGap` は、いま、すき間があるか。入金が当月末で、開発が 1 か月の会社では、代金の遅れている間しか無いので、ほかの間は、現金の多さで書く（8.9） */
interface Waiting {
  readonly amount: number;
  readonly hasGap: boolean;
}

/** 入金の遅れる注文（UI-24）。`months` は、予定から何か月遅れるか */
interface Late {
  readonly deal: number;
  readonly months: number;
  readonly hasAdvance: boolean;
}

/** 場面と、その文に書く値。`isLong` は、開発が 2 か月以上の会社か。その会社では、注文を受けた月と、納品する月が違う（6.9） */
export type Scene =
  | { readonly kind: 'start'; readonly capital: number; readonly firstSales: number; readonly growth: number; readonly costRate: number; readonly developmentMonths: number; readonly late: Late | null }
  /** `deliverMonth` は、36 か月の中で納品しなければ `null` */
  | { readonly kind: 'order'; readonly sales: number; readonly isLong: boolean; readonly deliverMonth: number | null }
  | { readonly kind: 'advance'; readonly amount: number; readonly rate: number }
  /** `parts` は、作っている注文ごとの、この月の原価。古い順（P40）。`payMonth` は、この月の原価を払う月 */
  | { readonly kind: 'work'; readonly month: number; readonly amount: number; readonly parts: readonly Lot[]; readonly payMonth: number }
  /** `deal` は、注文を受けた月。`rest` は、後から入る代金。`receiveMonth` と `payMonth` は、代金が入る月と、原価を払う月（開発が 1 か月のときだけ、文に書く）。`late` は、代金が予定から何か月遅れるか。遅れなければ 0 */
  | { readonly kind: 'deliver'; readonly isLong: boolean; readonly deal: number; readonly month: number; readonly sales: number; readonly cost: number; readonly profit: number; readonly rest: number; readonly hasAdvance: boolean; readonly receiveMonth: number; readonly late: number; readonly payMonth: number }
  | { readonly kind: 'receive' | 'receive-late'; readonly isLong: boolean; readonly month: number; readonly deal: number; readonly deliverMonth: number; readonly amount: number; readonly hasAdvance: boolean; readonly late: number }
  /** 入金の遅れ（8.9）。`receiveMonth` は、代金が実際に入る月 */
  | { readonly kind: 'late'; readonly isLong: boolean; readonly month: number; readonly deal: number; readonly deliverMonth: number; readonly amount: number; readonly hasAdvance: boolean; readonly receiveMonth: number }
  | { readonly kind: 'borrow'; readonly amount: number; readonly repayMonth: number }
  | {
      readonly kind: 'pay-cost';
      readonly deal: number;
      readonly sales: number;
      readonly amount: number;
      /** すぐ前に、ほかの注文の代金のこと（`Managed`）を書くか。書くなら、「その売上」では、どちらか分からない（8.9） */
      readonly isApart: boolean;
      /** その売上の代金がまだなら、入る月と、払うほうが何か月早いか。もう入っていれば `null` */
      readonly later: { readonly receiveMonth: number; readonly months: number; readonly hasAdvance: boolean } | null;
      readonly waiting: Waiting | null;
    }
  /** 開発が 2 か月以上の会社の、原価の支払い。何件かの注文の分を、まとめて払う */
  | {
      readonly kind: 'pay-work';
      readonly month: number;
      readonly amount: number;
      /** 原価が出た月 */
      readonly costMonth: number;
      /** いま払った分に入っている注文の数と、そのうち、まだ納品していない数 */
      readonly orders: number;
      readonly undelivered: number;
      /** その中でいちばん新しい注文。原価が出た月に受けたもの。`receiveMonth` は代金が入る月、もう入っていれば `in`、36 か月の中では入らなければ `beyond` */
      readonly newest: { readonly deal: number; readonly receiveMonth: number | 'in' | 'beyond'; readonly hasAdvance: boolean };
      readonly waiting: Waiting | null;
    }
  | { readonly kind: 'repay'; readonly amount: number }
  /** `profit` は、ここまでの利益の累計。どの注文にも利益が出るので、0 なら、まだ 1 件も納品していない（UI-16）。`overdue` は、予定の月を過ぎて、まだ入っていない代金（UI-26） */
  | ({ readonly kind: 'shortage'; readonly profit: number; readonly overdue: { readonly amount: number; readonly dueMonth: number; readonly receiveMonth: number } | null } & Shortage)
  | { readonly kind: 'top-up'; readonly amount: number; readonly payment: Payment };

/** いまの取引が、「前」との分かれ目なら（CMP-04） */
export interface Split extends Pair {
  readonly what: Measure;
  /** 分かれ目の取引と、それがどちらにあるか */
  readonly kind: Kind;
  readonly who: Divergence['who'];
  /** その取引で動いた額。利益の分かれ目では、増えた利益。片方だけにある取引と、始まりでは `null` */
  readonly moved: Pair | null;
  /** 代金が、片方だけに入った所なら、入ったほうと、その額。もう片方では、遅れて、まだ入っていない（CMP-04、8.9） */
  readonly received: { readonly who: 'before' | 'after'; readonly amount: number; readonly hasAdvance: boolean } | null;
  /**
   * 現金の分かれ目に添える、利益の比べ方。どれにも当てはまらなければ `null`。
   * always: 36 か月、ずっと同じ。so-far: この取引の後まで、どこでも同じ。now: 前に分かれて、いまちょうど同じ。
   * more: 「後」は利益が多いのに、払う額も多いので、現金は少ない
   */
  readonly profit: 'always' | 'so-far' | 'now' | ({ readonly kind: 'more' } & Pair) | null;
  /** 開発の月数だけが違い、原価が後の月に分かれるので、開発の長いほうの現金が多いか（6.9） */
  readonly isSpread: boolean;
}

/** 月末の現金の多いほうが、「前」と逆になった月の終わりなら（EXP-05） */
export interface Turn extends Crossing {
  /**
   * 理由の書き方。longer: 開発の月数だけが違い、初めは、開発の長いほうが多かった。2 つの理由を書ける。
   * unsure: ほかの条件も違うので、どの条件のせいかは決められない（CMP-06）
   */
  readonly reason: { readonly kind: 'longer'; readonly hasAdvance: boolean } | { readonly kind: 'unsure' };
}

/** 代金の入る予定だった月を、元手を足さずに支払えたこと（P62・P64）。`borrowed` は、この月に借りなければ足りなかったときの、借りた額 */
export interface Managed {
  readonly deal: number;
  readonly amount: number;
  readonly hasAdvance: boolean;
  readonly borrowed: number | null;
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
  readonly managed: Managed | null;
  readonly turn: Turn | null;
  readonly isEnd: boolean;
  /** 不足のとき、まだ入金されていない売上と、その納品の番号（STP-04）。古い順。`isOverdue` は、入る予定の月を過ぎているか（UI-26） */
  readonly unpaid: readonly (Lot & { readonly delivery: number; readonly isOverdue: boolean })[];
  /** 不足のとき、作りかけの注文と、そこまでにかけた原価と、受けた所の番号（STP-04、UI-16）。古い順 */
  readonly works: readonly (Lot & { readonly order: number })[];
}

/** いまの記録の解説。`before` は、比べている相手。比べていなければ `null`（CMP-01） */
export function explain(run: Run, position: number, before: Run | null): Story {
  const { month, entry, state, shortage } = run.records[position]!;
  const { cashFlow, profitAndLoss } = statementsAt(run, position);
  const isMonthEnd = month > 0 && run.records[position + 1]?.month !== month;
  const managed = isMonthEnd ? managedAt(run, position) : null;
  return {
    month,
    scene: sceneAt(run, position, managed !== null),
    moved: movedAt(run, position),
    entry,
    splits: before === null ? [] : (['profit', 'cash'] as const).flatMap((what) => splitAt(run, position, before, what) ?? []),
    hasManyDifferences: before !== null && differencesOf(before.conditions, run.conditions).length > 1,
    monthTotal: isMonthEnd ? { profit: profitAndLoss.month.profit, cash: cashFlow.month.closing - cashFlow.month.opening } : null,
    managed,
    turn: before !== null && isMonthEnd ? turnAt(run, before, month) : null,
    isEnd: position === run.records.length - 1,
    unpaid: shortage === null ? [] : state.receivables.map((lot) => ({ ...lot, delivery: deliveryOf(run, lot.deal), isOverdue: dueMonthOf(run.conditions, lot.deal) <= month })),
    works: shortage === null ? [] : state.works.map((lot) => ({ ...lot, order: orderOf(run, lot.deal) })),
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

/** `position` は、月の最後の記録。代金の入る予定だった月に、支払いがあって、足りたなら */
function managedAt({ conditions, records }: Run, position: number): Managed | null {
  const { month, state } = records[position]!;
  const { delay, advanceRate } = conditions;
  if (delay === null || dueMonthOf(conditions, delay.deal) !== month) return null;
  const kinds = new Map(records.filter((each) => each.month === month).map((each) => [each.kind, each]));
  if (kinds.has('shortage') || !(kinds.has('pay-cost') || kinds.has('repay'))) return null;
  // 借りた後は、支払いだけ（BIZ-01）。現金がいちばん少ないのは月の終わりなので、借りた額が、それより多ければ、借りなければ足りなかった
  const borrowed = kinds.get('borrow')?.amount ?? 0;
  return { deal: delay.deal, amount: kinds.get('late')!.amount, hasAdvance: advanceRate > 0, borrowed: borrowed > state.balances.cash ? borrowed : null };
}

function sceneAt(run: Run, position: number, isApart: boolean): Scene {
  const { conditions, records } = run;
  const { month, kind, amount, deal, shortage, state } = records[position]!;
  const { paymentLag, advanceRate, developmentMonths, delay } = conditions;
  const hasAdvance = advanceRate > 0;
  const isLong = developmentMonths > 1;
  const waiting: Waiting | null = paymentLag === 0 ? null : { amount: state.balances.payable, hasGap: state.balances.receivable + state.balances.workInProgress > 0 };
  /** 36 か月の中で起きる月なら、その月 */
  const inTime = (each: number): number | null => (each <= records.at(-1)!.month ? each : null);
  /** その注文の代金が、予定から何か月遅れるか */
  const lateOf = (order: number): number => receiptMonthOf(conditions, order) - dueMonthOf(conditions, order);
  switch (kind) {
    case 'start':
      return { kind, capital: conditions.capital, firstSales: conditions.firstSales, growth: conditions.growth, costRate: conditions.costRate, developmentMonths, late: delay && { ...delay, hasAdvance } };
    case 'order':
      return { kind, sales: amount, isLong, deliverMonth: inTime(month + developmentMonths - 1) };
    case 'advance':
      return { kind, amount, rate: advanceRate };
    case 'work':
      return { kind, month, amount, parts: state.payables.filter((cost) => cost.month === month).map((cost) => ({ deal: cost.deal, amount: cost.amount })), payMonth: month + paymentLag };
    case 'deliver': {
      const { profit } = movedAt(run, position);
      return { kind, isLong, deal: deal!, month, sales: amount, cost: amount - profit, profit, rest: state.receivables.at(-1)!.amount, hasAdvance, receiveMonth: receiptMonthOf(conditions, deal!), late: lateOf(deal!), payMonth: month + paymentLag };
    }
    case 'late':
      return { kind, isLong, month, deal: deal!, deliverMonth: deal! + developmentMonths - 1, amount, hasAdvance, receiveMonth: receiptMonthOf(conditions, deal!) };
    case 'receive-late':
    case 'receive':
      return { kind, isLong, month, deal: deal!, deliverMonth: deal! + developmentMonths - 1, amount, hasAdvance, late: lateOf(deal!) };
    case 'borrow':
      return { kind, amount, repayMonth: conditions.loan!.repayMonth };
    case 'pay-cost': {
      if (isLong) {
        const costMonth = month - paymentLag;
        const paid = records[position - 1]!.state.payables.filter((cost) => cost.month === costMonth);
        const newest = paid.at(-1)!.deal;
        const receiveMonth = receiptMonthOf(conditions, newest); // 月末は、入金が先（BIZ-02）。同じ月なら、もう入っている
        return {
          kind: 'pay-work',
          month,
          amount,
          costMonth,
          orders: paid.length,
          undelivered: paid.filter((cost) => state.works.some((lot) => lot.deal === cost.deal)).length,
          newest: { deal: newest, receiveMonth: receiveMonth <= month ? 'in' : (inTime(receiveMonth) ?? 'beyond'), hasAdvance },
          waiting,
        };
      }
      const receiveMonth = receiptMonthOf(conditions, deal!);
      return {
        kind,
        deal: deal!,
        sales: records[deliveryOf(run, deal!)]!.amount,
        amount,
        isApart,
        later: receiveMonth > month ? { receiveMonth, months: receiveMonth - month, hasAdvance } : null,
        waiting,
      };
    }
    case 'repay':
      return { kind, amount };
    case 'top-up':
      return { kind, amount, payment: paymentAt(run, position)! };
    case 'shortage': {
      const lot = state.receivables.find((each) => dueMonthOf(conditions, each.deal) <= month);
      return { kind, ...shortage!, profit: amountsAt(run, position).profit, overdue: lot === undefined ? null : { amount: lot.amount, dueMonth: dueMonthOf(conditions, lot.deal), receiveMonth: receiptMonthOf(conditions, lot.deal) } };
    }
  }
}

/** 違う条件が、開発の月数だけなら、長いほう */
function longerOf(run: Run, before: Run): 'before' | 'after' | null {
  const [only, ...others] = differencesOf(before.conditions, run.conditions);
  if (only?.key !== 'developmentMonths' || others.length > 0) return null;
  return only.before > only.after ? 'before' : 'after';
}

/** `month` の終わりで、月末の現金の多いほうが逆になったなら（EXP-05）。開発の月数が同じ 2 つでは、出さない */
function turnAt(run: Run, before: Run, month: number): Turn | null {
  if (run.conditions.developmentMonths === before.conditions.developmentMonths) return null;
  const crossing = crossingOf(run, before);
  if (crossing?.month !== month) return null;
  return { ...crossing, reason: longerOf(run, before) === crossing.first ? { kind: 'longer', hasAdvance: run.conditions.advanceRate > 0 } : { kind: 'unsure' } };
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

  /** 36 か月の利益がすべて同じになるのは、伸びと、原価の割合と、開発の月数が、どれも同じときだけ（付録 D.1、6.9） */
  const isAlwaysSame = (['growth', 'costRate', 'developmentMonths'] as const).every((key) => run.conditions[key] === before.conditions[key]);
  let profit: Split['profit'] = null;
  if (what === 'cash') {
    if (isAlwaysSame) profit = 'always';
    else if (kind === 'start') profit = null; // まだ何も売っていないので、「ここまで同じ」とは書かない
    else if (profits.before === profits.after) profit = (divergenceOf(run, before, 'profit')?.place ?? Infinity) < place ? 'now' : 'so-far';
    else if (kind === 'pay-cost' && moved !== null && moved.after > moved.before && profits.after > profits.before) profit = { kind: 'more', ...profits };
  }
  /** 入金の額は、いつも 0 より大きい。0 なら、そこは「入金の遅れ」 */
  const isOneLate = what === 'cash' && (kind === 'receive' || kind === 'late') && moved !== null && (moved.before === 0) !== (moved.after === 0);
  const received = isOneLate ? { who: moved.after === 0 ? ('before' as const) : ('after' as const), amount: Math.max(moved.before, moved.after), hasAdvance: run.conditions.advanceRate > 0 } : null;
  const isSpread = what === 'cash' && kind === 'pay-cost' && longerOf(run, before) === (mine > theirs ? 'after' : 'before');
  return { what, kind, who, before: theirs, after: mine, moved, received, profit, isSpread };
}
