// 共有 URL の `#` の後ろ（SHR-01〜03、設計書 5.12）。
//
// 同じ状態と見え方からは、いつも同じ文字ができる。読むときは、他人が作ったものとして検査し、例外は出さない。
import { type Conditions, createRun, openSession, parseConditions, type Session, type StepUnit } from '../engine';
import { FIGURES, FIRST_VIEW, SPANS, TABS, type View } from './view';

/** URL で開くもの */
export interface Shared {
  readonly session: Session;
  /** 「比べる」を入れているか。「前」が無ければ、いつも切れている */
  readonly isComparing: boolean;
  readonly view: View;
  readonly unit: StepUnit;
}

/** 開けないわけ。書き方が違う、知らない版、値が範囲の外、値の組み合わせが正しくない */
export type ShareProblem = 'unreadable' | 'newer' | 'out-of-range' | 'conflict';
export type ShareResult = { readonly ok: true; readonly shared: Shared } | { readonly ok: false; readonly problem: ShareProblem };

const VERSION = '1';
/** これより長い文字は読まない */
const MAX_LENGTH = 2000;
/** 書く順 */
const KEYS = ['v', 'now', 'was', 'cmp', 'at', 'to', 'fig', 'tab', 'span', 'ahead', 'unit'] as const;
type Key = (typeof KEYS)[number];
/** いつも書く鍵 */
const NEEDED: readonly Key[] = ['v', 'now', 'at'];
/** 書いてないときの単位 */
const FIRST_UNIT: StepUnit = 'transaction';

/** 金額は、万円で書く（1 万円の円の数） */
const MAN = 10_000;
/** 条件の数を、`.` でつなぐ。借入があれば、額と 2 つの月を続ける */
const writeConditions = ({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, loan }: Conditions): string =>
  [capital / MAN, firstSales / MAN, growth / MAN, costRate, receiptLag, paymentLag, advanceRate, ...(loan === null ? [] : [loan.amount / MAN, loan.borrowMonth, loan.repayMonth])].join('.');

/** `#` の後ろに書く文字を作る */
export function encodeShare({ session: { run, before, position, reached }, isComparing, view: { figure, tab, span, isAhead }, unit }: Shared): string {
  /** 省くものは `null` */
  const values: Readonly<Record<Key, string | number | null>> = {
    v: VERSION,
    now: writeConditions(run.conditions),
    was: before && writeConditions(before.conditions),
    cmp: isComparing ? 1 : null,
    at: position,
    to: reached === position ? null : reached,
    fig: figure === FIRST_VIEW.figure ? null : figure,
    tab: tab === FIRST_VIEW.tab ? null : tab,
    span: span === FIRST_VIEW.span ? null : span,
    ahead: isAhead === FIRST_VIEW.isAhead ? null : 0,
    unit: unit === FIRST_UNIT ? null : unit,
  };
  return KEYS.filter((key) => values[key] !== null).map((key) => `${key}=${values[key]}`).join('&');
}

/** 使ってよい文字だけの、`鍵=値` の並び */
const SHAPE = /^[a-z]+=[a-z\d.]+(?:&[a-z]+=[a-z\d.]+)*$/;
/** 0 以上の整数。書き方は 1 通りで、`String()` で書いたものと同じ文字だけを読む。だめなら `null` */
function readNumber(written: string): number | null {
  const value = Number(written);
  return /^\d+$/.test(written) && String(value) === written ? value : null;
}
/** 条件の数の並び。数の書き方か、個数が違えば `null`。範囲は、まだ調べない。版 1 の URL には開発の月数が無いので、1 か月とみなす（SHR-04） */
function readConditions(written: string): Conditions | null {
  const numbers = written.split('.').map(readNumber);
  if (numbers.includes(null) || (numbers.length !== 7 && numbers.length !== 10)) return null;
  const [capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, amount, borrowMonth, repayMonth] = numbers as readonly number[] as readonly [number, number, number, number, number, number, number, number?, number?, number?];
  const loan = amount === undefined ? null : { amount: amount * MAN, borrowMonth: borrowMonth!, repayMonth: repayMonth! };
  return { capital: capital * MAN, firstSales: firstSales * MAN, growth: growth * MAN, costRate, receiptLag, paymentLag, advanceRate, developmentMonths: 1, loan };
}
/** 選ぶもの。書いてなければ usual。省くはずの usual と、知らないものは `null` */
const readChoice = <T extends string | number>(written: string | undefined, choices: readonly T[], usual: T): T | null => (written === undefined ? usual : (choices.find((each) => each !== usual && String(each) === written) ?? null));

/** `#` の後ろを読む（SHR-02）。調べる順は、設計書 5.12 の表のとおり */
export function decodeShare(text: string): ShareResult {
  const no = (problem: ShareProblem): ShareResult => ({ ok: false, problem });

  if (text.length > MAX_LENGTH || !SHAPE.test(text)) return no('unreadable');
  const items = text.split('&').map((item) => item.split('=') as [key: string, written: string]);
  const values = new Map(items);
  if (values.size < items.length) return no('unreadable');
  // 版が違えば、ほかの鍵の意味も分からないので、先に見る
  const version = values.get('v') ?? '';
  if (version !== VERSION) return no(/^[1-9]\d*$/.test(version) ? 'newer' : 'unreadable');

  const read = (key: Key): string | undefined => values.get(key);
  if (items.some(([key]) => !(KEYS as readonly string[]).includes(key)) || NEEDED.some((key) => !values.has(key)) || (values.has('cmp') && !values.has('was'))) return no('unreadable');

  const [now, was, position, to] = [readConditions(read('now')!), values.has('was') ? readConditions(read('was')!) : undefined, readNumber(read('at')!), values.has('to') ? readNumber(read('to')!) : undefined];
  const figure = readChoice(read('fig'), FIGURES, FIRST_VIEW.figure);
  const tab = readChoice(read('tab'), TABS, FIRST_VIEW.tab);
  const span = readChoice(read('span'), SPANS, FIRST_VIEW.span);
  const ahead = readChoice(read('ahead'), [0, 1], 1);
  const unit = readChoice<StepUnit>(read('unit'), ['month'], FIRST_UNIT);
  const isComparing = values.has('cmp');
  if (now === null || was === null || position === null || to === null || to === position || (isComparing && read('cmp') !== '1') || figure === null || tab === null || span === null || ahead === null || unit === null) return no('unreadable');

  const [after, before] = [parseConditions(now), was === undefined ? null : parseConditions(was)];
  const kinds = [after, before].flatMap((result) => (result === null || result.ok ? [] : result.diagnostics.map(({ kind }) => kind)));
  if (!after.ok || before?.ok === false) return no(kinds.every((kind) => kind === 'order') ? 'conflict' : 'out-of-range');

  const reached = to ?? position;
  if (reached < position || reached >= createRun(after.conditions).records.length) return no('out-of-range');
  return { ok: true, shared: { session: openSession(after.conditions, before && before.conditions, { position, reached }), isComparing, view: { figure, tab, span, isAhead: ahead === 1 }, unit } };
}
