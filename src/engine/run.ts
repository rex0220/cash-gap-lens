// 条件から、36 か月ぶんの取引の記録を作る（設計書 3.3・3.4）。金額は円の整数。
import type { Conditions } from './conditions';
import { frozen } from './frozen';
import { type Balances, deliverEntry, ENTRIES, type Entry, NO_BALANCES, post } from './ledger';

/** 会社が動く月の数（ENG-04） */
const MONTHS = 36;

/** 毎月の取引。額が 0 の月は飛ばす */
type MonthlyKind = 'order' | 'advance' | 'deliver' | 'receive' | 'borrow' | 'pay-cost' | 'repay';
/** 現金が足りないと、できない取引 */
type Payment = 'pay-cost' | 'repay';
export type Kind = 'start' | MonthlyKind | 'shortage' | 'top-up';

/** 1 か月の取引の順（BIZ-01）。入金を先、支払いを後にする（BIZ-02）。順は結末を左右するので、変えるときは要件から直す */
export const MONTH_ORDER: readonly MonthlyKind[] = frozen(['order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay']);

/** まだ入金されていない売上か、まだ払っていない原価の、注文 1 件ぶん */
export interface Lot {
  /** 何か月目の注文の分か */
  readonly deal: number;
  readonly amount: number;
}

export interface State {
  readonly balances: Balances;
  /** まだ入金されていない売上。古い順 */
  readonly receivables: readonly Lot[];
  /** まだ払っていない原価。古い順 */
  readonly payables: readonly Lot[];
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
  /** 何か月目の注文の分か（AD-05）。注文によらない取引では `null` */
  readonly deal: number | null;
  /** 帳簿が動かない記録（受注・不足・初めの元手 0 の始まり）では `null` */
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
export function runInOrder(conditions: Conditions, order: readonly MonthlyKind[]): Run {
  const { capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, loan } = conditions;
  const records: TransactionRecord[] = [];
  let state: State = { balances: NO_BALANCES, receivables: [], payables: [], topUps: 0 };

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

  const transact = (month: number, kind: MonthlyKind): void => {
    const sales = firstSales + growth * (month - 1);
    const cost = (sales * costRate) / 100;
    const advance = (sales * advanceRate) / 100;
    switch (kind) {
      case 'order':
        record(month, { kind, amount: sales, deal: month });
        break;
      case 'advance':
        if (advance > 0) record(month, { kind, amount: advance, deal: month, entry: ENTRIES.advance(advance) });
        break;
      case 'deliver':
        record(month, {
          kind,
          amount: sales,
          deal: month,
          entry: deliverEntry({ sales, cost, advance }),
          changes: {
            receivables: [...state.receivables, { deal: month, amount: sales - advance }],
            payables: [...state.payables, { deal: month, amount: cost }],
          },
        });
        break;
      case 'receive': {
        const { found, rest } = take(state.receivables, month - receiptLag);
        if (found) record(month, { kind, ...found, entry: ENTRIES.receive(found.amount), changes: { receivables: rest } });
        break;
      }
      case 'borrow':
        if (loan?.borrowMonth === month) record(month, { kind, amount: loan.amount, entry: ENTRIES.borrow(loan.amount) });
        break;
      case 'pay-cost': {
        const { found, rest } = take(state.payables, month - paymentLag);
        if (found) pay(month, kind, { ...found, changes: { payables: rest } });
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
  return frozen({ conditions: { ...conditions, loan: loan && { ...loan } }, records, firstShortage });
}

/** その月の注文の分と、残り */
function take(lots: readonly Lot[], deal: number): { readonly found: Lot | undefined; readonly rest: readonly Lot[] } {
  return { found: lots.find((lot) => lot.deal === deal), rest: lots.filter((lot) => lot.deal !== deal) };
}

/** 条件から、36 か月ぶんの記録を作る。条件は `parseConditions` を通したもの。調べ直さないので、通していない値の結果は保証しない（設計書 3.7） */
export const createRun = (conditions: Conditions): Run => runInOrder(conditions, MONTH_ORDER);
