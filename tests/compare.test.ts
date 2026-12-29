import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type Divergence, divergenceOf, matchAt, type Measure, placesOf, type Run, type State, type TransactionRecord } from '../src/engine';
import { EXPERIMENTS, type ExperimentId } from '../src/samples';
import { company, ENDS, MAN, profitOf } from './helpers';

// 「比べる」の計算（設計書 5.3、CMP-03〜05、TST-04）。製品の「場所」を使わずに、月と取引の順だけで求めたものと比べる

const VALUES: Readonly<Record<Measure, (state: State) => number>> = { cash: ({ balances }) => balances.cash, profit: ({ balances }) => profitOf(balances) };
const MEASURES = ['cash', 'profit'] as const;
const runOf = (id: ExperimentId): Run => createRun(EXPERIMENTS.find((each) => each.id === id)!.conditions);

/** 1 か月の取引の順。要件の BIZ-01 から、直に書く */
const ORDER = ['order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay'];
/** 記録の順の鍵: 月、取引の順、その中の順（不足、足した元手、支払い） */
const keyOf = ({ records }: Run, position: number): readonly [number, number, number] => {
  const { month, kind, shortage } = records[position]!;
  if (kind === 'start') return [0, 0, 0];
  if (shortage) return [month, ORDER.indexOf(shortage.payment), -2];
  if (kind === 'top-up') return [month, ORDER.indexOf(records[position - 1]!.shortage!.payment), -1];
  return [month, ORDER.indexOf(kind), 0];
};
const keysOf = (run: Run) => run.records.map((_, position) => keyOf(run, position));
type Key = ReturnType<typeof keyOf>;
const compareKeys = (a: Key, b: Key): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** `matchAt` の別の書き方。「前」の記録を、先頭から 1 件ずつ調べる */
function slowMatch(run: Run, position: number, before: Run): { position: number; stopped: boolean } {
  const next = position + 1 < run.records.length ? keyOf(run, position + 1) : null;
  let found = 0;
  for (let each = 0; each < before.records.length; each += 1) {
    if (next !== null && compareKeys(keyOf(before, each), next) >= 0) break;
    if (before.records[each]!.kind === 'shortage') return { position: found, stopped: true };
    found = each;
  }
  return { position: found, stopped: false };
}
/** その順の所までの、いちばん先の記録 */
const until = (run: Run, keys: readonly Key[], key: Key): TransactionRecord => run.records[keys.filter((each) => compareKeys(each, key) <= 0).length - 1]!;
/** `divergenceOf` の別の書き方。2 つの記録の順をすべて並べ、1 つずつ値を比べる */
function slowDivergence(run: Run, before: Run, what: Measure): Omit<Divergence, 'place'> | null {
  const [mine, theirs] = [keysOf(run), keysOf(before)];
  for (const key of [...mine, ...theirs].sort(compareKeys)) {
    const [a, b] = [until(run, mine, key), until(before, theirs, key)];
    if (a.kind === 'shortage' || b.kind === 'shortage') return null;
    const [after, old] = [VALUES[what](a.state), VALUES[what](b.state)];
    if (after === old) continue;
    const [isMine, isTheirs] = [mine, theirs].map((keys) => keys.some((each) => compareKeys(each, key) === 0));
    return { month: key[0], kind: (isMine ? a : b).kind, who: isMine && isTheirs ? 'both' : isMine ? 'after' : 'before', before: old, after, position: a.position };
  }
  return null;
}

/** いつも同じ並びで、条件の組を選ぶ（乱数は使わない）。半分は、1 つの条件だけが違う組にする */
const FIELDS = ['capital', 'growth', 'costRate', 'receiptLag', 'paymentLag', 'advanceRate', 'loan'] as const;
const POOL: readonly Conditions[] = [...ENDS, ...EXPERIMENTS.map(({ conditions }) => conditions), ...[0, 7, 30].flatMap((growth) => [70, 200, 640].map((capital) => company({ growth: growth * MAN, capital: capital * MAN, loan: { amount: 80 * MAN, borrowMonth: 1, repayMonth: 2 } })))];
const PAIRS: readonly (readonly [Run, Run])[] = Array.from({ length: 240 }, (_, index) => {
  const a = POOL[(index * 89) % POOL.length]!;
  const field = FIELDS[index % FIELDS.length]!;
  const others = [...POOL.slice((index * 151 + 37) % POOL.length), ...POOL].filter((each) => JSON.stringify(each[field]) !== JSON.stringify(a[field]));
  return [createRun(a), createRun(index % 2 === 0 ? others[0]! : { ...a, [field]: others[0]![field] })];
});

