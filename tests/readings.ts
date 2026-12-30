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
