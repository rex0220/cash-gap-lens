// 取引の流れの形（UI-01・15・25、設計書 5.7・6.8・8.8）。注文 1 件が 1 行。上の段は代金が入るまで、下の段は原価を払うまで。
// 横の位置は、取引の場所（AD-15）。額は、記録を作るのと同じ関数で求める（AD-26）。まだ起きていない月の分も要るため。
import { type Conditions, type Deal, dealOf, dueMonthOf, placeOf, placesOf, receiptMonthOf, type Run, type Session } from '../../engine';
import { man, type Text } from '../../text';
import type { FigureSize } from './gap';
import { widthOf } from './scale';

const MONTH = 24;
/**
 * 一度に見せる注文と月の数。条件だけで決まるので、進めても変わらない。まだ納品していない注文と、まだ入金されていない売上は、いつも中にある。
 * 入金は、遅くて納品の 2 か月後。遅れる代金のある会社では、その月数だけ増やす（UI-25）
 */
function shapeOf({ developmentMonths: d, receiptLag, delay }: Conditions): { readonly rowCount: number; readonly columnCount: number } {
  const [rows, columns] = d === 1 ? [4, 6] : [d + 2, 2 * d + 3];
  if (delay === null) return { rowCount: rows, columnCount: columns };
  const wait = receiptLag + delay.months;
  const rowCount = Math.max(rows, d + wait);
  return { rowCount, columnCount: Math.max(columns, rowCount + d + 1, rowCount + d - 1 + wait) };
}

/** 塗る所 1 つ */
export interface FlowSpan {
  readonly from: number;
  readonly to: number;
  /** 過ぎた所までの、塗りの右の端。まだ始まっていなければ `null` */
  readonly filled: number | null;
  /** 納品か、入金か、支払いが済んだか */
  readonly isDone: boolean;
}
/** 入金か、支払いの丸。`text` は、左に書く、その月の原価 */
export interface FlowDot {
  readonly x: number;
  readonly isDone: boolean;
  readonly text: string | null;
}
export interface FlowBar {
  readonly key: 'workInProgress' | 'receivable' | 'payable';
  /** 受注から納品まで、納品から入金まで、まだ払っていない原価がある間 */
  readonly spans: readonly FlowSpan[];
  /** 納品の丸。開発が 2 か月以上なら、売掛金の棒だけ */
  readonly start: { readonly x: number; readonly isDone: boolean } | null;
  readonly ends: readonly FlowDot[];
  readonly y: number;
  readonly height: number;
  /** すべて済んだか */
  readonly isDone: boolean;
  /** 棒の右に書く、入る額と出る額。場所が無ければ `null` */
  readonly text: string | null;
  /** 棒の中に書く、作りかけの額。場所が無ければ `null` */
  readonly inside: { readonly x: number; readonly text: string } | null;
}
export interface FlowRow {
  /** 何か月目の注文か */
  readonly deal: number;
  readonly sales: number;
  /** 月ごとの原価 */
  readonly costs: readonly number[];
  readonly top: number;
  readonly height: number;
  /** 前金。無ければ `null` */
  readonly advance: { readonly x: number; readonly isDone: boolean } | null;
  readonly bars: readonly FlowBar[];
  /** 遅れる代金の、予定の月の線。棒と丸より、上下に長い（P66）。遅れない注文では `null` */
  readonly due: { readonly x: number; readonly top: number; readonly bottom: number } | null;
  /** 売上の額を、月の下に書く場所があるか */
  readonly hasSales: boolean;
  /** 注文を受けた月を書くか。小さい図の低い行では、重ならないように、いちばん新しい行から数えて、間をあける */
  readonly hasMonth: boolean;
  /** 押して移る記録（STP-04）。納品に着いたことが無ければ、開発が 2 か月以上なら受注、1 か月なら `null` */
  readonly goal: { readonly kind: 'deliver' | 'order'; readonly position: number } | null;
}
export interface FlowFigure {
  readonly box: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };
  /** 月の境の線。月の字は、狭ければ数だけにし、もっと狭ければ、間をあけて書く */
  readonly months: readonly { readonly month: number; readonly line: number; readonly x: number; readonly isNow: boolean; readonly label: 'full' | 'number' | null }[];
  readonly rows: readonly FlowRow[];
  readonly now: number;
  /** 丸の半径。上と下の段の丸が重ならず、当月末の支払いの短い棒を、4 割より多く隠さない大きさ */
  readonly radius: number;
  /** 月ごとの原価の字の大きさ */
  readonly partSize: number;
}