describe('取引の場所（AD-15、CMP-03）', () => {
  it('範囲の端の組と 7 つの実験で、場所は 0 から必ず増え、月と取引の順と同じ並びになる', () => {
    for (const conditions of POOL) {
      const run = createRun(conditions);
      const places = placesOf(run);
      expect([places.length, places[0]]).toEqual([run.records.length, 0]);
      expect(places.every((place, position) => Number.isInteger(place) && (position === 0 || place > places[position - 1]!))).toBe(true);
      expect(run.records.every(({ month }, position) => position === 0 || (places[position]! > (month - 1) * 24 && places[position]! < month * 24))).toBe(true);
    }
  });

  it('同じ月の同じ取引は、どの会社でも同じ場所。不足は支払いの 2 つ前、足した元手は 1 つ前', () => {
    const at = (run: Run, month: number, kind: string): number | undefined => placesOf(run)[run.records.findIndex((record) => record.month === month && record.kind === kind)];
    const [growing, flat] = [runOf('growing-1'), runOf('flat-1')];
    expect([at(growing, 3, 'pay-cost'), at(flat, 3, 'pay-cost'), at(growing, 3, 'shortage'), at(growing, 3, 'top-up')]).toEqual([66, 66, 64, 65]);
    expect([at(growing, 1, 'order'), at(growing, 1, 'deliver'), at(runOf('loan-1'), 12, 'repay')]).toEqual([3, 9, 285]);
  });
});

describe('「前」のそろえ方（CMP-03・05）', () => {
  it('すべての記録で、別の書き方と同じ。「前」の示す記録は、いつも「後」の次の記録より手前', () => {
    let stops = 0;
    for (const [run, before] of PAIRS) {
      const [places, others] = [placesOf(run), placesOf(before)];
      for (let position = 0; position < run.records.length; position += 1) {
        const match = matchAt(run, position, before);
        expect(match).toEqual(slowMatch(run, position, before));
        expect(others[match.position]!).toBeLessThan(places[position + 1] ?? Infinity);
        stops += Number(match.stopped);
      }
    }
    expect(stops).toBeGreaterThan(1000);
  });

  it('不足で止まったときは、支払いの直前どうしを比べる。「前」は、初めの不足から先へ進まない', () => {
    const growing = runOf('growing-1');
    const short = growing.firstShortage!;
    expect([matchAt(growing, short - 1, growing), matchAt(growing, short, growing)]).toEqual([{ position: short - 1, stopped: false }, { position: short - 1, stopped: true }]);
    expect(matchAt(growing, growing.records.length - 1, growing)).toEqual({ position: short - 1, stopped: true });
    const flat = runOf('flat-1');
    expect(flat.records[matchAt(growing, short, flat).position]).toMatchObject({ month: 3, kind: 'receive' });
  });

  it('「支払いを遅らせる」の 1 か月目の納品で、現金は前 120、後 200（TST-04）', () => {
    const [run, before] = [runOf('late-payment-1'), runOf('growing-1')];
    const position = run.records.findIndex(({ month, kind }) => month === 1 && kind === 'deliver');
    const { cash } = before.records[matchAt(run, position, before).position]!.state.balances;
    expect([cash / MAN, run.records[position]!.state.balances.cash / MAN]).toEqual([120, 200]);
  });

  it.each([-1, 1.5, NaN, Infinity, 153])('無い位置（%d）は、例外にする', (position) => {
    const run = runOf('growing-1');
    expect(run.records).toHaveLength(153);
    expect(() => matchAt(run, position, run)).toThrow(RangeError);
  });

  it('-0 は 0 とみなす', () => {
    const run = runOf('growing-1');
    expect(matchAt(run, -0, run)).toEqual(matchAt(run, 0, run));
  });
});

