import { type Balances, type Conditions, type Kind, matchAt, type Run, type StepUnit } from '../src/engine';
import type { Shared } from '../src/share/url';
import type { View } from '../src/share/view';

/** 1 つの記録の所。番号が変わっても同じ所だと分かるように、月、取引、どの支払いかも書く（AD-22） */
interface Place {
  readonly position: number;
  readonly month: number;
  readonly kind: Kind;
  /** できなかった支払い。足した元手では、直前の不足のもの。ほかの取引では `null` */
  readonly payment: 'pay-cost' | 'repay' | null;
  readonly short: number | null;
  readonly topUps: number;
  readonly balances: Balances;
}

/** 共有 URL を開いたときの読み出し（TST-05、設計書 5.15 の「共有 URL の一覧」）。金額は円の整数 */
export interface Readings {
  readonly now: Conditions;
  readonly was: Conditions | null;
  readonly isComparing: boolean;
  readonly at: Place;
  readonly to: Place;
  /** 「前」の、いま示す所。「前」が無ければ `null` */
  readonly before: (Place & { readonly stopped: boolean }) | null;
  readonly view: View;
  readonly unit: StepUnit;
}

function placeAt({ records }: Run, position: number): Place {
  const { month, kind, shortage, state } = records[position]!;
  const cause = kind === 'top-up' ? records[position - 1]!.shortage : shortage;
  return { position, month, kind, payment: cause?.payment ?? null, short: cause?.short ?? null, topUps: state.topUps, balances: state.balances };
}

export function readingsOf({ session: { run, before, position, reached }, isComparing, view, unit }: Shared): Readings {
  const match = before && matchAt(run, position, before);
  return {
    now: run.conditions,
    was: before && before.conditions,
    isComparing,
    at: placeAt(run, position),
    to: placeAt(run, reached),
    before: before && match && { ...placeAt(before, match.position), stopped: match.stopped },
    view,
    unit,
  };
}

// v1.0.0 の一覧（tests/urls/v1.0.0.txt）は、開発の月数も仕掛品も無かったころの形で書いてある。書き直さずに、いまの読み出しを、その形にそろえて比べる（設計書 6.12）
type FirstConditions = Omit<Conditions, 'developmentMonths'>;
type FirstPlace = Omit<Place, 'balances'> & { readonly balances: Omit<Balances, 'workInProgress'> };
export type FirstReadings = Omit<Readings, 'now' | 'was' | 'at' | 'to' | 'before'> & {
  readonly now: FirstConditions;
  readonly was: FirstConditions | null;
  readonly at: FirstPlace;
  readonly to: FirstPlace;
  readonly before: (FirstPlace & { readonly stopped: boolean }) | null;
};

/** 後から足した項目を、開発 1 か月・仕掛品 0 だと確かめてから外す */
export function asFirst({ now, was, isComparing, at, to, before, view, unit }: Readings): FirstReadings {
  const conditionsOf = ({ developmentMonths, ...conditions }: Conditions): FirstConditions => {
    if (developmentMonths !== 1) throw new Error(`開発が 1 か月でない: ${developmentMonths}`);
    return conditions;
  };
  const placeOf = <T extends Place>(place: T) => {
    const { workInProgress, ...balances } = place.balances;
    if (workInProgress !== 0) throw new Error(`仕掛品が 0 でない: ${workInProgress}`);
    return { ...place, balances };
  };
  // 項目の並ぶ順も、一覧と同じにする。道具で作り直したものを、文字のまま比べられる
  return { now: conditionsOf(now), was: was && conditionsOf(was), isComparing, at: placeOf(at), to: placeOf(to), before: before && placeOf(before), view, unit };
}
