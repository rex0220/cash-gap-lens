// 「眺める」の動き（UI-11、設計書 5.11）。始めてからの回数だけで決まり、利用者の状態には触らない。
import { type Session, step } from '../../engine';
import { type ExperimentId, EXPERIMENTS } from '../../samples';
import type { View } from '../../share/view';
import { spanFor } from './gap';
import { isAtShortage, recordOf, sessionOf } from './player';

/** 見せる月の数 */
const MONTHS = 12;
/** 止まって見せる回数。着いた回を 1 回目と数える */
const STAY = { shortage: 4, end: 3 } as const;

export interface GazeScene {
  readonly id: ExperimentId;
  readonly session: Session;
  /** 図の見え方。範囲は、最後に見せる月が入るもので、途中で変えない。先は見せず、進むのに合わせて描く */
  readonly view: Pick<View, 'span' | 'isAhead'>;
}

/** 実験 1 つ分。始まりから 1 か月ずつ、12 か月目か、初めの不足まで */
function scenesOf(id: ExperimentId): readonly GazeScene[] {
  const sessions = [sessionOf(id)];
  for (let last = sessions[0]!; recordOf(last).month < MONTHS; last = sessions.at(-1)!) {
    const next = step(last, 'month');
    if (!next.ok) break; // 不足で止まった
    sessions.push(next.session);
  }
  const last = sessions.at(-1)!;
  const stay = Array.from({ length: STAY[isAtShortage(last) ? 'shortage' : 'end'] - 1 }, () => last);
  const view = { span: spanFor(6, recordOf(last).month), isAhead: false } as const;
  return [...sessions, ...stay].map((session) => ({ id, session, view }));
}

/** 7 つの実験を続けたもの。初めて使うときに作る */
let known: readonly GazeScene[] | null = null;
/** 始めてから `count` 回進んだときの場面。7 つめの後は、初めに戻る */
export function gazeAt(count: number): GazeScene {
  known ??= EXPERIMENTS.flatMap(({ id }) => scenesOf(id));
  return known[count % known.length]!;
}
