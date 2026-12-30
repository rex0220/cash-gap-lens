// すき間の図の形（UI-02・05・08、設計書 5.6）。点の並びと印を返すだけで、SVG の要素にするのは panels/ がする。
// 横の位置は、取引の場所（AD-15）。値は、次の取引まで横に伸ばす。
import { type Divergence, divergenceOf, type Gap, gapOf, type Measure, placesOf, type Run, type Session } from '../../engine';
import { type Span, SPANS, type View } from '../../share/view';
import { man, type Text } from '../../text';
import { niceStep, ticksIn, widthOf } from './scale';
import { MEASURES } from './versus';

/** 1 か月の幅と、36 か月目の終わり（場所の単位） */
const MONTH = 24;
const LAST = 36 * MONTH;

/** すき間を作っている 5 つ。初めの 2 つは現金を減らし、残りは増やす */
export const FILLS = ['receivable', 'workInProgress', 'loan', 'advances', 'payable'] as const;
export type FillKey = (typeof FILLS)[number];
/** 現金を減らす側か（UI-02・14） */
export const isReducing = (key: FillKey): boolean => key === 'receivable' || key === 'workInProgress';

/** 取引 1 件ぶんの、塗りの長方形 */
export interface Band {
  readonly from: number;
  readonly to: number;
  readonly upper: number;
  readonly lower: number;
}
/** 階段の線の、取引 1 件ぶん */
export interface Level {
  readonly from: number;
  readonly to: number;
  readonly y: number;
}
interface Lines {
  readonly equity: readonly Level[];
  readonly cash: readonly Level[];
}
export interface ShortageMark {
  readonly position: number;
  readonly x: number;
  /** 現金の高さ。✕ を置く */
  readonly y: number;
  /** 0 から、足りない額だけ下までの棒 */
  readonly bar: { readonly from: number; readonly to: number };
  /** ✕ の腕の長さ。月の幅が狭ければ、過ぎた不足は小さくする */
  readonly arm: number;
  readonly when: 'past' | 'now' | 'ahead';
}
export interface TopUpMark {
  readonly x: number;
  readonly from: number;
  readonly to: number;
}
/** 「前」の不足。丸で囲んだ ✕ */
export interface Ring {
  readonly x: number;
  /** 不足した所の、現金の高さ */
  readonly from: number;
  /** 印を置く高さ。ほかの印か字に重なるときは、`from` から上か下へずらし、点線でつなぐ */
  readonly y: number;
  /** 上の端の「前: ここで不足」から下ろす、点線の始まり。字を書かなければ `null` */
  readonly top: number | null;
  /** 着いたことのある所のうち、いまより先にあるか。薄くする */
  readonly isFaint: boolean;
}
/** 比べている相手 */
export interface Earlier {
  /** 着いたことのある所までの、2 本の線 */
  readonly lines: Lines;
  /** 「先も見せる」の、その先の 2 本の線。初めの不足まで */
  readonly ahead: Lines;
  readonly ring: Ring | null;
}
/** 分かれ目の ◇（CMP-04） */
export interface Split {
  readonly what: Measure;
  readonly divergence: Divergence;
  readonly x: number;
  readonly y: number;
}
export interface Label {
  /** `stopped` は「前: ここで不足」 */
  readonly key: 'equity' | 'cash' | 'gap' | 'short' | 'stopped';
  readonly x: number;
  readonly y: number;
  readonly anchor: 'start' | 'end';
  readonly text: string;
}

