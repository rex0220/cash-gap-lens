// 条件から、36 か月ぶんの取引の記録を作る（設計書 3.3・3.4・6.4・6.5・8.4）。金額は円の整数。
import type { Conditions } from './conditions';
import { frozen } from './frozen';
import { type Balances, deliverEntry, ENTRIES, type Entry, NO_BALANCES, post } from './ledger';

/** 会社が動く月の数（ENG-04） */
const MONTHS = 36;

/** 1 か月の中で、順に行うこと。額が 0 の月は飛ばす */
type Step = 'order' | 'advance' | 'work' | 'deliver' | 'receive-late' | 'receive' | 'borrow' | 'pay-cost' | 'repay';
/** 毎月の取引。遅れる代金の予定の月には、`receive` の代わりに `late`（入金の遅れ）を記録する（BIZ-14、AD-32） */
export type MonthlyKind = Step | 'late';
/** 現金が足りないと、できない取引 */
type Payment = 'pay-cost' | 'repay';
export type Kind = 'start' | MonthlyKind | 'shortage' | 'top-up';

/** 1 か月の取引の順（BIZ-01）。入金を先、支払いを後にする（BIZ-02）。順は結末を左右するので、変えるときは要件から直す */
export const MONTH_ORDER: readonly Step[] = frozen(['order', 'advance', 'work', 'deliver', 'receive-late', 'receive', 'borrow', 'pay-cost', 'repay']);

/** 割り切れない原価を、月ごとに分けるときの単位（円） */
const COST_STEP = 100;

/** 注文 1 件の額（円） */
export interface Deal {
  readonly sales: number;
  /** 受けた月に受け取る前金。前金の無い会社では 0 */
  readonly advance: number;
  readonly cost: number;
  /** 開発の 1 か月目から納品する月までの、月ごとに出る原価。足すと `cost` になる */
  readonly costs: readonly number[];
}

/**
 * `month` か月目に受ける注文の額（BIZ-03・04・09）。記録を作る所と、まだ起きていない分を描く図の、両方で使う（AD-26）。
 * 36 か月目より後の注文は無いが、同じ式で求まる
 */
export function dealOf({ firstSales, growth, costRate, advanceRate, developmentMonths }: Conditions, month: number): Deal {
  const sales = firstSales + growth * (month - 1);
  const cost = (sales * costRate) / 100;
  const each = Math.floor(cost / developmentMonths / COST_STEP) * COST_STEP;
  const costs = Array.from({ length: developmentMonths }, (_, index) => (index < developmentMonths - 1 ? each : cost - each * index)); // 残りは、納品する月に足す
  return frozen({ sales, advance: (sales * advanceRate) / 100, cost, costs });
}

/** `deal` か月目に受けた注文の代金（前金を除いた残り）が、入る予定の月。納品した月から数える */
export const dueMonthOf = ({ developmentMonths, receiptLag }: Conditions, deal: number): number => deal + developmentMonths - 1 + receiptLag;
/** その代金が、実際に入る月（AD-31）。記録を作る所、解説、図の、どれもこれを使う。36 か月より後のこともある */
export const receiptMonthOf = (conditions: Conditions, deal: number): number => dueMonthOf(conditions, deal) + (conditions.delay?.deal === deal ? conditions.delay.months : 0);

/** 注文 1 件ぶんの額 */
export interface Lot {
  /** 何か月目に受けた注文の分か */
  readonly deal: number;
  readonly amount: number;
}
/** まだ払っていない原価。注文ごと、出た月ごと */
export interface Cost extends Lot {
  /** 原価が出た月。開発が 1 か月なら、`deal` と同じ */
  readonly month: number;
}

export interface State {
  readonly balances: Balances;
  /** まだ入金されていない売上。古い順。遅れる代金があれば、入る順とは限らない */
  readonly receivables: readonly Lot[];
  /** 作りかけの注文と、そこまでにかけた原価。古い順。開発が 1 か月なら、いつも空 */
  readonly works: readonly Lot[];
  /** まだ払っていない原価。出た月の古い順で、同じ月の中は、注文の古い順 */
  readonly payables: readonly Cost[];
  /** 不足のたびに足した元手の合計 */
  readonly topUps: number;
}

