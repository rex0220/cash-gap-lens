// 記録の列の上での、位置の移動（設計書 3.6）。計算はしない。操作のたびに新しい値を返す（AD-07）。
import { divergenceOf, type Measure } from './compare';
import type { Conditions } from './conditions';
import { frozen } from './frozen';
import { createRun, type Run } from './run';

export interface Session {
  readonly run: Run;
  /** 条件を変える前の結果（STP-05）。まだ変えていなければ `null` */
  readonly before: Run | null;
  /** いまの記録の番号 */
  readonly position: number;
  /** 着いたことのある、いちばん先の番号。ここまでは、選び直さずに行き来できる（STP-06） */
  readonly reached: number;
}

/** `Step` の単位（STP-01） */
export type StepUnit = 'transaction' | 'month';

/** 動けなければ、理由を返す。元の `Session` は、そのまま使える */
export type Move<Reason extends string> = { readonly ok: true; readonly session: Session } | { readonly ok: false; readonly reason: Reason };

const opened = (run: Run, before: Run | null): Session => frozen({ run, before, position: 0, reached: 0 });
const refused = <Reason extends string>(reason: Reason): Move<Reason> => frozen({ ok: false, reason });
const movedTo = (session: Session, position: number): { readonly ok: true; readonly session: Session } =>
  frozen({ ok: true, session: { ...session, position, reached: Math.max(session.reached, position) } });

/** 位置として使える番号か。`end` は、使える番号の次 */
const isPosition = (value: number, end: number): boolean => Number.isInteger(value) && value >= 0 && value < end;

const isShortage = ({ records }: Run, position: number): boolean => records[position]?.kind === 'shortage';
/** 「1 か月」の `Step` が止まる所: 始まり、毎月の最後の記録、不足（AD-06） */
const isStop = (run: Run, position: number): boolean => isShortage(run, position) || run.records[position]?.month !== run.records[position + 1]?.month;

/** 開く。`before` は「前」に入れる条件（EXP-02）。`at` は、共有 URL の位置（SHR-01）で、省くと始まり。無い位置は、呼ぶ側の誤りなので例外 */
export function openSession(conditions: Conditions, before: Conditions | null = null, at: Pick<Session, 'position' | 'reached'> = { position: 0, reached: 0 }): Session {
  const run = createRun(conditions);
  const { position, reached } = at;
  if (!isPosition(reached, run.records.length) || !isPosition(position, reached + 1)) throw new RangeError(`開けない位置です: ${position}、${reached}`);
  return frozen({ run, before: before && createRun(before), position: position + 0, reached: reached + 0 }); // -0 を 0 にそろえる
}

/** 進む（STP-01）。初めて着いた不足からは、足すことを選ぶまで進めない（BIZ-06） */
export function step(session: Session, unit: StepUnit): Move<'at-end' | 'needs-top-up'> {
  const { run, position, reached } = session;
  if (position === run.records.length - 1) return refused('at-end');
  if (position === reached && isShortage(run, position)) return refused('needs-top-up');
  let next = position + 1;
  if (unit === 'month') while (!isStop(run, next)) next += 1; // 最後の記録は、必ず止まる所
  return movedTo(session, next);
}

/** 不足の所で、足りない分を元手として足す（BIZ-06）。支払いは、その次の `step` でする */
export function topUp(session: Session): Move<'not-short'> {
  return isShortage(session.run, session.position) ? movedTo(session, session.position + 1) : refused('not-short');
}

/** 同じ単位で、1 つ前の止まる所へ戻る（STP-02）。来た道は覚えないので、月の途中から「1 か月」進んで戻っても、元の所には着かない（AD-06） */
export function stepBack(session: Session, unit: StepUnit): Move<'at-start'> {
  const { run, position } = session;
  if (position === 0) return refused('at-start');
  let previous = position - 1;
  if (unit === 'month') while (!isStop(run, previous)) previous -= 1; // 始まりは、必ず止まる所
  return movedTo(session, previous);
}

/** 初めの不足の直前へ移る。過ぎていれば戻り、まだなら進む（STP-03） */
export function toFirstShortage(session: Session): Move<'no-shortage'> {
  const { firstShortage } = session.run;
  return firstShortage === null ? refused('no-shortage') : movedTo(session, firstShortage - 1);
}

/** 着いたことのある記録へ移る（STP-04・STP-06） */
export function seek(session: Session, position: number): Session {
  if (!isPosition(position, session.reached + 1)) throw new RangeError(`まだ着いていないか、無い記録です: ${position}`);
  return movedTo(session, position + 0).session; // -0 を 0 にそろえる
}

/** いまの条件の初めに戻す（STP-07）。「前」は残す */
export const reset = ({ run, before }: Session): Session => opened(run, before);

/** 数か、「無し」か、数の組（遅れる代金、借入）。組は、中の数で比べる */
const isSameValue = (a: Conditions[keyof Conditions], b: Conditions[keyof Conditions]): boolean =>
  typeof a === 'object' && a !== null && typeof b === 'object' && b !== null ? (Object.keys(a) as (keyof typeof a)[]).every((key) => a[key] === b[key]) : a === b;
const isSame = (a: Conditions, b: Conditions): boolean => (Object.keys(a) as (keyof Conditions)[]).every((key) => isSameValue(a[key], b[key]));

/**
 * 条件を変え、初めの月からやり直す。変える前の結果は「前」として残す（STP-05）。`keepBefore` なら、「前」を留める（CMP-02）。
 * 同じ条件なら、何も変えない
 */
export const changeConditions = (session: Session, conditions: Conditions, keepBefore = false): Session =>
  isSame(session.run.conditions, conditions) ? session : opened(createRun(conditions), keepBefore ? session.before : session.run);

/** いまの条件を「前」にする（CMP-02）。位置は変えない。もう同じ条件が「前」にあれば、何も変えない */
export const keepAsBefore = (session: Session): Session =>
  session.before !== null && isSame(session.before.conditions, session.run.conditions) ? session : frozen({ ...session, before: session.run });

/** 分かれ目へ移る（CMP-04）。まだ着いていなければ進む。初めの不足より手前にあるので、足すことを選ばずに移れる */
export function toDivergence(session: Session, what: Measure): Move<'no-before' | 'no-divergence'> {
  const { run, before } = session;
  if (before === null) return refused('no-before');
  const divergence = divergenceOf(run, before, what);
  return divergence === null ? refused('no-divergence') : movedTo(session, divergence.position);
}