export interface GapFigure {
  readonly box: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number };
  /** 縦軸。円の値と、その高さ。下の端に近い数は書かない */
  readonly ticks: readonly { readonly value: number; readonly y: number; readonly text: string | null }[];
  readonly monthLines: readonly number[];
  readonly months: readonly { readonly month: number; readonly x: number; readonly isNow: boolean }[];
  readonly zero: number;
  readonly fills: Readonly<Record<FillKey, readonly Band[]>>;
  /** 着いたことのある所の、2 本の線 */
  readonly lines: Lines;
  /** 「先も見せる」の、まだ着いていない所の 2 本の線 */
  readonly ahead: Lines;
  readonly shortages: readonly ShortageMark[];
  readonly topUps: readonly TopUpMark[];
  /** 「前」。比べていなければ `null` */
  readonly earlier: Earlier | null;
  /** 着いたことのある分かれ目。現金が後（上に描く） */
  readonly splits: readonly Split[];
  /** いまの取引の帯と、取引の場所の縦の線（`at`）。`to` は比べる所で、いつも、次の取引の場所 */
  readonly now: { readonly at: number; readonly from: number; readonly to: number };
  /** 着いたことのある所のうち、いまより先。薄くする。無ければ `null` */
  readonly veil: { readonly from: number; readonly to: number } | null;
  readonly labels: readonly Label[];
  /** すき間の高さを示す矢印。2 本の線が近いか、横に場所が無ければ `null` */
  readonly arrow: { readonly x: number; readonly from: number; readonly to: number } | null;
  /** 左下の単位。縦軸の数より幅が広ければ、字を小さくする（英語の「¥10,000」） */
  readonly unit: { readonly x: number; readonly y: number; readonly fontSize: number };
}

/** いま描く範囲。いまの月が入らなければ、入るいちばん小さい範囲（AD-17） */
export const spanFor = (chosen: Span, month: number): Span => SPANS.find((span) => span >= chosen && span >= month) ?? 36;

/** 塗りの積み方（円）。売掛金と、作りかけは「元手＋利益」から下へ。その底から、残りの 3 つを上へ積むと、現金の高さになる（ACC-02） */
export function stackOf(gap: Gap): Readonly<Record<FillKey, { readonly lower: number; readonly upper: number }>> {
  const middle = gap.capitalAndProfit - gap.receivable;
  const floor = middle - gap.workInProgress;
  const [loan, advances] = [floor + gap.loan, floor + gap.loan + gap.advances];
  return {
    receivable: { lower: middle, upper: gap.capitalAndProfit },
    workInProgress: { lower: floor, upper: middle },
    loan: { lower: floor, upper: loan },
    advances: { lower: loan, upper: advances },
    payable: { lower: advances, upper: advances + gap.payable },
  };
}

/** 図の大きさと、文字の大きさ（ピクセル） */
export interface FigureSize {
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
  readonly isSmall: boolean;
}

const NO_LINES: Lines = { equity: [], cash: [] };