export interface Shortage {
  /** できなかった支払い */
  readonly payment: Payment;
  /** 払う額、そのときの現金、足りない額 */
  readonly due: number;
  readonly cash: number;
  readonly short: number;
}

export interface TransactionRecord {
  /** 0 から始まる通し番号 */
  readonly position: number;
  /** 0 は始まり、1〜36 */
  readonly month: number;
  readonly kind: Kind;
  readonly amount: number;
  /** 何か月目に受けた注文の分か（AD-05）。注文によらない取引と、いくつもの注文の分をまとめた取引（開発が 2 か月以上の、開発と原価の支払い）では `null` */
  readonly deal: number | null;
  /** 帳簿が動かない記録（受注・入金の遅れ・不足・初めの元手 0 の始まり）では `null` */
  readonly entry: Entry | null;
  /** 不足の記録だけが持つ */
  readonly shortage: Shortage | null;
  /** この記録の後の状態 */
  readonly state: State;
}

export interface Run {
  readonly conditions: Conditions;
  /** 不足のたびに元手を足した場合の、36 か月の終わりまでの記録（AD-03） */
  readonly records: readonly TransactionRecord[];
  /** 初めの不足の記録の番号。36 か月の中で起きなければ `null` */
  readonly firstShortage: number | null;
}

/** 記録に書くこと。残高は仕訳から求めるので、ここには書けない（AD-04） */
interface Happening {
  readonly kind: Kind;
  readonly amount: number;
  readonly deal?: number | null;
  readonly entry?: Entry | null;
  readonly shortage?: Shortage | null;
  readonly changes?: Partial<Omit<State, 'balances'>>;
}