describe('分かれ目（CMP-04、TST-04）', () => {
  // EXP-03 の表から直に書く。単位は万円
  it.each<[ExperimentId, ExperimentId, profit: unknown[] | null, cash: unknown[]]>([
    ['growing-1', 'flat-1', [2, 'deliver', 40, 46, 'both'], [2, 'pay-cost', 40, 16, 'both']],
    ['early-receipt-1', 'growing-1', null, [2, 'receive', 120, 220, 'after']],
    ['advance-1', 'growing-1', null, [1, 'advance', 200, 230, 'after']],
    ['late-payment-1', 'growing-1', null, [1, 'pay-cost', 120, 200, 'before']],
    ['loan-1', 'growing-1', null, [3, 'borrow', 116, 216, 'after']],
  ])('%s と、「前」の %s（EXP-03）', (id, old, profit, cash) => {
    const brief = (found: Divergence | null) => found && [found.month, found.kind, found.before / MAN, found.after / MAN, found.who];
    const [run, before] = [runOf(id), runOf(old)];
    expect([divergenceOf(run, before, 'profit'), divergenceOf(run, before, 'cash')].map(brief)).toEqual([profit, cash]);
    expect(EXPERIMENTS.find((each) => each.id === id)!.before).toBe(old);
  });

  it('別の書き方と同じ。前と後を入れ替えても、同じ取引で分かれ、金額と、どちらにあるかが入れ替わる', () => {
    const swapped = { both: 'both', after: 'before', before: 'after' };
    let found = 0;
    for (const [run, before] of PAIRS)
      for (const what of MEASURES) {
        const divergence = divergenceOf(run, before, what);
        const slow = slowDivergence(run, before, what);
        if (divergence === null || slow === null) {
          expect([divergence, slow, divergenceOf(before, run, what)]).toEqual([null, null, null]);
          continue;
        }
        found += 1;
        const { place, ...rest } = divergence;
        expect(rest).toEqual(slow);
        const back = divergenceOf(before, run, what)!;
        expect([back.place, back.month, back.kind, back.before, back.after, back.who]).toEqual([place, rest.month, rest.kind, rest.after, rest.before, swapped[rest.who]]);
      }
    expect(found).toBeGreaterThan(200);
  });

  it('分かれ目より手前では、どの場所でも値が同じ。差は、その取引の動きだけで説明できる。違う条件が 1 つなら、移った所で値が違う', () => {
    let [single, hidden] = [0, 0];
    for (const [run, before] of PAIRS)
      for (const what of MEASURES) {
        const divergence = divergenceOf(run, before, what);
        if (divergence === null) continue;
        const valueAt = (each: Run, place: number): number => VALUES[what](each.records[placesOf(each).filter((own) => own <= place).length - 1]!.state);
        for (const place of [...placesOf(run), ...placesOf(before)]) if (place < divergence.place) expect(valueAt(run, place)).toBe(valueAt(before, place));
        const moved = (each: Run): number => (divergence.place === 0 ? valueAt(each, 0) : valueAt(each, divergence.place) - valueAt(each, divergence.place - 1));
        expect(moved(run) - moved(before)).toBe(divergence.after - divergence.before);
        if (FIELDS.filter((field) => JSON.stringify(run.conditions[field]) !== JSON.stringify(before.conditions[field])).length > 1) continue;
        single += 1;
        const shown = VALUES[what](before.records[matchAt(run, divergence.position, before).position]!.state);
        if (shown === VALUES[what](run.records[divergence.position]!.state)) hidden += 1;
      }
    expect([single > 80, hidden]).toEqual([true, 0]);
  });

  it('同じ条件どうしでは無い', () => {
    for (const { conditions } of EXPERIMENTS) for (const what of MEASURES) expect(divergenceOf(createRun(conditions), createRun(conditions), what)).toBeNull();
  });
});

it('返す値は、中まで凍結してある。渡した記録は変わらない（ENG-03）', () => {
  const [run, before] = [runOf('growing-1'), runOf('flat-1')];
  const copy = structuredClone(before);
  const results = [placesOf(run), matchAt(run, 5, before), divergenceOf(run, before, 'cash'), divergenceOf(run, before, 'profit')];
  expect(results.every((value) => value !== null && Object.isFrozen(value))).toBe(true);
  expect(before).toEqual(copy);
});