/** `before` は、比べている相手。小さい図では、形だけを見せ、数・月・目盛り・◇ を書かない */
export function gapFigure({ run, position, reached }: Session, before: Run | null, { span: chosen, isAhead }: Pick<View, 'span' | 'isAhead'>, { width, height, fontSize, isSmall }: FigureSize, { gap: words, unit }: Pick<Text, 'gap' | 'unit'>): GapFigure {
  const { records } = run;
  const here = records[position]!;
  const places = placesOf(run);
  const span = spanFor(chosen, here.month);
  const end = span * MONTH;
  const gaps = records.filter((_, index) => places[index]! < end).map(({ state }) => gapOf(state));
  const lastInside = gaps.length - 1;

  // 「前」は、初めの不足の手前まで（CMP-05）。その先は、縦軸にも入れない
  const others = before === null ? [] : before.records.slice(0, before.firstShortage ?? before.records.length).map(({ state }) => gapOf(state));
  const theirPlaces = before === null ? [] : placesOf(before);

  // 縦軸は、範囲の中の、「後」の全部の記録と「前」で決める。進めても動かない
  const floors = gaps.map((gap) => stackOf(gap).workInProgress.lower);
  let low = Math.min(0, ...floors);
  let high = Math.max(...[...gaps, ...others.filter((_, index) => theirPlaces[index]! < end)].flatMap(({ capitalAndProfit, cash }) => [capitalAndProfit, cash]));
  const tick = niceStep(high - low, isSmall ? 3 : Math.max(2, height / 55));
  high += (high - low) * 0.06;
  if (low < 0) low -= (high - low) * 0.03;
  const values = ticksIn(low, high, tick);

  // 左の余白には、縦軸の数と、その下の単位が入る。単位が月の数にぶつからないように、広いほうに合わせる
  const tickWidth = Math.max(...values.map((value) => widthOf(man(value), fontSize)));
  const unitSize = widthOf(unit, fontSize) > tickWidth + 6 ? fontSize * 0.85 : fontSize;
  const box = isSmall ? { left: 4, right: width - 4, top: 4, bottom: height - 4 } : { left: Math.max(tickWidth + 10, widthOf(unit, unitSize) + 4), right: width - 10, top: fontSize * 0.9, bottom: height - fontSize * 1.7 };
  const xOf = (place: number): number => box.left + ((box.right - box.left) * Math.min(place, end)) / end;
  const yOf = (yen: number): number => box.top + ((box.bottom - box.top) * (high - yen)) / (high - low);
  /** 記録の、横の始まりと終わり。最後の取引は、36 か月目の終わりまで伸ばす */
  const across = (index: number): { readonly from: number; readonly to: number } => ({ from: xOf(places[index]!), to: xOf(places[index + 1] ?? LAST) });
  const linesIn = (from: number, to: number): Lines => {
    const levels = (of: (gap: Gap) => number): readonly Level[] => gaps.slice(from, to + 1).map((gap, index) => ({ ...across(from + index), y: yOf(of(gap)) }));
    return { equity: levels((gap) => gap.capitalAndProfit), cash: levels((gap) => gap.cash) };
  };

  // 「前」の線は、「後」の着いた所の、次の取引の手前まで（CMP-03）。その先は、初めの不足か 36 か月の終わりまで
  const edge = places[reached + 1] ?? LAST;
  /** 先の線の初めに、着いた所の終わりの高さを置く。境でちょうど値が変わっても、縦の線でつながる */
  const joined = (known: readonly Level[], ahead: readonly Level[]): readonly Level[] => (known.length === 0 || ahead.length === 0 ? ahead : [{ ...known.at(-1)!, from: known.at(-1)!.to }, ...ahead]);
  const theirLines = (start: number, stop: number): Lines => {
    const parts = others.flatMap((gap, index) => {
      const [from, to] = [Math.max(start, theirPlaces[index]!), Math.min(stop, theirPlaces[index + 1] ?? LAST)];
      return from < to && from < end ? [{ gap, from: xOf(from), to: xOf(to) }] : [];
    });
    const levels = (of: (gap: Gap) => number): readonly Level[] => parts.map(({ gap, from, to }) => ({ from, to, y: yOf(of(gap)) }));
    return { equity: levels((gap) => gap.capitalAndProfit), cash: levels((gap) => gap.cash) };
  };

  const theirs = { known: theirLines(0, edge), ahead: isAhead ? theirLines(edge, LAST) : NO_LINES };

  const known = gaps.slice(0, reached + 1);
  const stacks = known.map(stackOf);
  const bandsOf = (key: FillKey): readonly Band[] => stacks.map(({ [key]: { lower, upper } }, index) => ({ ...across(index), upper: yOf(upper), lower: yOf(lower) }));

  // 先の線は、次の不足まで。不足で止まっている間は、その先を描かない
  const next = records.findIndex(({ kind }, index) => index >= reached && kind === 'shortage');
  const isShownAhead = isAhead && next !== reached && reached < records.length - 1;

  const monthWidth = xOf(MONTH) - xOf(0);
  const shortages = records.slice(0, lastInside + 1).flatMap(({ shortage }, index): readonly ShortageMark[] => {
    if (shortage === null || !(index <= reached || (isShownAhead && index === next))) return [];
    const when = index === position ? 'now' : index > reached ? 'ahead' : 'past';
    const arm = when === 'past' ? Math.min(5, Math.max(3, monthWidth * 0.3)) : 5;
    return [{ position: index, x: xOf(places[index]!), y: yOf(shortage.cash), bar: { from: yOf(0), to: yOf(-shortage.short) }, arm, when }];
  });
  const topUps = records.slice(0, known.length).flatMap(({ kind, amount }, index): readonly TopUpMark[] => {
    const { capitalAndProfit } = known[index]!;
    return kind === 'top-up' ? [{ x: xOf(places[index]!), from: yOf(capitalAndProfit - amount), to: yOf(capitalAndProfit) }] : [];
  });

  const splits = isSmall || before === null ? [] : MEASURES.flatMap((what): readonly Split[] => {
    const divergence = divergenceOf(run, before, what);
    if (divergence === null || divergence.position > reached || divergence.place >= end) return [];
    return [{ what, divergence, x: xOf(divergence.place), y: yOf(what === 'cash' ? divergence.after : gaps[divergence.position]!.capitalAndProfit) }];
  });

  const every = span <= 12 ? 1 : 3; // 縦の線は、狭ければ 3 か月ごと
  const labelEvery = [1, 2, 3, 6, 12].find((months) => months >= every && monthWidth * months > fontSize * 1.75) ?? 12;
  const count = (length: number, by: number): readonly number[] => Array.from({ length }, (_, index) => (index + 1) * by);

  const { from, to } = across(position);
  // 「前」の不足。止まった所まで進んだか、「先も見せる」なら出す
  const stop = before?.firstShortage ?? null;
  const stopAt = stop === null ? null : theirPlaces[stop]!;
  const isReachable = stopAt !== null && stopAt < end && (stopAt < edge || isAhead);
  const target = !isReachable ? null : {
    x: Math.max(xOf(stopAt), RING + 1), // 小さい図の初めの月では、丸が左にはみ出す
    from: yOf(before!.records[stop!]!.shortage!.cash),
    isFaint: position < reached && stopAt >= (places[position + 1] ?? LAST),
  };
  const { ring, labels, arrow } = placed({ gap: gaps[position]!, short: here.shortage?.short ?? null, from, to, box, shortages, splits, target, isSmall, width, height, yOf, fontSize, words });
  return {
    box,
    ticks: values.map((value) => ({ value, y: yOf(value), text: !isSmall && yOf(value) < box.bottom - fontSize * 0.45 ? man(value) : null })),
    monthLines: count(span / every - 1, every).map((month) => xOf(month * MONTH)),
    months: isSmall ? [] : count(Math.floor(span / labelEvery), labelEvery).map((month) => ({ month, x: xOf((month - 0.5) * MONTH), isNow: month === here.month })),
    zero: yOf(0),
    fills: { receivable: bandsOf('receivable'), workInProgress: bandsOf('workInProgress'), loan: bandsOf('loan'), advances: bandsOf('advances'), payable: bandsOf('payable') },
    lines: linesIn(0, Math.min(reached, lastInside)),
    ahead: isShownAhead ? linesIn(reached, next === -1 ? lastInside : next) : NO_LINES,
    shortages,
    topUps,
    earlier: before === null ? null : { lines: theirs.known, ahead: { equity: joined(theirs.known.equity, theirs.ahead.equity), cash: joined(theirs.known.cash, theirs.ahead.cash) }, ring },
    splits,
    now: { at: from, from: Math.min(from, to - 2), to }, // 細ければ、左へ広げる
    veil: position < reached && to < box.right ? { from: to, to: box.right } : null,
    labels,
    arrow,
    unit: { x: 2, y: height - fontSize * 0.45, fontSize: unitSize },
  };
}

