// 共有 URL の `#` の後ろ（SHR-01〜05、設計書 5.12・6.10・8.10）。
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

/** 版 2 は、条件に開発の月数を足したもの（SHR-04）。版 3 は、さらに、遅れる代金と遅れの月数を足したもの（SHR-05）。足したものを使わない会社は、前の版で書く */
type Version = '1' | '2' | '3';
/** いまの会社と「前」の、どちらかに遅れる代金があるか */
const isLate = (...companies: readonly (Conditions | null | undefined)[]): boolean => companies.some((each) => each != null && each.delay !== null);
/** いまの会社と「前」の、どちらかの開発が 2 か月以上か */
const isLong = (...companies: readonly (Conditions | null | undefined)[]): boolean => companies.some((each) => each != null && each.developmentMonths !== 1);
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
/** 条件の数を、`.` でつなぐ。版 2 からは開発の月数を、遅れる代金があれば、その後に、何か月目の代金かと、遅れの月数を、借入があれば、その後に、額と 2 つの月を続ける */
const writeConditions = ({ capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, developmentMonths, delay, loan }: Conditions, version: Version): string =>
  [capital / MAN, firstSales / MAN, growth / MAN, costRate, receiptLag, paymentLag, advanceRate, ...(version === '1' ? [] : [developmentMonths]), ...(delay === null ? [] : [delay.deal, delay.months]), ...(loan === null ? [] : [loan.amount / MAN, loan.borrowMonth, loan.repayMonth])].join('.');

/** `#` の後ろに書く文字を作る */
export function encodeShare({ session: { run, before, position, reached }, isComparing, view: { figure, tab, span, isAhead }, unit }: Shared): string {
  const companies = [run.conditions, before?.conditions];
  const version: Version = isLate(...companies) ? '3' : isLong(...companies) ? '2' : '1';
  /** 省くものは `null` */
  const values: Readonly<Record<Key, string | number | null>> = {
    v: version,
    now: writeConditions(run.conditions, version),
    was: before && writeConditions(before.conditions, version),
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
/** 条件の数の並び。数の書き方か、個数が違えば `null`。範囲は、まだ調べない。版 1 の URL には開発の月数が無いので、1 か月とみなす（SHR-04）。版 1 と 2 には遅れが無い（SHR-05） */
function readConditions(written: string, version: Version): Conditions | null {
  const numbers = written.split('.').map(readNumber);
  if (version === '1') numbers.splice(7, 0, 1);
  if (numbers.includes(null)) return null;
  const [capital, firstSales, growth, costRate, receiptLag, paymentLag, advanceRate, developmentMonths, ...rest] = numbers as readonly number[] as readonly [number, number, number, number, number, number, number, number, ...number[]];
  // 残りの個数で、何が書いてあるかが決まる。遅れは 2 つ、借入は 3 つ
  const late = version === '3' && (rest.length === 2 || rest.length === 5) ? rest.splice(0, 2) : [];
  if (numbers.length < 8 || (rest.length !== 0 && rest.length !== 3)) return null;
  const delay = late.length === 0 ? null : { deal: late[0]!, months: late[1]! };
  const loan = rest.length === 0 ? null : { amount: rest[0]! * MAN, borrowMonth: rest[1]!, repayMonth: rest[2]! };
  return { capital: capital * MAN, firstSales: firstSales * MAN, growth: growth * MAN, costRate, receiptLag, paymentLag, advanceRate, developmentMonths, delay, loan };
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
  if (version !== '1' && version !== '2' && version !== '3') return no(/^[1-9]\d*$/.test(version) ? 'newer' : 'unreadable');

  const read = (key: Key): string | undefined => values.get(key);
  if (items.some(([key]) => !(KEYS as readonly string[]).includes(key)) || NEEDED.some((key) => !values.has(key)) || (values.has('cmp') && !values.has('was'))) return no('unreadable');

  const [now, was, position, to] = [readConditions(read('now')!, version), values.has('was') ? readConditions(read('was')!, version) : undefined, readNumber(read('at')!), values.has('to') ? readNumber(read('to')!) : undefined];
  const figure = readChoice(read('fig'), FIGURES, FIRST_VIEW.figure);
  const tab = readChoice(read('tab'), TABS, FIRST_VIEW.tab);
  const span = readChoice(read('span'), SPANS, FIRST_VIEW.span);
  const ahead = readChoice(read('ahead'), [0, 1], 1);
  const unit = readChoice<StepUnit>(read('unit'), ['month'], FIRST_UNIT);
  const isComparing = values.has('cmp');
  // 版 2 なのに、どちらの開発も 1 か月か、版 3 なのに、どちらにも遅れが無ければ、同じ会社の書き方が 2 通りになるので、読まない
  if (now === null || was === null || (version === '2' && !isLong(now, was)) || (version === '3' && !isLate(now, was)) || position === null || to === null || to === position || (isComparing && read('cmp') !== '1') || figure === null || tab === null || span === null || ahead === null || unit === null) return no('unreadable');

  const [after, before] = [parseConditions(now), was === undefined ? null : parseConditions(was)];
  const kinds = [after, before].flatMap((result) => (result === null || result.ok ? [] : result.diagnostics.map(({ kind }) => kind)));
  if (!after.ok || before?.ok === false) return no(kinds.every((kind) => kind === 'order') ? 'conflict' : 'out-of-range');

  const reached = to ?? position;
  if (reached < position || reached >= createRun(after.conditions).records.length) return no('out-of-range');
  return { ok: true, shared: { session: openSession(after.conditions, before && before.conditions, { position, reached }), isComparing, view: { figure, tab, span, isAhead: ahead === 1 }, unit } };
}
