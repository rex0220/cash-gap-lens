// 勘定科目と仕訳（設計書 3.3）。残高を変えるのは、ここの post() だけにする（AD-04）。金額は円の整数。
import { frozen } from './frozen';

type Side = 'debit' | 'credit';

/** 勘定科目ごとの、残高が増える側 */
const INCREASES_ON = {
  /** 現金 */
  cash: 'debit',
  /** 売掛金。納品したが、まだ入金されていない売上 */
  receivable: 'debit',
  /** 仕掛品。まだ納品していない注文に、かけた原価 */
  workInProgress: 'debit',
  /** 売上原価。納品した注文の原価で、費用に数えた分 */
  costOfSales: 'debit',
  /** 買掛金。出たが、まだ払っていない原価 */
  payable: 'credit',
  /** 前受金。納品の前に受け取った代金 */
  advances: 'credit',
  /** 借入金 */
  loan: 'credit',
  /** 資本金（元手）。初めの元手と、足した元手 */
  capital: 'credit',
  /** 売上 */
  sales: 'credit',
} as const satisfies Record<string, Side>;

export type Account = keyof typeof INCREASES_ON;

/** 勘定科目ごとの残高（円）。どれも 0 以上 */
export type Balances = Readonly<Record<Account, number>>;

export interface Line {
  readonly account: Account;
  readonly amount: number;
}

/** 仕訳。借方と貸方の合計は同じ（ACC-01） */
export interface Entry {
  readonly debit: readonly Line[];
  readonly credit: readonly Line[];
}

export const NO_BALANCES: Balances = frozen({
  cash: 0,
  receivable: 0,
  workInProgress: 0,
  costOfSales: 0,
  payable: 0,
  advances: 0,
  loan: 0,
  capital: 0,
  sales: 0,
});

const transfer =
  (debit: Account, credit: Account) =>
  (amount: number): Entry =>
    frozen({ debit: [{ account: debit, amount }], credit: [{ account: credit, amount }] });

/** 借方と貸方が 1 行ずつの取引の仕訳（ACC-01）。名前は、記録の種類（`kind`）と同じ */
export const ENTRIES = {
  start: transfer('cash', 'capital'),
  advance: transfer('cash', 'advances'),
  work: transfer('workInProgress', 'payable'),
  receive: transfer('cash', 'receivable'),
  borrow: transfer('cash', 'loan'),
  'pay-cost': transfer('payable', 'cash'),
  repay: transfer('loan', 'cash'),
  'top-up': transfer('cash', 'capital'),
} as const;

/**
 * 納品の仕訳。売上と原価を一緒に計上し、前金の分は前受金から、残りは売掛金にする（ACC-01、AD-14）。
 * `costFrom` は、売上原価にする原価が、どこにあったか。開発が 1 か月なら、仕掛品を通さず、買掛金にする（AD-23）
 */
export function deliverEntry({ sales, cost, advance }: { readonly sales: number; readonly cost: number; readonly advance: number }, costFrom: 'payable' | 'workInProgress'): Entry {
  const prepaid: Line[] = advance === 0 ? [] : [{ account: 'advances', amount: advance }];
  return frozen({
    debit: [...prepaid, { account: 'receivable', amount: sales - advance }, { account: 'costOfSales', amount: cost }],
    credit: [
      { account: 'sales', amount: sales },
      { account: costFrom, amount: cost },
    ],
  });
}

const totalOf = (lines: readonly Line[]): number => lines.reduce((sum, { amount }) => sum + amount, 0);

/**
 * 仕訳を残高に移し、新しい残高を返す。元の残高は変えない（ENG-03）。
 * 成り立たない仕訳は、プログラムの誤りなので例外にする。支払えるかどうかは、呼ぶ側が先に調べる（BIZ-05）。
 */
export function post(balances: Balances, entry: Entry): Balances {
  const lines = [...entry.debit, ...entry.credit];
  if (lines.length === 0) throw new Error('仕訳に行がありません。');
  for (const { account, amount } of lines)
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error(`仕訳の額が、1 円以上の整数ではありません: ${account} ${amount}`);
  const [debit, credit] = [totalOf(entry.debit), totalOf(entry.credit)];
  if (debit !== credit) throw new Error(`借方 ${debit} と貸方 ${credit} が合いません。`);

  const next = { ...balances };
  for (const side of ['debit', 'credit'] as const)
    for (const { account, amount } of entry[side]) next[account] += INCREASES_ON[account] === side ? amount : -amount;
  for (const [account, balance] of Object.entries(next))
    if (!Number.isSafeInteger(balance) || balance < 0) throw new Error(`残高が、0 円以上の整数ではありません: ${account} ${balance}`);
  return frozen(next);
}
