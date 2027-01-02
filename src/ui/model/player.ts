// 再生と操作（STP-01〜07、UI-10、設計書 5.4）。見え方は、画面の側に持つ。
// どの操作も、いまの状態を受け取り、新しい状態を返す。何も変わらなければ、渡されたものをそのまま返す。React と DOM は使わない。
import {
  changeConditions,
  CONDITION_RANGES,
  type Conditions,
  keepAsBefore,
  type Loan,
  type Measure,
  type Move,
  openSession,
  parseConditions,
  reset as resetSession,
  type Run,
  seek as seekSession,
  type Session,
  step as stepSession,
  stepBack as stepBackSession,
  type StepUnit,
  toDivergence as toDivergenceSession,
  toFirstShortage as toFirstShortageSession,
  topUp as topUpSession,
  type TransactionRecord,
} from '../../engine';
import { type ExperimentId, EXPERIMENTS } from '../../samples';
import type { Shared } from '../../share/url';
import { FIRST_VIEW } from '../../share/view';

/** 1 秒に進む回数（UI-10） */
export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];
export const UNITS = ['transaction', 'month'] as const satisfies readonly StepUnit[];

/** 遅れる代金と借入のほかの、変えられる条件 */
export type ConditionKey = Exclude<keyof Conditions, 'firstSales' | 'delay' | 'loan'>;
type LoanMonth = 'borrowMonth' | 'repayMonth';

/** 続けて変えている条件（AD-18）。遅れる代金は、月数と合わせて 1 つ。借入は、額と 2 つの月を合わせて 1 つ */
interface Editing {
  readonly key: ConditionKey | 'delay' | 'loan';
  /** 変え始める前 */
  readonly base: Session;
  /** 自分で選んだ、遅れの月数。「無し」にしてから、代金を選び直したときに、これに戻す */
  readonly months: number;
  /** 自分で選んだ借入。ずらす前の月を覚えておく。まだ「あり」にしていなければ `null` */
  readonly loan: Loan | null;
  /** 最後に動かした月。もう片方をずらす */
  readonly moved: LoanMonth;
}

export interface Player {
  readonly session: Session;
  /** 「比べる」を入れているか。「前」が無ければ、いつも切れている */
  readonly isComparing: boolean;
  readonly isRunning: boolean;
  readonly speed: Speed;
  readonly unit: StepUnit;
  readonly editing: Editing | null;
  /** 状態を丸ごと入れ替えた回数。替わったら、画面は、押さえたままかもしれないつまみを作り直す（AD-21） */
  readonly openings: number;
  /** 条件を変えたか、実験か共有 URL を開いた回数。変えて元に戻しても増える。替わったら、画面は、共有 URL の知らせを消す（5.12） */
  readonly changes: number;
  /** 結末を伏せているか（UI-19、AD-28）。共有 URL には書かない */
  readonly isVeiled: boolean;
  /** 足りる会社で、「足りなくなる直前へ」を押したか、36 か月の終わりに着いて、伏せるのをやめたところ。結末を読み上げに知らせる（7.3） */
  readonly saysEnough: boolean;
}
/** 開くもの。結末を伏せるかは、実験か共有 URL かで決まる。条件からは分からないので、開く側が渡す（7.3） */
export interface Opening extends Shared {
  readonly isVeiled: boolean;
}

export const recordOf = ({ run, position }: Session): TransactionRecord => run.records[position]!;
export const isAtShortage = (session: Session): boolean => recordOf(session).kind === 'shortage';
/** 初めて着いた不足か。元手を足すまで進めない。足した後に戻ってきた不足なら、進める */
export const isAtNewShortage = (session: Session): boolean => isAtShortage(session) && session.position === session.reached;
/** 進めないわけ。進めるなら `null` */
export function whyNotStep({ session, unit }: Player): 'at-end' | 'needs-top-up' | null {
  const move = stepSession(session, unit);
  return move.ok ? null : move.reason;
}

/** 比べている相手。「前」があっても、比べていなければ `null`（CMP-01） */
export const comparedWith = ({ session, isComparing }: Player): Run | null => (isComparing ? session.before : null);

/** 実験の始まり。「前」がある実験なら、それも入れる（EXP-02・03） */
export function sessionOf(id: ExperimentId): Session {
  const find = (each: ExperimentId): Conditions => EXPERIMENTS.find((experiment) => experiment.id === each)!.conditions;
  const { before } = EXPERIMENTS.find((experiment) => experiment.id === id)!;
  return openSession(find(id), before && find(before));
}
/** この条件の実験（AD-19）。どれとも同じでなければ `null`。項目の並びは、どの条件でも同じ */
export const experimentOf = (conditions: Conditions): ExperimentId | null => EXPERIMENTS.find((each) => JSON.stringify(each.conditions) === JSON.stringify(conditions))?.id ?? null;

