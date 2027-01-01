// 実験の見どころ（UI-18）を出すか。いまの状態だけで決める（AD-29）。文は持たない。
import { type GuideFacts, guideFactsOf } from '../../explain';
import { type ExperimentId, EXPERIMENTS } from '../../samples';
import { experimentOf, type Player } from './player';

export interface Guide {
  readonly id: ExperimentId;
  readonly facts: GuideFacts;
}

/** 始まりにいて、条件・「前」・「比べる」の入り切りが、実験を選んだ直後と同じ間だけ */
export function guideOf({ session: { run, before, position }, isComparing }: Player): Guide | null {
  const id = experimentOf(run.conditions);
  if (id === null || position !== 0) return null;
  const { before: first } = EXPERIMENTS.find((each) => each.id === id)!;
  if (isComparing !== (first !== null) || (first === null ? before !== null : before === null || experimentOf(before.conditions) !== first)) return null;
  return { id, facts: guideFactsOf(run, before) };
}
