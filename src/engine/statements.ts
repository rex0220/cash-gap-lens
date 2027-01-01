// 記録から、3 つの表と、画面に出す値を読み出す（設計書 3.5）。どれも記録の値から求め、別に集計を持たない（AD-09）。金額は円。
import { frozen } from './frozen';
import { type Balances, NO_BALANCES } from './ledger';
import type { Kind, Run, State, TransactionRecord } from './run';

/** 損益計算書 */
export interface ProfitAndLoss {
  readonly sales: number;
  readonly costOfSales: number;
  readonly profit: number;
}

/** 貸借対照表。資産の合計は、負債と純資産の合計と同じ */
export interface BalanceSheet {
  readonly assets: { readonly cash: number; readonly receivable: number; readonly workInProgress: number; readonly total: number };
  readonly liabilities: { readonly payable: number; readonly advances: number; readonly loan: number; readonly total: number };
  /** 純資産。`profit` は、初めからの利益の累計 */
  readonly equity: { readonly capital: number; readonly profit: number; readonly total: number };
}

/** 現金の動き。出ていった分はマイナス。始め + 営業 + 財務 = 終わり */
export interface CashFlow {
  readonly opening: number;
  /** 営業: 前金、月末の入金、原価の支払い */
  readonly operating: { readonly advances: number; readonly receipts: number; readonly costPayments: number; readonly total: number };
  /** 財務: 元手（初めの元手と、足した元手）、借入、返済 */
  readonly financing: { readonly capital: number; readonly borrowed: number; readonly repaid: number; readonly total: number };
  readonly closing: number;
}

/** その月の初めからと、会社の初めから */
interface Periods<T> {
  readonly month: T;
  readonly total: T;
}

export interface Statements {
  readonly profitAndLoss: Periods<ProfitAndLoss>;
  readonly balanceSheet: BalanceSheet;
  readonly cashFlow: Periods<CashFlow>;
}

/** 「元手 + 利益の累計」と現金の間（ACC-02 の式）。元手は、足した元手も含む */
export interface Gap {
  readonly capitalAndProfit: number;
  readonly cash: number;
  /** すき間。現金のほうが多ければマイナス。売掛金 + 仕掛品 − 買掛金 − 前受金 − 借入金 と同じ */
  readonly gap: number;
  /** 現金を減らしている分 */
  readonly receivable: number;
  readonly workInProgress: number;
  /** 現金を増やしている分 */
  readonly payable: number;
  readonly advances: number;
  readonly loan: number;
}

export interface MonthEnd {
  readonly month: number;
  /** その月の最後の記録の番号 */
  readonly position: number;
  readonly cash: number;
  /** 利益の累計 */
  readonly profit: number;
  readonly receivable: number;
}

export interface Outcome {
  /** 初めの不足の記録。36 か月の中で起きなければ `null` */
  readonly shortage: TransactionRecord | null;
  /** 最少の現金と、その月（同じ額の月は全部）。不足する月より前の月末だけを見る。1 か月目に不足すれば `null` */
  readonly lowestCash: { readonly amount: number; readonly months: readonly number[] } | null;
}

const profitOf = ({ sales, costOfSales }: Balances): number => sales - costOfSales;

function recordAt({ records }: Run, position: number): TransactionRecord {
  const record = records[position];
  if (!record) throw new RangeError(`その番号の記録はありません: ${position}`);
  return record;
}

const profitAndLoss = (from: Balances, to: Balances): ProfitAndLoss => ({
  sales: to.sales - from.sales,
  costOfSales: to.costOfSales - from.costOfSales,
  profit: profitOf(to) - profitOf(from),
});

function balanceSheet(balances: Balances): BalanceSheet {
  const { cash, receivable, workInProgress, payable, advances, loan, capital } = balances;
  const profit = profitOf(balances);
  return {
    assets: { cash, receivable, workInProgress, total: cash + receivable + workInProgress },
    liabilities: { payable, advances, loan, total: payable + advances + loan },
    equity: { capital, profit, total: capital + profit },
  };
}

