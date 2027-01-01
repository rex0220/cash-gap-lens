// 会社の条件と、その検査（設計書 3.2）。金額は円、割合は %、時期は月の数。
import { frozen } from './frozen';

export interface Loan {
  /** 借入の額（円） */
  readonly amount: number;
  /** 借りる月と返す月（何か月目か） */
  readonly borrowMonth: number;
  readonly repayMonth: number;
}

/** 1 件だけ遅れて入る代金（BIZ-13） */
export interface Delay {
  /** 何か月目に受けた注文の代金か */
  readonly deal: number;
  /** 予定の月から、何か月遅れて入るか */
  readonly months: number;
}

export interface Conditions {
  /** 初めの元手（円） */
  readonly capital: number;
  /** 初めの注文の額（円）。開発が 1 か月なら、初めの月の売上。いまは固定。後の版で変えても、公開した条件の意味が変わらないように書く */
  readonly firstSales: number;
  /** 伸び（円）。毎月受ける注文の額が、前の月より増える額 */
  readonly growth: number;
  /** 原価の割合（%） */
  readonly costRate: number;
  /** 入金の時期。納品した月から数える。0 = 当月末、1 = 翌月末、2 = 翌々月末 */
  readonly receiptLag: number;
  /** 支払いの時期。原価が出た月から数える。0 = 当月末、1 = 翌月末 */
  readonly paymentLag: number;
  /** 前金の割合（%） */
  readonly advanceRate: number;
  /** 開発の月数。注文を受けた月から、納品する月まで（1 なら、受けた月に納品する） */
  readonly developmentMonths: number;
  /** 遅れる代金。どれも遅れなければ `null` */
  readonly delay: Delay | null;
  readonly loan: Loan | null;
}