const isSameSession = (a: Session, b: Session): boolean => a.run === b.run && a.before === b.before && a.position === b.position && a.reached === b.reached;

/** 結末が分かる記録の番号。初めの不足か、足りれば 36 か月の終わり（UI-19） */
export const endingAt = ({ firstShortage, records }: Run): number => firstShortage ?? records.length - 1;
/** 伏せるのをやめる。位置、動き、続けている変更は変えない */
export const reveal = (player: Player): Player => (player.isVeiled ? { ...player, isVeiled: false } : player);

/** 止めて、移る。結末が分かる所に着いたら、伏せるのをやめる。どこも変わらなければ、続けている変更を区切らない（STP-05） */
function movedTo(player: Player, session: Session): Player {
  if (isSameSession(player.session, session)) return pause(player);
  const isVeiled = player.isVeiled && session.reached < endingAt(session.run);
  return { ...player, session, isRunning: false, editing: null, isVeiled, saysEnough: player.isVeiled && !isVeiled && session.run.firstShortage === null };
}
/** 動けなければ、何も変えない */
const moved = (player: Player, move: Move<string>): Player => (move.ok ? movedTo(player, move.session) : player);

/** 何も書かれていない URL で開く実験（5.4） */
export const FIRST_EXPERIMENT: ExperimentId = 'growing-1';
/** 何も書かれていない URL で開くもの: 「伸びる会社」の始まり */
export const START: Opening = { session: sessionOf(FIRST_EXPERIMENT), isComparing: true, view: FIRST_VIEW, unit: 'transaction', isVeiled: true };
/** ページを開いたとき */
export const createPlayer = ({ session, isComparing, unit, isVeiled }: Opening = START): Player => ({ session, isComparing, isRunning: false, speed: 1, unit, editing: null, openings: 0, changes: 0, isVeiled, saysEnough: false });

export const step = (player: Player): Player => moved(player, stepSession(player.session, player.unit));
export const stepBack = (player: Player): Player => moved(player, stepBackSession(player.session, player.unit));
export const reset = (player: Player): Player => movedTo(player, resetSession(player.session));
export const topUp = (player: Player): Player => moved(player, topUpSession(player.session));
/** 足りない会社では、そこへ移る。足りる会社では、移らずに止め、足りることを知らせる（7.3） */
export function toFirstShortage(player: Player): Player {
  const next = reveal(pause(moved(player, toFirstShortageSession(player.session))));
  return player.isVeiled && player.session.run.firstShortage === null ? { ...next, saysEnough: true } : next;
}
export const toDivergence = (player: Player, what: Measure): Player => moved(player, toDivergenceSession(player.session, what));
/** 着いたことのある記録へ移る。履歴と、原因の納品へ移るときに使う */
export const seek = (player: Player, position: number): Player => movedTo(player, seekSession(player.session, position));

/** 動いている間に、1 つ進む。不足（足した後のものも）と、36 か月の終わりで止まる（UI-10） */
export function tick(player: Player): Player {
  if (!player.isRunning) return player;
  const next = step(player);
  return { ...next, isRunning: whyNotStep(next) === null && !isAtShortage(next.session) };
}
/** 押したらすぐ 1 つ進み、動き始める。進めなければ、何も変えない */
export const run = (player: Player): Player => (player.isRunning || whyNotStep(player) !== null ? player : tick({ ...player, isRunning: true }));
/** 止める。ページが隠れたときも。続けている変更は、区切らない */
export const pause = (player: Player): Player => (player.isRunning ? { ...player, isRunning: false } : player);

export const setSpeed = (player: Player, speed: Speed): Player => ({ ...player, speed });
export const setUnit = (player: Player, unit: StepUnit): Player => ({ ...player, unit });

/** 「比べる」の入り切り（CMP-01）。「後」は変えない */
export const compare = (player: Player, isComparing: boolean): Player =>
  isComparing === player.isComparing || (isComparing && player.session.before === null) ? player : { ...player, isComparing, editing: null };
/** いまの条件を「前」にして、「比べる」を入れる（CMP-02）。「前」の結末は出すので、伏せるのもやめる */
export function keepBefore(player: Player): Player {
  const session = keepAsBefore(player.session);
  return reveal(session === player.session && player.isComparing ? player : { ...player, session, isComparing: true, editing: null });
}

