// 取引の流れの形（UI-01、設計書 5.7）。注文 1 件が 1 行。上の段は代金が入るまで、下の段は原価を払うまで。
// 横の位置は、取引の場所（AD-15）。額は、納品の記録の後に残っている、その注文の分から読む。計算し直さない。
import { deliveryOf, placeOf, placesOf, type Run, type Session } from '../../engine';
import { man } from '../../text';
import type { FigureSize } from './gap';
import { widthOf } from './scale';

const MONTH = 24;
/** 一度に見せる注文と月の数。入金は、遅くて納品の 2 か月後なので、まだ入金されていない売上は、いつも中にある */
const ROWS = 4;
const COLUMNS = 6;

/** 納品から、入金か支払いまでの棒 */
export interface FlowBar {
  readonly key: 'receivable' | 'payable';
  readonly from: number;
  readonly to: number;
  /** 過ぎた所までの、塗りの右の端。まだ納品していなければ `null` */
  readonly filled: number | null;
  readonly y: number;
  readonly height: number;
  /** 入金か支払いが済んだか */
  readonly isDone: boolean;
  /** 棒の右に書く、入る額と出る額。場所が無ければ `null` */
  readonly text: string | null;
}
export interface FlowRow {
  /** 何か月目の注文か */
  readonly deal: number;
  readonly sales: number;
  readonly top: number;
  readonly height: number;
  /** 前金。無ければ `null` */
  readonly advance: { readonly x: number; readonly isDone: boolean } | null;
  readonly bars: readonly FlowBar[];
  /** 売上の額を、月の下に書く場所があるか */
  readonly hasSales: boolean;
  /** 押して移る、納品の記録の番号。まだ着いたことが無ければ `null` */
  readonly delivery: number | null;
}
export interface FlowFigure {
  readonly box: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };
  /** 月の境の線。月の字は、狭ければ数だけにするか、1 つおきにする */
  readonly months: readonly { readonly month: number; readonly line: number; readonly x: number; readonly isNow: boolean; readonly label: 'full' | 'number' | null }[];
  readonly rows: readonly FlowRow[];
  readonly now: number;
  /** 丸の半径。上と下の段の丸が、重ならない大きさ */
  readonly radius: number;
}

/** 注文 1 件の、変わらない値 */
interface Deal {
  readonly sales: number;
  /** 前金を除いた、後で入る額 */
  readonly receivable: number;
  readonly payable: number;
  readonly delivery: number;
  readonly advance: number | null;
  /** 入金と支払いの記録の番号。36 か月の中で起きなければ `null` */
  readonly receive: number | null;
  readonly pay: number | null;
}
function dealOf(run: Run, deal: number): Deal {
  const delivery = deliveryOf(run, deal);
  const { amount, state } = run.records[delivery]!;
  const amountIn = (lots: typeof state.receivables): number => lots.find((lot) => lot.deal === deal)!.amount;
  const find = (kind: 'advance' | 'receive' | 'pay-cost'): number | null => run.records.find((record) => record.kind === kind && record.deal === deal)?.position ?? null;
  return { sales: amount, receivable: amountIn(state.receivables), payable: amountIn(state.payables), delivery, advance: find('advance'), receive: find('receive'), pay: find('pay-cost') };
}

/** 36 か月ぶんの注文。進めても変わらないので、`Run` ごとに 1 回だけ調べる */
const known = new WeakMap<Run, readonly Deal[]>();
function dealsOf(run: Run): readonly Deal[] {
  const deals = known.get(run) ?? Array.from({ length: 36 }, (_, index) => dealOf(run, index + 1));
  known.set(run, deals);
  return deals;
}

/** `monthOf` は、行の見出しに書く月の名前 */
export function flowFigure({ run, position, reached }: Session, { width, height, fontSize, isSmall }: FigureSize, monthOf: (month: number) => string): FlowFigure {
  const { receiptLag, paymentLag } = run.conditions;
  const here = run.records[position]!;
  const now = placesOf(run)[position]!;
  const thisMonth = Math.max(1, here.month);
  const first = Math.max(1, thisMonth - ROWS + 1);
  const all = dealsOf(run);

  const box = { left: 0, right: width - 2, top: isSmall ? 2 : fontSize * 1.6, bottom: height - (isSmall ? fontSize * 1.35 : 3) };
  const rowHeight = (box.bottom - box.top) / ROWS;
  const barHeight = Math.min(rowHeight * 0.34, isSmall ? 16 : 22);
  const between = Math.min(rowHeight * 0.08, 8);
  const hasText = isSmall ? barHeight > fontSize : rowHeight > fontSize * 2.6;
  const hasSales = !isSmall && rowHeight > fontSize * 2.8;

  // 横の縮尺。右に書く額がはみ出さないように決める。36 件の全部から決めるので、進めても動かない
  const widest = (texts: readonly string[]): number => Math.max(...texts.map((text) => widthOf(text, fontSize)));
  box.left = widest([monthOf(36), ...(hasSales ? all.map(({ sales }) => man(sales)) : [])]) + 8;
  const ENDS = { receivable: { sign: '+', lag: receiptLag, kind: 'receive' }, payable: { sign: '−', lag: paymentLag, kind: 'pay-cost' } } as const;
  const room = box.right - box.left;
  const scale = Math.min(
    room / (COLUMNS * MONTH),
    ...(['receivable', 'payable'] as const).map((key) => (room - 9 - (hasText ? widest(all.map((deal) => ENDS[key].sign + man(deal[key]))) : 0)) / placeOf(ROWS + ENDS[key].lag, ENDS[key].kind)),
  );
  const xOf = (place: number): number => box.left + scale * (place - (first - 1) * MONTH);

  const rows = all.slice(first - 1, thisMonth).flatMap((each, index): readonly FlowRow[] => {
    const deal = first + index;
    if (placeOf(deal, 'order') > now) return [];
    const top = box.top + rowHeight * index;
    const start = placeOf(deal, 'deliver');
    const barOf = (key: 'receivable' | 'payable', done: number | null, y: number): FlowBar => {
      const { sign, lag, kind } = ENDS[key];
      const end = placeOf(deal + lag, kind);
      return { key, from: xOf(start), to: xOf(end), filled: now >= start ? xOf(Math.min(now, end)) : null, y, height: barHeight, isDone: done !== null && done <= position, text: hasText ? sign + man(each[key]) : null };
    };
    const upper = top + (rowHeight - barHeight * 2 - between) / 2;
    return [
      {
        deal,
        sales: each.sales,
        top,
        height: rowHeight,
        advance: each.advance === null ? null : { x: xOf(placeOf(deal, 'advance')), isDone: each.advance <= position },
        bars: [barOf('receivable', each.receive, upper), barOf('payable', each.pay, upper + barHeight + between)],
        hasSales,
        delivery: each.delivery <= reached ? each.delivery : null,
      },
    ];
  });

  const column = scale * MONTH;
  const isRoomy = !isSmall && column > widthOf(monthOf(36), fontSize) + 4;
  const every = column > fontSize * 1.5 ? 1 : 2;
  const months = Array.from({ length: COLUMNS }, (_, index) => {
    const month = first + index;
    return { month, line: xOf((month - 1) * MONTH), x: xOf((month - 0.5) * MONTH), isNow: month === thisMonth, label: isRoomy ? ('full' as const) : index % every === 0 ? ('number' as const) : null };
  });
  return { box, months, rows, now: xOf(now), radius: Math.min(isSmall ? 4 : 5, (barHeight + between) / 2) };
}