/** 取引の順を渡して動かす。違う順を渡すのは、順が結末を左右することを確かめるテストだけ（AD-12） */
export function runInOrder(conditions: Conditions, order: readonly Step[]): Run {
  const { capital, receiptLag, paymentLag, developmentMonths, delay, loan } = conditions;
  const isLong = developmentMonths > 1;
  const deals = Array.from({ length: MONTHS }, (_, index) => dealOf(conditions, index + 1));
  const records: TransactionRecord[] = [];
  let state: State = { balances: NO_BALANCES, receivables: [], works: [], payables: [], topUps: 0 };

  const record = (month: number, { kind, amount, deal = null, entry = null, shortage = null, changes }: Happening): void => {
    state = { ...state, ...changes, balances: entry === null ? state.balances : post(state.balances, entry) };
    records.push({ position: records.length, month, kind, amount, deal, entry, shortage, state });
  };
  /** 現金が足りなければ、払わずに不足を記録し、足りない分を元手に足してから払う（BIZ-05・BIZ-06） */
  const pay = (month: number, kind: Payment, { amount, deal = null, changes }: Pick<Happening, 'amount' | 'deal' | 'changes'>): void => {
    const { cash } = state.balances;
    if (amount > cash) {
      const short = amount - cash;
      record(month, { kind: 'shortage', amount: short, deal, shortage: { payment: kind, due: amount, cash, short } });
      record(month, { kind: 'top-up', amount: short, entry: ENTRIES['top-up'](short), changes: { topUps: state.topUps + short } });
    }
    record(month, { kind, amount, deal, entry: ENTRIES[kind](amount), changes });
  };

  /** `deal` か月目の代金を、全部受け取る。売掛金が無ければ（初めの入金より前の月）、何もしない */
  const receive = (month: number, kind: 'receive' | 'receive-late', deal: number): void => {
    const [due, rest] = split(state.receivables, (lot) => lot.deal === deal);
    const amount = totalOf(due);
    if (amount > 0) record(month, { kind, amount, deal, entry: ENTRIES.receive(amount), changes: { receivables: rest } });
  };

  const transact = (month: number, kind: Step): void => {
    const { sales, advance } = deals[month - 1]!;
    switch (kind) {
      case 'order':
        record(month, { kind, amount: sales, deal: month });
        break;
      case 'advance':
        if (advance > 0) record(month, { kind, amount: advance, deal: month, entry: ENTRIES.advance(advance) });
        break;
      case 'work': {
        if (!isLong) break; // 原価は、納品と一緒に計上する（AD-23）
        // 作っている注文は、受けてから `developmentMonths` か月の間のもの
        const costs = deals.slice(0, month).flatMap(({ costs }, index): Cost[] => {
          const amount = costs[month - index - 1];
          return amount === undefined ? [] : [{ deal: index + 1, month, amount }];
        });
        const total = totalOf(costs);
        const spent = (deal: number): number => state.works.find((lot) => lot.deal === deal)?.amount ?? 0;
        record(month, {
          kind,
          amount: total,
          entry: ENTRIES.work(total),
          changes: { works: costs.map(({ deal, amount }) => ({ deal, amount: spent(deal) + amount })), payables: [...state.payables, ...costs] },
        });
        break;
      }
      case 'deliver': {
        const deal = month - developmentMonths + 1;
        const mine = deals[deal - 1];
        if (!mine) break; // 初めの納品より前の月
        record(month, {
          kind,
          amount: mine.sales,
          deal,
          entry: deliverEntry(mine, isLong ? 'workInProgress' : 'payable'),
          changes: {
            receivables: [...state.receivables, { deal, amount: mine.sales - mine.advance }],
            ...(isLong ? { works: state.works.filter((lot) => lot.deal !== deal) } : { payables: [...state.payables, { deal, month, amount: mine.cost }] }),
          },
        });
        break;
      }
      case 'receive-late':
        if (delay !== null && receiptMonthOf(conditions, delay.deal) === month) receive(month, kind, delay.deal);
        break;
      case 'receive': {
        const deal = month - receiptLag - developmentMonths + 1; // 予定の月が、この月の注文（`dueMonthOf` の逆）
        if (delay?.deal !== deal) receive(month, kind, deal);
        // 遅れる代金は、入らなかったことだけを記録する。帳簿も、売掛金も動かさない（BIZ-14・16）
        else record(month, { kind: 'late', amount: totalOf(state.receivables.filter((lot) => lot.deal === deal)), deal });
        break;
      }
      case 'borrow':
        if (loan?.borrowMonth === month) record(month, { kind, amount: loan.amount, entry: ENTRIES.borrow(loan.amount) });
        break;
      case 'pay-cost': {
        // 同じ月に出た原価は、どの注文の分も、1 件の支払いで払う（BIZ-11）
        const [due, rest] = split(state.payables, (cost) => cost.month === month - paymentLag);
        const amount = totalOf(due);
        if (amount > 0) pay(month, kind, { amount, deal: isLong ? null : month - paymentLag, changes: { payables: rest } });
        break;
      }
      case 'repay':
        if (loan?.repayMonth === month) pay(month, kind, { amount: loan.amount });
        break;
    }
  };

  // 初めの元手が 0 でも、戻れる先頭として記録は置く（AD-08）
  record(0, { kind: 'start', amount: capital, entry: capital === 0 ? null : ENTRIES.start(capital) });
  for (let month = 1; month <= MONTHS; month += 1) for (const kind of order) transact(month, kind);

  const firstShortage = records.find(({ kind }) => kind === 'shortage')?.position ?? null;
  return frozen({ conditions: { ...conditions, delay: delay && { ...delay }, loan: loan && { ...loan } }, records, firstShortage });
}

const totalOf = (lots: readonly Lot[]): number => lots.reduce((sum, { amount }) => sum + amount, 0);
/** いま片づける分と、残り */
const split = <T extends Lot>(lots: readonly T[], isDue: (lot: T) => boolean): readonly [due: readonly T[], rest: readonly T[]] => [lots.filter(isDue), lots.filter((lot) => !isDue(lot))];

/** 条件から、36 か月ぶんの記録を作る。条件は `parseConditions` を通したもの。調べ直さないので、通していない値の結果は保証しない（設計書 3.7） */
export const createRun = (conditions: Conditions): Run => runInOrder(conditions, MONTH_ORDER);