/** 両端を含む範囲と、きざみ。下の端は、どれもきざみの倍数 */
export interface Range {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

/** 金額のきざみ（円） */
const YEN_STEP = 10_000;
const FIRST_SALES = 1_000_000;

/** 変えられる値の範囲（DEF-01）。原価が 100% に届かないので、どの注文にも利益が出る（DEF-02） */
export const CONDITION_RANGES = frozen({
  capital: { min: 0, max: 10_000_000, step: YEN_STEP },
  growth: { min: 0, max: 500_000, step: YEN_STEP },
  costRate: { min: 50, max: 95, step: 1 },
  receiptLag: { min: 0, max: 2, step: 1 },
  paymentLag: { min: 0, max: 1, step: 1 },
  advanceRate: { min: 0, max: 50, step: 10 },
  developmentMonths: { min: 1, max: 6, step: 1 },
  delay: {
    deal: { min: 1, max: 12, step: 1 },
    months: { min: 1, max: 3, step: 1 },
  },
  loan: {
    amount: { min: YEN_STEP, max: 3_000_000, step: YEN_STEP },
    borrowMonth: { min: 1, max: 35, step: 1 },
    repayMonth: { min: 2, max: 36, step: 1 },
  },
} satisfies Record<Exclude<keyof Conditions, 'firstSales' | 'delay' | 'loan'>, Range> & { delay: Record<keyof Delay, Range>; loan: Record<keyof Loan, Range> });

/** 標準の値（DEF-01） */
export const STANDARD: Conditions = frozen({
  capital: 2_000_000,
  firstSales: FIRST_SALES,
  growth: 0,
  costRate: 80,
  receiptLag: 2,
  paymentLag: 0,
  advanceRate: 0,
  developmentMonths: 1,
  delay: null,
  loan: null,
});

/** 知らせの種類。1 つの場所では、この並びで、初めに当てはまったものだけを知らせる */
export type DiagnosticKind = 'unknown' | 'missing' | 'type' | 'fixed' | 'range' | 'step' | 'order';

export interface Diagnostic {
  /** 項目の場所（`loan.amount`）。全体のことなら空 */
  readonly where: string;
  readonly kind: DiagnosticKind;
}

export type ConditionsResult =
  | { readonly ok: true; readonly conditions: Conditions }
  | { readonly ok: false; readonly diagnostics: readonly Diagnostic[] };

type Fields = Readonly<Record<string, unknown>>;
/** 数を 1 つ調べ、初めに当てはまった誤りを返す。正しければ `null` */
type Check = (value: number) => DiagnosticKind | null;

const within =
  ({ min, max, step }: Range): Check =>
  (value) => {
    if (!(value >= min && value <= max)) return 'range'; // NaN もここに入る
    return value % step === 0 ? null : 'step';
  };

/** 項目の並びは、`Conditions`・`Delay`・`Loan` の型と同じにする（知らせの順になる） */
const NUMBERS: Readonly<Record<Exclude<keyof Conditions, 'delay' | 'loan'>, Check>> = {
  capital: within(CONDITION_RANGES.capital),
  firstSales: (value) => (value === FIRST_SALES ? null : 'fixed'),
  growth: within(CONDITION_RANGES.growth),
  costRate: within(CONDITION_RANGES.costRate),
  receiptLag: within(CONDITION_RANGES.receiptLag),
  paymentLag: within(CONDITION_RANGES.paymentLag),
  advanceRate: within(CONDITION_RANGES.advanceRate),
  developmentMonths: within(CONDITION_RANGES.developmentMonths),
};
const DELAY: Readonly<Record<keyof Delay, Check>> = {
  deal: within(CONDITION_RANGES.delay.deal),
  months: within(CONDITION_RANGES.delay.months),
};
const LOAN: Readonly<Record<keyof Loan, Check>> = {
  amount: within(CONDITION_RANGES.loan.amount),
  borrowMonth: within(CONDITION_RANGES.loan.borrowMonth),
  repayMonth: within(CONDITION_RANGES.loan.repayMonth),
};

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

/** `loan.amount` という名前の項目と、`loan` の中の `amount` を区別する */
const pathOf = (parent: string, key: string): string => {
  if (!/^\w+$/.test(key)) return `${parent}[${JSON.stringify(key)}]`;
  return parent === '' ? key : `${parent}.${key}`;
};

const unknownKeys = (fields: Fields, parent: string, known: readonly string[]): Diagnostic[] =>
  Object.keys(fields)
    .filter((key) => !known.includes(key))
    .map((key) => ({ where: pathOf(parent, key), kind: 'unknown' }));

interface Checked<Key extends string> {
  /** 誤りの無かった項目だけを持つ */
  readonly values: Partial<Record<Key, number>>;
  readonly faults: readonly Diagnostic[];
}

function checkNumbers<Key extends string>(fields: Fields, parent: string, checks: Readonly<Record<Key, Check>>): Checked<Key> {
  const values: Partial<Record<Key, number>> = {};
  const faults: Diagnostic[] = [];
  for (const key of Object.keys(checks) as Key[]) {
    let kind: DiagnosticKind | null;
    if (!Object.hasOwn(fields, key)) kind = 'missing'; // 受け継いだ項目は、読まない
    else {
      const value = fields[key];
      if (typeof value === 'number') {
        kind = checks[key](value);
        if (kind === null) values[key] = value + 0; // -0 を 0 にそろえる
      } else kind = 'type';
    }
    if (kind !== null) faults.push({ where: pathOf(parent, key), kind });
  }
  return { values, faults };
}

/** 「無し」か、いくつかの数の組（遅れる代金、借入） */
interface CheckedPart<Key extends string> {
  /** 誤りが 1 件でもあれば、呼ぶ側は使わない。無しか、読めなければ `null` */
  readonly values: Partial<Record<Key, number>> | null;
  readonly faults: readonly Diagnostic[];
  readonly unknown: readonly Diagnostic[];
}

function checkPart<Key extends string>(fields: Fields, name: string, checks: Readonly<Record<Key, Check>>): CheckedPart<Key> {
  const failed = (kind: DiagnosticKind): CheckedPart<Key> => ({ values: null, faults: [{ where: name, kind }], unknown: [] });
  if (!Object.hasOwn(fields, name)) return failed('missing');
  const part = fields[name];
  if (part === null) return { values: null, faults: [], unknown: [] };
  if (!isFields(part)) return failed('type');
  return { ...checkNumbers(part, name, checks), unknown: unknownKeys(part, name, Object.keys(checks)) };
}

function checkLoan(fields: Fields): CheckedPart<keyof Loan> {
  const loan = checkPart(fields, 'loan', LOAN);
  const { borrowMonth, repayMonth } = loan.values ?? {};
  const isBackward = borrowMonth !== undefined && repayMonth !== undefined && repayMonth <= borrowMonth;
  return isBackward ? { ...loan, faults: [...loan.faults, { where: 'loan.repayMonth', kind: 'order' }] } : loan;
}

/** 信用しない値を検査する（DEF-01）。誤りは、まとめて返す。返す条件は写しで、渡した値を後で書き換えても変わらない */
export function parseConditions(value: unknown): ConditionsResult {
  if (!isFields(value)) return frozen({ ok: false, diagnostics: [{ where: '', kind: 'type' }] });

  const numbers = checkNumbers(value, '', NUMBERS);
  const [delay, loan] = [checkPart(value, 'delay', DELAY), checkLoan(value)];
  const diagnostics = [...numbers.faults, ...delay.faults, ...loan.faults, ...unknownKeys(value, '', [...Object.keys(NUMBERS), 'delay', 'loan']), ...delay.unknown, ...loan.unknown];
  if (diagnostics.length > 0) return frozen({ ok: false, diagnostics });
  // 誤りが無ければ、すべての項目がそろっている
  return frozen({ ok: true, conditions: { ...numbers.values, delay: delay.values, loan: loan.values } as Conditions });
}
