import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type Crossing, crossingOf, type Divergence, divergenceOf, matchAt, type Measure, placeOf, placesOf, type Run, type State, type TransactionRecord } from '../src/engine';
import { EXPERIMENTS, type ExperimentId } from '../src/samples';
import { company, ENDS, endsWith, MAN, profitOf } from './helpers';

// 「比べる」の計算（設計書 5.3、CMP-03〜05、TST-04）。製品の「場所」を使わずに、月と取引の順だけで求めたものと比べる

const VALUES: Readonly<Record<Measure, (state: State) => number>> = { cash: ({ balances }) => balances.cash, profit: ({ balances }) => profitOf(balances) };
const MEASURES = ['cash', 'profit'] as const;
const runOf = (id: ExperimentId): Run => createRun(EXPERIMENTS.find((each) => each.id === id)!.conditions);
/** 1 か月目の代金の遅れと、6 か月目の代金の遅れ（要件 7.1）。実験に足すまでは、条件を直に書く */
const [LATE_FIRST, LATE_SIXTH] = [1, 6].map((deal) => createRun(company({ delay: { deal, months: 1 } }))) as [Run, Run];

/** 1 か月の取引の順。要件の BIZ-01 から、直に書く */
const ORDER = ['order', 'advance', 'work', 'deliver', 'receive-late', 'receive', 'borrow', 'pay-cost', 'repay'];
/** 記録の順の鍵: 月、取引の順、その中の順（不足、足した元手、支払い） */
const keyOf = ({ records }: Run, position: number): readonly [number, number, number] => {
  const { month, kind, shortage } = records[position]!;
  if (kind === 'start') return [0, 0, 0];
  if (shortage) return [month, ORDER.indexOf(shortage.payment), -2];
  if (kind === 'top-up') return [month, ORDER.indexOf(records[position - 1]!.shortage!.payment), -1];
  return [month, ORDER.indexOf(kind === 'late' ? 'receive' : kind), 0]; // 入金の遅れは、予定どおりの入金と同じ所（BIZ-14、AD-33）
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
const ALL_FIELDS = [...FIELDS, 'developmentMonths', 'delay'] as const;
const POOL: readonly Conditions[] = [...ENDS, ...EXPERIMENTS.map(({ conditions }) => conditions), ...[0, 7, 30].flatMap((growth) => [70, 200, 640].map((capital) => company({ growth: growth * MAN, capital: capital * MAN, loan: { amount: 80 * MAN, borrowMonth: 1, repayMonth: 2 } })))];
/** 開発の月数も、1〜6 か月で違う会社 */
const LONG_POOL: readonly Conditions[] = POOL.map((conditions, index) => company({ ...conditions, developmentMonths: (index % 6) + 1 }));
/** 遅れる代金も違う会社。4 社に 1 社は、遅れが無い */
const LATE_POOL: readonly Conditions[] = POOL.map((conditions, index) => company({ ...conditions, developmentMonths: index % 2 === 0 ? 1 : (index % 6) + 1, delay: index % 4 === 0 ? null : { deal: ((index * 5) % 12) + 1, months: (index % 3) + 1 } }));
const pairsOf = (pool: readonly Conditions[], fields: readonly (keyof Conditions)[], length: number): readonly (readonly [Run, Run])[] =>
  Array.from({ length }, (_, index) => {
    const a = pool[(index * 89) % pool.length]!;
    const field = fields[index % fields.length]!;
    const others = [...pool.slice((index * 151 + 37) % pool.length), ...pool].filter((each) => JSON.stringify(each[field]) !== JSON.stringify(a[field]));
    return [createRun(a), createRun(index % 2 === 0 ? others[0]! : { ...a, [field]: others[0]![field] })];
  });
/** 遅れだけが違う組（CMP-03・04）: 「前」だけが遅れる、「後」だけが遅れる、違う月の代金が遅れる、同じ代金が違う月数だけ遅れる */
const DELAYS: readonly (readonly [Conditions['delay'], Conditions['delay']])[] = [
  [null, { deal: 1, months: 1 }],
  [{ deal: 6, months: 1 }, null],
  [{ deal: 2, months: 3 }, { deal: 5, months: 2 }],
  [{ deal: 4, months: 1 }, { deal: 4, months: 3 }],
  [{ deal: 1, months: 2 }, { deal: 2, months: 1 }], // 同じ月に、2 つの会社の別の代金が入る
];
const LATE_PAIRS: readonly (readonly [Run, Run])[] = DELAYS.flatMap(([after, before]) => [company(), ...POOL.filter((_, index) => index % 67 === 5), ...LONG_POOL.filter((_, index) => index % 67 === 9)].map((conditions) => [createRun({ ...conditions, delay: after }), createRun({ ...conditions, delay: before })] as const));
const PAIRS = [...pairsOf(POOL, FIELDS, 240), ...pairsOf(LONG_POOL, ['developmentMonths', ...FIELDS], 240), ...pairsOf(LATE_POOL, ['delay', 'developmentMonths', ...FIELDS], 240), ...LATE_PAIRS];

describe('取引の場所（AD-15、CMP-03）', () => {
  it('範囲の端の組と実験で、開発が何か月でも、遅れる代金があっても、場所は 0 から必ず増え、月と取引の順と同じ並びになる', () => {
    for (const conditions of [...POOL, ...LONG_POOL, ...LATE_POOL]) {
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

  it('月の中の場所は、v1.0.0 から動かさない。「開発を進める」は、前金の入金と納品の間（AD-24）', () => {
    const [long, kinds] = [createRun(company({ developmentMonths: 2, receiptLag: 0, advanceRate: 30, loan: { amount: MAN, borrowMonth: 1, repayMonth: 2 } })), ['order', 'advance', 'work', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay'] as const];
    expect(kinds.map((kind) => placeOf(1, kind))).toEqual([3, 6, 7, 9, 12, 15, 18, 21]);
    expect(kinds.map((kind) => placeOf(2, kind) - placeOf(1, kind))).toEqual(kinds.map(() => 24));
    expect(placesOf(long).slice(0, 10)).toEqual([0, 3, 6, 7, 15, 18, 27, 30, 31, 33]);
  });

  it('入金の遅れは、予定どおりの入金と同じ所。遅れた入金は、そのすぐ前（AD-33）', () => {
    expect([placeOf(1, 'late'), placeOf(1, 'receive'), placeOf(1, 'receive-late')]).toEqual([12, 12, 11]);
    const { records } = LATE_FIRST;
    const [late, received] = ['late', 'receive-late'].map((kind) => records.findIndex((record) => record.kind === kind));
    const places = placesOf(LATE_FIRST);
    // 3 か月目の入金の遅れと、4 か月目の遅れた入金・月末の入金
    expect([places[late!], places[received!], places[received! + 1]]).toEqual([48 + 12, 72 + 11, 72 + 12]);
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

  it('開発が長い会社と、長い開発で前金をもらう会社（EXP-04）。前より開発が長くても、同じ決まりで分かれる', () => {
    const brief = (found: Divergence | null) => found && [found.month, found.kind, found.before / MAN, found.after / MAN, found.who];
    const [long, advance] = [runOf('long-1'), runOf('long-advance-1')];
    const splits = (run: Run, before: Run) => [divergenceOf(run, before, 'profit'), divergenceOf(run, before, 'cash')].map(brief);
    expect(splits(long, runOf('flat-1'))).toEqual([[1, 'deliver', 20, 0, 'before'], [1, 'pay-cost', 120, 180, 'both']]);
    expect(splits(advance, long)).toEqual([null, [1, 'advance', 200, 230, 'after']]);
    expect(['long-1', 'long-advance-1'].map((id) => EXPERIMENTS.find((each) => each.id === id)!.before)).toEqual(['flat-1', 'long-1']);
  });

  it('1 か月目と 6 か月目の代金の遅れ（EXP-07）。利益は分かれず、現金は、入金の遅れで分かれる', () => {
    const brief = (found: Divergence | null) => found && [found.month, found.kind, found.before / MAN, found.after / MAN, found.who, found.position];
    const splits = [LATE_FIRST, LATE_SIXTH].map((run) => [divergenceOf(run, runOf('flat-1'), 'profit'), divergenceOf(run, runOf('flat-1'), 'cash')].map(brief));
    expect(splits).toEqual([
      [null, [3, 'late', 140, 40, 'both', 9]],
      [null, [8, 'late', 240, 140, 'both', 29]],
    ]);
  });

  it('別の書き方と同じ。前と後を入れ替えても、同じ所で分かれ、金額と、どちらにあるかが入れ替わる', () => {
    const swapped = { both: 'both', after: 'before', before: 'after' };
    let [found, overdue] = [0, 0];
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
        expect([back.place, back.month, back.before, back.after, back.who]).toEqual([place, rest.month, rest.after, rest.before, swapped[rest.who]]);
        // 取引の名前は、いつも「後」の側から見たもの。片方だけが遅れると、同じ所が、入金の遅れと、予定どおりの入金になる（AD-33）
        if (rest.who === 'both' && [rest.kind, back.kind].includes('late')) {
          expect([rest.kind, back.kind].sort()).toEqual(['late', 'receive']);
          overdue += 1;
        } else expect(back.kind).toBe(rest.kind);
      }
    expect([found > 300, overdue > 20]).toEqual([true, true]);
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
        if (ALL_FIELDS.filter((field) => JSON.stringify(run.conditions[field]) !== JSON.stringify(before.conditions[field])).length > 1) continue;
        single += 1;
        const shown = VALUES[what](before.records[matchAt(run, divergence.position, before).position]!.state);
        if (shown === VALUES[what](run.records[divergence.position]!.state)) hidden += 1;
      }
    expect([single > 160, hidden]).toEqual([true, 0]);
  });

  it('同じ条件どうしでは無い', () => {
    for (const { conditions } of EXPERIMENTS) for (const what of MEASURES) expect(divergenceOf(createRun(conditions), createRun(conditions), what)).toBeNull();
  });
});

/** 月末の現金の差の符号を、1 か月に 1 字で並べる。どちらかが初めて不足する月から後は入れない。`crossingOf` を使わない */
function signsOf(run: Run, before: Run): string {
  const endsOf = ({ records }: Run): number[] => Array.from({ length: 36 }, (_, index) => records.filter(({ month }) => month === index + 1).at(-1)!.state.balances.cash);
  const [mine, theirs] = [endsOf(run), endsOf(before)];
  const months = Math.min(...[run, before].map(({ records }) => (records.find(({ kind }) => kind === 'shortage')?.month ?? 37) - 1));
  return mine.slice(0, months).map((cash, index) => (cash > theirs[index]! ? '+' : cash < theirs[index]! ? '-' : '0')).join('');
}

describe('月末の現金の入れ替わり（EXP-05、P35、設計書 6.6）', () => {
  const flat = (changes: Partial<Conditions> = {}): Run => createRun(company(changes));
  const brief = (found: Crossing | null) => found && [found.month, found.before / MAN, found.after / MAN, found.since, found.first];

  it('横ばいの会社と、開発だけを 2〜6 か月にした会社（設計書の付録 E.1）。3 か月と 5・6 か月も、逆になる', () => {
    expect([2, 3, 4, 5, 6].map((developmentMonths) => brief(crossingOf(flat({ developmentMonths }), flat())))).toEqual([
      [3, 60, 0, 1, 'after'],
      [3, 60, 40.02, 1, 'after'],
      [4, 80, 0, 1, 'after'],
      [4, 80, 40, 1, 'after'],
      [4, 80, 66.7, 1, 'after'],
    ]);
  });

  it('1 か月目の月末が同じ額なら、初めて差が付いた 2 か月目を元にする。3 か月目も同じ額で、飛ばす。支払いが翌月末の、開発 1 か月と 4 か月（P35）', () => {
    const [short, long] = [flat({ paymentLag: 1 }), flat({ paymentLag: 1, developmentMonths: 4 })];
    expect([signsOf(long, short).slice(0, 4), brief(crossingOf(long, short)), brief(crossingOf(short, long))]).toEqual(['0+0-', [4, 160, 80, 2, 'after'], [4, 80, 160, 2, 'before']]);
  });

  it('ほかの条件も違えば、初めに多いのが、開発の短いほうのこともある（2R-02）。もう 1 度逆になっても、初めの月を返す', () => {
    const [before, run] = [flat(), flat({ capital: 130 * MAN, developmentMonths: 4 })];
    expect([signsOf(run, before), brief(crossingOf(run, before))]).toEqual(['-+-', [2, 40, 70, 1, 'before']]);
  });

  it('同じ会社どうし、1 か月目に不足する会社、足りなくなるまで逆にならない会社では、無い', () => {
    expect([crossingOf(flat(), flat()), crossingOf(flat({ capital: 0, developmentMonths: 4 }), flat()), crossingOf(flat(), flat({ capital: 0 })), crossingOf(flat({ capital: 100 * MAN }), flat())]).toEqual([null, null, null, null]);
  });

  /** 符号の並びから求めたもの。初めの符号と逆の符号が、初めて出る所 */
  function slowCrossing(run: Run, before: Run): Omit<Crossing, 'before' | 'after'> | null {
    const signs = signsOf(run, before);
    const [upTo] = /^0*(?:\+[+0]*-|-[-0]*\+)/.exec(signs) ?? [];
    const since = signs.search(/[+-]/);
    return upTo === undefined ? null : { month: upTo.length, since: since + 1, first: signs[since] === '+' ? 'after' : 'before' };
  }

  it('別の書き方と同じ。前と後を入れ替えると、同じ月で、金額と、初めに多いほうが入れ替わる', () => {
    const seen = { 逆にならない: 0, 初めが同じ額: 0, 途中が同じ額: 0, また逆になる: 0 };
    // 支払いが翌月末だと、1 か月目の月末は、どちらもまだ払っていないので、同じ額になる
    const late = ENDS.filter(({ capital, paymentLag }, index) => capital > 0 && paymentLag === 1 && index % 7 === 0).map((conditions, index) => [createRun(company({ ...conditions, developmentMonths: (index % 5) + 2 })), createRun(conditions)] as const);
    for (const [run, before] of [...PAIRS, ...late]) {
      const [found, back, signs] = [crossingOf(run, before), crossingOf(before, run), signsOf(run, before)];
      if (found === null) {
        expect([slowCrossing(run, before), back]).toEqual([null, null]);
        seen.逆にならない += 1;
        continue;
      }
      const { before: old, after, ...rest } = found;
      expect(rest).toEqual(slowCrossing(run, before));
      const cashAt = ({ records }: Run): number => records.filter(({ month }) => month === found.month).at(-1)!.state.balances.cash;
      expect([old, after]).toEqual([cashAt(before), cashAt(run)]);
      expect(back).toEqual({ ...rest, before: after, after: old, first: rest.first === 'after' ? 'before' : 'after' });
      seen.初めが同じ額 += Number(signs.startsWith('0'));
      seen.途中が同じ額 += Number(/[+-]0+[+-]/.test(signs.slice(0, found.month)));
      seen.また逆になる += Number(/\+[0]*-[-0]*\+|-[0]*\+[+0]*-/.test(signs));
    }
    expect(Object.entries(seen).filter(([, count]) => count === 0)).toEqual([]);
  });

  it('開発の月数だけが違えば、初めに多いのは、いつも開発の長いほう（設計書 6.6）', () => {
    const runs = [1, 2, 3, 4, 5, 6].map((developmentMonths) => endsWith(developmentMonths).filter((_, index) => index % 5 === 0).map((conditions) => createRun(conditions)));
    const found = runs.flatMap((longer, index) => runs.slice(0, index).flatMap((shorter) => longer.map((run, each) => crossingOf(run, shorter[each]!)))).filter((each) => each !== null);
    expect([found.length > 300, found.filter(({ first }) => first !== 'after')]).toEqual([true, []]);
  });
});

it('返す値は、中まで凍結してある。渡した記録は変わらない（ENG-03）', () => {
  const [run, before] = [runOf('growing-1'), runOf('flat-1')];
  const copy = structuredClone(before);
  const results = [placesOf(run), matchAt(run, 5, before), divergenceOf(run, before, 'cash'), divergenceOf(run, before, 'profit'), crossingOf(createRun(company({ developmentMonths: 4 })), before)];
  expect(results.every((value) => value !== null && Object.isFrozen(value))).toBe(true);
  expect(before).toEqual(copy);
});