/** 会社を丸ごと入れ替えた後。止めて、続けている変更を区切り、つまみを作り直す */
const opened = (player: Player): Player => ({ ...player, isRunning: false, editing: null, openings: player.openings + 1, changes: player.changes + 1, saysEnough: false });
/** 実験を開き、結末を伏せる。「前」がある実験は「比べる」を入れ、無い実験は切る（EXP-02・03）。速さと単位は変えない */
export function open(player: Player, id: ExperimentId): Player {
  const session = sessionOf(id);
  return opened({ ...player, session, isComparing: session.before !== null, isVeiled: true });
}
/** アドレスに書かれたものを開く（SHR-01）。速さは変えない。見え方は、画面の側で替える */
export const openShared = (player: Player, { session, isComparing, unit, isVeiled }: Opening): Player => opened({ ...player, session, isComparing, unit, isVeiled });

/** 「眺める」に入るときと、終えるとき。止めて、押さえたままかもしれないつまみを作り直す（AD-21）。続けている変更は、区切らない */
export const refresh = (player: Player): Player => ({ ...player, isRunning: false, openings: player.openings + 1 });

/** 変え始める前の状態から、作り直す。元の値に戻れば、元の位置に戻る。伏せるのは、やめる */
function edited(player: Player, editing: Editing, conditions: Conditions): Player {
  const result = parseConditions(conditions);
  if (!result.ok) return player; // 範囲の外の値は、受け取らない
  return { ...player, session: changeConditions(editing.base, result.conditions, player.isComparing), isRunning: false, editing, changes: player.changes + 1, isVeiled: false, saysEnough: false };
}
function editingOf({ editing, session }: Player, key: Editing['key']): Editing {
  const { delay, loan } = session.run.conditions;
  return editing?.key === key ? editing : { key, base: session, months: delay?.months ?? CONDITION_RANGES.delay.months.min, loan, moved: 'borrowMonth' };
}

/** 条件を 1 つ変える。いまの値と同じなら、何もしない（止めもしない）。動かした項目だけを受け取り、いまの条件に当てはめる */
export function change(player: Player, key: ConditionKey, value: number): Player {
  const { conditions } = player.session.run;
  return conditions[key] === value ? player : edited(player, editingOf(player, key), { ...conditions, [key]: value });
}

/** 遅れる代金を選ぶ。`null` は「無し」。続けて変えている間は、月数を、消す前の値に戻す */
export function putDelay(player: Player, deal: number | null): Player {
  const { conditions } = player.session.run;
  if (deal === (conditions.delay?.deal ?? null)) return player;
  const editing = editingOf(player, 'delay');
  return edited(player, editing, { ...conditions, delay: deal === null ? null : { deal, months: editing.months } });
}
/** 遅れの月数を変える。遅れる代金が「無し」なら、何もしない */
export function changeDelay(player: Player, months: number): Player {
  const { conditions } = player.session.run;
  if (conditions.delay === null || conditions.delay.months === months) return player;
  return edited(player, { ...editingOf(player, 'delay'), months }, { ...conditions, delay: { ...conditions.delay, months } });
}

/** 返す月が、必ず後になるように、動かしたほうに合わせて、もう片方をずらす（DEF-01） */
function fit(loan: Loan, moved: LoanMonth): Loan {
  if (loan.repayMonth > loan.borrowMonth) return loan;
  return moved === 'repayMonth' ? { ...loan, borrowMonth: loan.repayMonth - 1 } : { ...loan, repayMonth: loan.borrowMonth + 1 };
}
const FIRST_LOAN: Loan = { amount: 1_000_000, borrowMonth: 3, repayMonth: 12 };

/** 借入の「無し／あり」。続けて変えている間は、消す前の値に戻す */
export function putLoan(player: Player, hasLoan: boolean): Player {
  const { conditions } = player.session.run;
  if (hasLoan === (conditions.loan !== null)) return player;
  const editing = editingOf(player, 'loan');
  const loan = editing.loan ?? FIRST_LOAN;
  return edited(player, { ...editing, loan }, { ...conditions, loan: hasLoan ? fit(loan, editing.moved) : null });
}
/** 借入の額か月を変える。自分で選んだ月を覚え、ずらした月は、ずらさなくてよくなったら元に戻す */
export function changeLoan(player: Player, key: keyof Loan, value: number): Player {
  const { conditions } = player.session.run;
  if (conditions.loan === null || conditions.loan[key] === value) return player;
  const editing = editingOf(player, 'loan');
  const loan = { ...(editing.loan ?? conditions.loan), [key]: value };
  const moved = key === 'amount' ? editing.moved : key;
  return edited(player, { ...editing, loan, moved }, { ...conditions, loan: fit(loan, moved) });
}