/** 注文 1 件の、変わらない値と、記録の番号。36 か月の中で起きなければ `null` */
interface Known extends Deal {
  readonly order: number;
  readonly delivery: number | null;
  readonly receive: number | null;
  readonly advanced: number | null;
  /** 月ごとの原価の支払い */
  readonly pays: readonly (number | null)[];
}
/** 36 か月ぶんの注文。進めても変わらないので、`Run` ごとに 1 回だけ調べる */
const known = new WeakMap<Run, readonly Known[]>();
function dealsOf(run: Run): readonly Known[] {
  const found = known.get(run);
  if (found !== undefined) return found;
  // 原価の支払いは月ごとに 1 回で、何件かの注文の分をまとめて払う。ほかは、注文ごと
  const positions = new Map(run.records.map(({ kind, month, deal, position }) => [`${kind} ${kind === 'pay-cost' ? month : deal}`, position]));
  const find = (kind: 'order' | 'advance' | 'deliver' | 'receive' | 'receive-late' | 'pay-cost', of: number): number | null => positions.get(`${kind} ${of}`) ?? null;
  const deals = Array.from({ length: 36 }, (_, index): Known => {
    const deal = index + 1;
    const amounts = dealOf(run.conditions, deal);
    return {
      ...amounts,
      order: find('order', deal)!,
      delivery: find('deliver', deal),
      receive: find('receive', deal) ?? find('receive-late', deal),
      advanced: find('advance', deal),
      pays: amounts.costs.map((_, passed) => find('pay-cost', deal + passed + run.conditions.paymentLag)),
    };
  });
  known.set(run, deals);
  return deals;
}

