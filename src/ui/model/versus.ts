// 「比べる」の値（UI-05・14、CMP-03〜06、EXP-05、設計書 5.9・6.8）。
import { type Crossing, crossingOf, type Divergence, divergenceOf, gapOf, type GrowthLimit, matchAt, type Measure, type Run, type Session, type Shortage, type TransactionRecord } from '../../engine';
import { type Difference, type Ending, endingOf, limitOf } from '../../explain';
import { man, type Text } from '../../text';

/** 1 つの項目の、「前」と「後」 */
interface Pair<Value> {
  readonly before: Value;
  readonly after: Value;
}
export const ROWS = ['cash', 'profit', 'receivable', 'workInProgress'] as const;
export const MEASURES = ['profit', 'cash'] as const satisfies readonly Measure[];

export interface Versus {
  /** 同じ所の額 */
  readonly rows: Readonly<Record<(typeof ROWS)[number], Pair<number>>>;
  /** 36 か月の結果 */
  readonly endings: Pair<Ending>;
  readonly limits: Pair<GrowthLimit>;
  /** 分かれ目。無ければ `null` */
  readonly divergences: Readonly<Record<Measure, Divergence | null>>;
  /** 月末の現金の多いほうが、逆になった所（EXP-05）。逆にならなければ `none`。開発の月数が同じ 2 つでは、いつも `null` */
  readonly crossing: Crossing | 'none' | null;
  /** どちらかが不足するか。分かれ目と、逆になった所は、そこまでで探している */
  readonly isCut: boolean;
  /** 「前」が止まった不足。ここまでに止まっていなければ `null`（CMP-05） */
  readonly stoppedAt: { readonly month: number; readonly payment: Shortage['payment'] } | null;
}

/** いまの所と同じ所の、「前」の記録（CMP-03） */
export const matchedRecord = ({ run, position }: Session, before: Run): TransactionRecord => before.records[matchAt(run, position, before).position]!;

export function versusAt(session: Session, before: Run): Versus {
  const { run, position } = session;
  const [mine, theirs] = [run.records[position]!, matchedRecord(session, before)].map(({ state }) => {
    const { cash, receivable, workInProgress } = gapOf(state);
    return { cash, receivable, workInProgress, profit: state.balances.sales - state.balances.costOfSales };
  }) as [Record<(typeof ROWS)[number], number>, Record<(typeof ROWS)[number], number>];
  const pair = (key: (typeof ROWS)[number]): Pair<number> => ({ before: theirs[key], after: mine[key] });
  const stopped = matchAt(run, position, before).stopped ? before.records[before.firstShortage!]! : null;
  return {
    rows: { cash: pair('cash'), profit: pair('profit'), receivable: pair('receivable'), workInProgress: pair('workInProgress') },
    endings: { before: endingOf(before), after: endingOf(run) },
    limits: { before: limitOf(before.conditions), after: limitOf(run.conditions) },
    divergences: { profit: divergenceOf(run, before, 'profit'), cash: divergenceOf(run, before, 'cash') },
    crossing: run.conditions.developmentMonths === before.conditions.developmentMonths ? null : (crossingOf(run, before) ?? 'none'),
    isCut: run.firstShortage !== null || before.firstShortage !== null,
    stoppedAt: stopped && { month: stopped.month, payment: stopped.shortage!.payment },
  };
}

/** 違う条件を、「伸び（月） 0 → 30」のように書く */
export function writtenDifference({ key, ...pair }: Difference, { conditions: t }: Text): string {
  const written = (value: Difference['before']): string => {
    if (value === null) return t.noLoan; // 遅れる代金も、借入も「無し」
    if (typeof value === 'object' && 'deal' in value) return t.wholeDelay(value.deal, value.months);
    if (typeof value === 'object') return t.wholeLoan(man(value.amount), value.borrowMonth, value.repayMonth);
    if (key === 'receiptLag' || key === 'paymentLag') return t.lags[value]!;
    if (key === 'developmentMonths') return t.months(value);
    return key === 'costRate' || key === 'advanceRate' ? `${value}%` : man(value);
  };
  return `${t[key]} ${written(pair.before)} → ${written(pair.after)}`;
}
/** 分かれ目の取引と、その直後の 2 つの金額（P12） */
export const writtenDivergence = ({ month, kind, before, after }: Divergence, text: Text): string => text.versus.splitAt(text.in(month, kind), man(before), man(after));