/** 場所の取り合いを調べる長方形 */
interface Area {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
const around = (x: number, y: number, half: number): Area => ({ left: x - half, right: x + half, top: y - half, bottom: y + half });
const isHit = (a: Area, b: Area): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

interface Placing extends Pick<GapFigure, 'box' | 'shortages' | 'splits'> {
  readonly gap: Gap;
  /** いまの記録が不足なら、足りない額 */
  readonly short: number | null;
  readonly from: number;
  readonly to: number;
  /** 「前」の不足の、元の場所 */
  readonly target: Pick<Ring, 'x' | 'from' | 'isFaint'> | null;
  readonly isSmall: boolean;
  readonly width: number;
  readonly height: number;
  readonly yOf: (yen: number) => number;
  readonly fontSize: number;
  readonly words: Text['gap'];
}
/** 「前」の不足の丸の半径と、そのまわりの空き */
export const RING = 8.5;
/** ◇ の、中心から角まで */
export const DIAMOND = 7;

/**
 * いまの取引の横に書く数と、「前」の不足の印の、置き場所。
 * 数は、帯の右に入らなければ、左右の広いほうに書く。どちらにも入らない字は、図の中へ寄せる。高さは、指す線の横を元にして、不足の ✕・◇ と、先に置いた字に重ならない所まで、上下にずらす。
 * 置く順は、残す順（5.6）と同じ。「前」の印は、数の後に、空いた所へ置く
 */
function placed({ gap, short, from, to, box, shortages, splits, target, isSmall, width: whole, height, yOf, fontSize, words }: Placing): Pick<GapFigure, 'labels' | 'arrow'> & { readonly ring: Ring | null } {
  const [equity, cash] = [`${words.equity} ${man(gap.capitalAndProfit)}`, `${words.cash} ${man(gap.cash)}`];
  /** 字の幅と、帯との間の空き */
  const needed = (text: string): number => widthOf(text, fontSize) + 12;
  const isLeft = to + Math.max(needed(equity), needed(cash)) > box.right && from - box.left > box.right - to;
  const room = isLeft ? from - box.left : box.right - to;
  const side = isLeft ? -1 : 1;
  const x = isLeft ? from - 8 : to + 8;

  const labels: Label[] = [];
  /** 字を書かない所。印と、置いた字 */
  const taken: Area[] = [...shortages.map((mark) => around(mark.x, mark.y, mark.arm + 2)), ...splits.map((split) => around(split.x, split.y, DIAMOND + 1))];
  const areaOf = (text: string, at: number, y: number, anchor: Label['anchor']): Area => {
    const width = widthOf(text, fontSize);
    const left = anchor === 'end' ? at - width : at;
    return { left, right: left + width, top: y - fontSize * 0.85, bottom: y + fontSize * 0.25 };
  };
  const bounds = { top: box.top + fontSize * 0.6, bottom: box.bottom - 3 };
  /** 字を 1 つ置く。`y` は初めに試す高さ、`first` は先にずらす向き。`limits` の中に空いた所が無ければ、置かない */
  const put = (key: Label['key'], text: string, y: number, first: 1 | -1, { at: wanted = x, limits = bounds } = {}): boolean => {
    const anchor = isLeft ? 'end' : 'start';
    const at = isLeft ? Math.max(wanted, box.left + widthOf(text, fontSize)) : Math.min(wanted, box.right - widthOf(text, fontSize)); // 入らなければ、図の中へ寄せる
    const isFree = (each: number): boolean => each >= limits.top && each <= limits.bottom && labels.every((other) => other.key === 'stopped' || Math.abs(other.y - each) >= fontSize * 1.35) && !taken.some((area) => isHit(area, areaOf(text, at, each, anchor)));
    const start = Math.max(limits.top, Math.min(limits.bottom, y));
    for (let shift = 0; shift <= box.bottom - box.top; shift += fontSize / 4)
      for (const each of [start + first * shift, start - first * shift])
        if (isFree(each)) {
          labels.push({ key, x: at, y: each, anchor, text });
          return true;
        }
    return false;
  };

  const [equityY, cashY] = [yOf(gap.capitalAndProfit), yOf(gap.cash)];
  const distance = Math.abs(equityY - cashY);
  const up = gap.capitalAndProfit >= gap.cash ? -1 : 1; // 「元手＋利益」を、現金の上に書くか、下に書くか
  const push = Math.max(0, (fontSize * 1.5 - distance) / 2);
  if (!isSmall) {
    put('cash', cash, cashY - up * push + fontSize * 0.35, up === 1 ? -1 : 1);
    if (short !== null) {
      const said = `✕ ${words.short(man(short))}`;
      put('short', needed(said) > room ? `✕ ${man(short)}` : said, Math.max(yOf(-short) + fontSize * 1.1, cashY + fontSize * 1.8), 1);
    }
    put('equity', needed(equity) > room ? man(gap.capitalAndProfit) : equity, equityY + up * push + fontSize * 0.35, up);
  }

  // 「前」の不足。元の高さ、上の端、下の端の順に試す。どこも空いていなければ、上から順に探す
  let ring: Ring | null = null;
  if (target !== null) {
    const isNoted = !isSmall && height > 170 && whole > fontSize * 24;
    const [top, bottom] = [box.top + (isNoted ? fontSize * 1.2 : 0) + RING + 1, box.bottom - RING - 1];
    const blocks = [...taken, ...labels.map(({ text, x: at, y, anchor }) => areaOf(text, at, y, anchor)), ...shortages.map(({ x: at, bar }) => ({ left: at - 2.5, right: at + 2.5, top: Math.min(bar.from, bar.to), bottom: Math.max(bar.from, bar.to) }))];
    const isFree = (y: number): boolean => y >= RING + 1 && y <= height - RING - 1 && !blocks.some((area) => isHit(area, around(target.x, y, RING + 0.5)));
    const others = Array.from({ length: Math.max(0, Math.floor((bottom - top) / 4)) }, (_, index) => top + index * 4);
    const y = [target.from, top, bottom, ...others].find(isFree) ?? Math.max(RING + 1, Math.min(height - RING - 1, target.from));
    const area = around(target.x, y, RING + 1);
    // 「前: ここで不足」は、上の端の、右か左の空いているほうに書く。いまの所の縦の線にも掛けない
    const here: Area = { left: from - 2, right: from + 2, top: box.top, bottom: box.bottom };
    const notes = (target.x < whole * 0.7 ? [1, -1] : [-1, 1]).map((toward): Label => ({ key: 'stopped', x: target.x + toward * 4, y: box.top + fontSize * 0.9, anchor: toward === 1 ? 'start' : 'end', text: words.stopped }));
    const areaOfNote = (each: Label): Area => areaOf(each.text, each.x, each.y, each.anchor);
    const note = notes.find((each) => {
      const own = areaOfNote(each);
      return isNoted && own.left >= box.left && own.right <= box.right && ![...blocks, area, here].some((other) => isHit(other, own));
    });
    if (note !== undefined) labels.push(note);
    taken.push(area, ...(note === undefined ? [] : [areaOfNote(note)]));
    ring = { ...target, y, top: note === undefined ? null : box.top + fontSize * 1.2 };
  }

  // すき間は、2 本の線が離れていて、間に場所があるときだけ書く。書かなくても、図の下で読める
  const written = `${words.gap} ${man(gap.gap)}`;
  if (isSmall || distance <= fontSize * 4.6 || needed(written) + 12 > room) return { labels, arrow: null, ring };
  const between = { top: Math.min(equityY, cashY) + fontSize, bottom: Math.max(equityY, cashY) - fontSize };
  const isWritten = put('gap', written, (between.top + between.bottom) / 2 + fontSize * 0.35, 1, { at: x + side * 12, limits: between });
  return { labels, arrow: isWritten ? { x: x + side * 5, from: between.top, to: between.bottom } : null, ring };
}
