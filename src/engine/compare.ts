// 2 つの結果の、取引のそろえ方と、分かれ目（設計書 5.3）、月末の現金の入れ替わり（6.6）。そろえ方と分かれ目は、取引の「場所」だけで決める（AD-15）。
import { frozen } from './frozen';
import type { Kind, MonthlyKind, Run, State } from './run';
import { monthEndsOf } from './statements';

/** 1 か月を、いくつに分けるか。終わりの 3 つは、余白 */
const MONTH_PARTS = 24;
/** 月の中の場所（AD-24）。支払いの 2 つ前と 1 つ前は、不足と、足した元手に使う。公開した図の横の位置が動かないように、後から足す取引は、空いている所に入れる。入金の遅れは、予定どおりの入金と同じ所（AD-33） */
const PARTS: Readonly<Record<MonthlyKind, number>> = { order: 3, advance: 6, work: 7, deliver: 9, 'receive-late': 11, receive: 12, late: 12, borrow: 15, 'pay-cost': 18, repay: 21 };

/** 毎月の取引の場所。36 か月目より後の、まだ来ない入金の場所も、同じ式で決まる */
export const placeOf = (month: number, kind: MonthlyKind): number => (month - 1) * MONTH_PARTS + PARTS[kind];

/** 記録ごとの場所。始まりは 0。同じ種類の取引は、どの月でも、どの会社でも、月の中の同じ所に来る。どの `Run` でも、必ず増える */
export function placesOf({ records }: Run): readonly number[] {
  return frozen(
    records.map(({ month, kind, shortage }, position) => {
      if (kind === 'start') return 0;
      if (kind === 'shortage') return placeOf(month, shortage!.payment) - 2;
      if (kind === 'top-up') return placeOf(month, records[position - 1]!.shortage!.payment) - 1; // 足した元手の前は、必ずその不足
      return placeOf(month, kind);
    }),
  );
}

export interface Match {
  /** 「前」の、いま示す記録の番号 */
  readonly position: number;
  /** 「前」は、ここより手前で不足して止まったか（CMP-05） */
  readonly stopped: boolean;
}

/** 「後」の次の記録より手前にある、いちばん先の「前」の記録（CMP-03）。「前」の初めの不足から先は返さない */
export function matchAt(run: Run, position: number, before: Run): Match {
  if (!Number.isInteger(position) || position < 0 || position >= run.records.length) throw new RangeError(`その番号の記録はありません: ${position}`);
  const limit = placesOf(run)[position + 1] ?? Infinity;
  const last = placesOf(before).filter((place) => place < limit).length - 1; // 場所は必ず増えるので、手前にある数で決まる。始まりは、いつも手前
  const { firstShortage } = before;
  const stopped = firstShortage !== null && firstShortage <= last;
  return frozen({ position: stopped ? firstShortage - 1 : last, stopped });
}

/** 比べる値 */
export type Measure = 'cash' | 'profit';

export interface Divergence {
  readonly place: number;
  readonly month: number;
  readonly kind: Kind;
  /** その取引が、どちらにあるか */
  readonly who: 'both' | 'after' | 'before';
  /** その取引の後の、2 つの金額 */
  readonly before: number;
  readonly after: number;
  /** 移る先の「後」の記録の番号。取引が「前」だけにあれば、その手前の記録 */
  readonly position: number;
}

const MEASURES: Readonly<Record<Measure, (state: State) => number>> = {
  cash: ({ balances }) => balances.cash,
  profit: ({ balances }) => balances.sales - balances.costOfSales,
};

/** 値が初めて違った取引（CMP-04）。どちらかの初めの不足の手前までで探し、無ければ `null` */
export function divergenceOf(run: Run, before: Run, what: Measure): Divergence | null {
  const valueOf = MEASURES[what];
  const places = { after: placesOf(run), before: placesOf(before) };
  const endOf = ({ firstShortage }: Run, own: readonly number[]): number => (firstShortage === null ? Infinity : own[firstShortage]!);
  const end = Math.min(endOf(run, places.after), endOf(before, places.before));

  const at = { after: 0, before: 0 }; // どちらも、始まりから
  for (let place = 0; place < end; place = Math.min(places.after[at.after + 1] ?? Infinity, places.before[at.before + 1] ?? Infinity)) {
    if (places.after[at.after + 1] === place) at.after += 1;
    if (places.before[at.before + 1] === place) at.before += 1;
    const [mine, theirs] = [run.records[at.after]!, before.records[at.before]!];
    const values = { before: valueOf(theirs.state), after: valueOf(mine.state) };
    if (values.before === values.after) continue;
    const isMine = places.after[at.after] === place;
    const { month, kind } = isMine ? mine : theirs;
    return frozen({ place, month, kind, who: isMine ? (places.before[at.before] === place ? 'both' : 'after') : 'before', ...values, position: at.after });
  }
  return null;
}

/** 月末の現金の多いほうが、逆になった所（EXP-05） */
export interface Crossing {
  /** 逆になった月と、その月末の 2 つの現金 */
  readonly month: number;
  readonly before: number;
  readonly after: number;
  /** 初めて差が付いた月と、そのとき多かったほう */
  readonly since: number;
  readonly first: 'before' | 'after';
}

/**
 * 月末の現金の多いほうが、初めて差が付いた月と逆になる、最初の月。同じ額の月は飛ばす。
 * どちらかが初めて不足する月より前だけを見る。逆にならなければ（一度も差が付かないときも）`null`
 */
export function crossingOf(run: Run, before: Run): Crossing | null {
  const shortIn = ({ records, firstShortage }: Run): number => (firstShortage === null ? Infinity : records[firstShortage]!.month);
  const until = Math.min(shortIn(run), shortIn(before));
  const theirs = monthEndsOf(before);
  let start: Pick<Crossing, 'since' | 'first'> | null = null;
  for (const [index, { month, cash }] of monthEndsOf(run).entries()) {
    if (month >= until) break;
    const other = theirs[index]!.cash;
    if (cash === other) continue;
    const more = cash > other ? 'after' : 'before';
    start ??= { since: month, first: more };
    if (more !== start.first) return frozen({ month, before: other, after: cash, ...start });
  }
  return null;
}