/** `from` 番目から `to` 番目までの記録で、現金がどう動いたか */
function cashFlow({ records }: Run, from: number, to: number): CashFlow {
  const cashAfter = (position: number): number => records[position]?.state.balances.cash ?? 0; // 始まりの前は 0
  const changeBy = (...kinds: readonly Kind[]): number =>
    records.slice(from, to + 1).reduce((sum, { kind, position }) => (kinds.includes(kind) ? sum + cashAfter(position) - cashAfter(position - 1) : sum), 0);

  const [advances, receipts, costPayments] = [changeBy('advance'), changeBy('receive', 'receive-late'), changeBy('pay-cost')];
  const [capital, borrowed, repaid] = [changeBy('start', 'top-up'), changeBy('borrow'), changeBy('repay')];
  return {
    opening: cashAfter(from - 1),
    operating: { advances, receipts, costPayments, total: advances + receipts + costPayments },
    financing: { capital, borrowed, repaid, total: capital + borrowed + repaid },
    closing: cashAfter(to),
  };
}

/** その記録の後の、3 つの表（ACC-03） */
export function statementsAt(run: Run, position: number): Statements {
  const { month, state } = recordAt(run, position);
  const firstOfMonth = run.records.findIndex((record) => record.month === month);
  const beforeMonth = run.records[firstOfMonth - 1]?.state.balances ?? NO_BALANCES;
  return frozen({
    profitAndLoss: { month: profitAndLoss(beforeMonth, state.balances), total: profitAndLoss(NO_BALANCES, state.balances) },
    balanceSheet: balanceSheet(state.balances),
    cashFlow: { month: cashFlow(run, firstOfMonth, position), total: cashFlow(run, 0, position) },
  });
}

export function gapOf({ balances }: State): Gap {
  const { cash, receivable, workInProgress, payable, advances, loan, capital } = balances;
  const capitalAndProfit = capital + profitOf(balances);
  return frozen({ capitalAndProfit, cash, gap: capitalAndProfit - cash, receivable, workInProgress, payable, advances, loan });
}

/** 毎月の最後の記録。36 件 */
export function monthEndsOf({ records }: Run): readonly MonthEnd[] {
  const ends = records.filter(({ month, position }) => month > 0 && records[position + 1]?.month !== month);
  return frozen(ends.map(({ month, position, state: { balances } }) => ({ month, position, cash: balances.cash, profit: profitOf(balances), receivable: balances.receivable })));
}

/** 足さなければ、どこで止まり、それまでの現金がどこまで減ったか */
export function outcomeOf(run: Run): Outcome {
  const shortage = run.firstShortage === null ? null : recordAt(run, run.firstShortage);
  const ends = monthEndsOf(run).filter(({ month }) => shortage === null || month < shortage.month);
  if (ends.length === 0) return frozen({ shortage, lowestCash: null });
  const amount = Math.min(...ends.map(({ cash }) => cash));
  return frozen({ shortage, lowestCash: { amount, months: ends.filter(({ cash }) => cash === amount).map(({ month }) => month) } });
}

function positionOf({ records }: Run, kind: Kind, deal: number, name: string): number {
  const record = records.find((each) => each.kind === kind && each.deal === deal);
  if (!record) throw new RangeError(`その月に受けた注文の、${name}はありません: ${deal}`);
  return record.position;
}
/** `deal` か月目に受けた注文の、受注の記録の番号。作りかけの注文から、受けた所へ移るときに使う（UI-16、STP-04） */
export const orderOf = (run: Run, deal: number): number => positionOf(run, 'order', deal, '受注');
/** `deal` か月目に受けた注文の、納品の記録の番号。まだ入金されていない売上から、原因の納品へ移るときに使う（ACC-04、STP-04）。36 か月の中で納品しなければ、例外にする */
export const deliveryOf = (run: Run, deal: number): number => positionOf(run, 'deliver', deal, '納品');
