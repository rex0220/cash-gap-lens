import { type Balances, type Conditions, type Loan, parseConditions } from '../src/engine';

export type Json = Record<string, unknown>;

/** 1 万円 */
export const MAN = 10_000;

/** 標準の条件（要件 7 章の表）。エンジンの定数を使わずに書く。範囲の外の値も書ける */
export const conditions = (changes: Json = {}): Json => ({
  capital: 2_000_000,
  firstSales: 1_000_000,
  growth: 0,
  costRate: 80,
  receiptLag: 2,
  paymentLag: 0,
  advanceRate: 0,
  developmentMonths: 1,
  delay: null,
  loan: null,
  ...changes,
});

/** 標準と違う値だけを書いた条件。検査を通らなければ、テストの書き誤りなので例外にする */
export function company(changes: Partial<Conditions> = {}): Conditions {
  const result = parseConditions(conditions(changes));
  if (!result.ok) throw new Error(`読めない条件: ${JSON.stringify(result.diagnostics)}`);
  return result.conditions;
}

const LOANS: readonly (Loan | null)[] = [
  null,
  { amount: 1 * MAN, borrowMonth: 1, repayMonth: 2 },
  { amount: 300 * MAN, borrowMonth: 1, repayMonth: 2 },
  { amount: 1 * MAN, borrowMonth: 1, repayMonth: 36 },
  { amount: 300 * MAN, borrowMonth: 1, repayMonth: 36 },
  { amount: 1 * MAN, borrowMonth: 35, repayMonth: 36 },
  { amount: 300 * MAN, borrowMonth: 35, repayMonth: 36 },
];

/** DEF-01 の範囲の端どうしの、すべての組み合わせ（TST-02）。時期は、範囲の中の値も全部入れる。開発は 1 か月 */
export const ENDS: readonly Conditions[] = [0, 1000 * MAN].flatMap((capital) =>
  [0, 50 * MAN].flatMap((growth) =>
    [50, 95].flatMap((costRate) =>
      [0, 1, 2].flatMap((receiptLag) =>
        [0, 1].flatMap((paymentLag) => [0, 50].flatMap((advanceRate) => LOANS.map((loan) => company({ capital, growth, costRate, receiptLag, paymentLag, advanceRate, loan })))),
      ),
    ),
  ),
);

/** 開発の月数を変えた、範囲の端の組み合わせ（TST-06） */
export const endsWith = (developmentMonths: number): readonly Conditions[] => ENDS.map((each) => company({ ...each, developmentMonths }));

export const profitOf = ({ sales, costOfSales }: Balances): number => sales - costOfSales;