export function flowFigure({ run, position, reached }: Session, { width, height, fontSize, isSmall }: FigureSize, text: Text): FlowFigure {
  const { receiptLag, paymentLag, developmentMonths, delay } = run.conditions;
  const isLong = developmentMonths > 1;
  const { rowCount, columnCount } = shapeOf(run.conditions);
  const here = run.records[position]!;
  const now = placesOf(run)[position]!;
  const thisMonth = Math.max(1, here.month);
  const first = Math.max(1, thisMonth - rowCount + 1);
  const all = dealsOf(run);

  const box = { left: 0, right: width - 2, top: isSmall ? 2 : fontSize * 1.6, bottom: height - (isSmall ? fontSize * 1.35 : 3) };
  const rowHeight = (box.bottom - box.top) / rowCount;
  const barHeight = Math.min(rowHeight * 0.34, isSmall ? 16 : 22);
  const between = Math.min(rowHeight * 0.08, 8);
  const hasText = isSmall ? barHeight > fontSize : rowHeight > fontSize * 2.6;
  const hasSales = !isSmall && rowHeight > fontSize * 2.8;

  // 横の縮尺。右に書く額がはみ出さないように決める。36 件の全部から決めるので、進めても動かない
  const widest = (texts: readonly string[], size = fontSize): number => Math.max(...texts.map((each) => widthOf(each, size)));
  box.left = widest([text.month(36), ...(hasSales ? all.map(({ sales }) => man(sales)) : [])]) + 8;
  const received = ({ sales, advance }: Deal): string => `+${man(sales - advance)}`;
  const receivedLate = (each: Deal): string => `${received(each)} ${text.flow.late}`;
  const paid = ({ cost }: Deal): string => `−${man(cost)}`;
  const room = box.right - box.left;
  const last = rowCount + developmentMonths - 1; // いちばん新しい注文を納品する月。左の端の月から数える
  const ends = [
    { end: placeOf(last + receiptLag, 'receive'), texts: all.map(received) },
    { end: placeOf(last + paymentLag, 'pay-cost'), texts: all.map(paid) },
    ...(delay === null ? [] : [{ end: placeOf(last + receiptLag + delay.months, 'receive-late'), texts: [receivedLate(all[delay.deal - 1]!)] }]),
  ];
  const scale = Math.min(room / (columnCount * MONTH), ...ends.map(({ end, texts }) => (room - 9 - (hasText ? widest(texts) : 0)) / end));
  const xOf = (place: number): number => box.left + scale * (place - (first - 1) * MONTH);
  const shortest = scale * (placeOf(1, 'pay-cost') - placeOf(1, 'work'));
  const radius = Math.min(isSmall ? 4 : 5, (barHeight + between) / 2, isLong ? shortest * 0.4 : Infinity);
  const partSize = fontSize * 0.8;
  // 月ごとの原価は、その月の列の中に書く。36 件に 1 つでも入らない額があれば、どの行でも省く。行ごとに決めると、まだらに欠ける
  const hasParts = isLong && hasText && !isSmall && widest(all.flatMap(({ costs }) => costs.map(man)), partSize) + radius + 3 <= scale * placeOf(1, 'pay-cost');

  const spanOf = (from: number, to: number, isDone: boolean): FlowSpan => ({ from: xOf(from), to: xOf(to), filled: now >= from ? xOf(Math.min(now, to)) : null, isDone });
  const isPast = (record: number | null): boolean => record !== null && record <= position;

  // 間をあけない高さは、字の大きさの 9 割から。数字と短い言葉だけなので、上と下の空きは、少し重なってよい。
  // 遅れる代金のある会社では、行が 9〜11 に増えると、9 割では上と下が触れて見えるので、字の大きさより少し広くする（8.8）
  const rowsPerLabel = Math.max(1, Math.ceil((fontSize * (delay === null ? 0.9 : 1.05)) / rowHeight));

  const rowOf = (deal: number, top: number, hasMonth: boolean): FlowRow => {
    const each = all[deal - 1]!;
    const { sales, costs, order, delivery, receive, advanced, pays } = each;
    const upper = top + (rowHeight - barHeight * 2 - between) / 2;
    const [ordered, delivered] = [placeOf(deal, 'order'), placeOf(deal + developmentMonths - 1, 'deliver')];
    const start = { x: xOf(delivered), isDone: now >= delivered };
    const advance = advanced === null ? null : { x: xOf(placeOf(deal, 'advance')), isDone: isPast(advanced) };

    const isLate = deal === delay?.deal;
    const waiting = spanOf(delivered, placeOf(receiptMonthOf(run.conditions, deal), isLate ? 'receive-late' : 'receive'), isPast(receive));
    const [middle, reach] = [upper + barHeight / 2, Math.max(barHeight / 2, radius) + 3];
    const due = isLate ? { x: xOf(placeOf(dueMonthOf(run.conditions, deal), 'receive')), top: middle - reach, bottom: middle + reach } : null;
    // 月ごとの、原価が出てから払うまで。翌月末の支払いでは、払う前に次の月の分が出るので、1 本につながる（P38）
    const unpaid = costs.map((_, index) => ({ from: isLong ? placeOf(deal + index, 'work') : delivered, to: placeOf(deal + index + paymentLag, 'pay-cost'), isDone: isPast(pays[index]!) }));
    const final = unpaid.at(-1)!;

    /** 作りかけの棒の中の字。長いほうが入らなければ、額だけにする。途中の額の、いちばん長い字で決めるので、進めても変わらない */
    const insideOf = (): FlowBar['inside'] => {
      const spent = here.state.works.find((lot) => lot.deal === deal)?.amount ?? 0;
      if (!hasText || isSmall || spent === 0) return null;
      const x = advance === null ? xOf(ordered) + 6 : advance.x + radius + 4;
      const sums = costs.map((_, index) => man(costs.slice(0, index + 1).reduce((sum, cost) => sum + cost, 0)));
      const write = [text.flow.work, (amount: string) => amount].find((as) => x + widest(sums.map(as)) + radius + 2 <= start.x);
      return write === undefined ? null : { x, text: write(man(spent)) };
    };
    const common = { height: barHeight, start: null, ends: [], text: null, inside: null };
    const making: FlowBar = { ...common, key: 'workInProgress', y: upper, spans: [spanOf(ordered, delivered, isPast(delivery))], isDone: isPast(delivery), inside: insideOf() };
    return {
      deal,
      sales,
      costs,
      top,
      height: rowHeight,
      advance,
      bars: [
        ...(isLong ? [making] : []),
        { ...common, key: 'receivable', y: upper, spans: [waiting], start, ends: [{ x: waiting.to, isDone: waiting.isDone, text: null }], isDone: waiting.isDone, text: hasText ? (isLate ? receivedLate : received)(each) : null },
        {
          ...common,
          key: 'payable',
          y: upper + barHeight + between,
          spans: (paymentLag === 0 ? unpaid : [{ ...final, from: unpaid[0]!.from }]).map(({ from, to, isDone }) => spanOf(from, to, isDone)),
          start: isLong ? null : start,
          ends: unpaid.map(({ to, isDone }, index) => ({ x: xOf(to), isDone, text: hasParts ? man(costs[index]!) : null })),
          isDone: final.isDone,
          text: hasText ? paid(each) : null,
        },
      ],
      due,
      hasSales,
      hasMonth,
      goal: delivery !== null && delivery <= reached ? { kind: 'deliver', position: delivery } : isLong ? { kind: 'order', position: order } : null,
    };
  };
  const rows = Array.from({ length: thisMonth - first + 1 }, (_, index) => first + index)
    .filter((deal) => placeOf(deal, 'order') <= now)
    .map((deal, index, { length }) => rowOf(deal, box.top + rowHeight * (deal - first), (length - 1 - index) % rowsPerLabel === 0));

  const column = scale * MONTH;
  const isRoomy = !isSmall && column > widthOf(text.month(36), fontSize) + 4;
  const every = Math.max(1, Math.ceil((fontSize * 1.5) / column));
  const months = Array.from({ length: columnCount }, (_, index) => {
    const month = first + index;
    const x = xOf((month - 0.5) * MONTH);
    const isInside = x + widthOf(String(month), fontSize) / 2 <= width; // 文字を大きくした狭い窓では、右の端の月の字が、図からはみ出す
    return { month, line: xOf((month - 1) * MONTH), x, isNow: month === thisMonth, label: isRoomy ? ('full' as const) : index % every === 0 && isInside ? ('number' as const) : null };
  });
  return { box, months, rows, now: xOf(now), radius, partSize };
}
