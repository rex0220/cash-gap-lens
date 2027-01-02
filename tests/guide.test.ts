import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, gapOf, type Run, type TransactionRecord } from '../src/engine';
import { guideFactsOf } from '../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../src/samples';
import { LANGUAGES, type Language, man, TEXTS } from '../src/text';
import { guideOf } from '../src/ui/model/guide';
import { change, compare, createPlayer, keepBefore, open, openShared, type Player, putDelay, putLoan, recordOf, reset, setUnit, START, step, stepBack } from '../src/ui/model/player';
import { versusAt } from '../src/ui/model/versus';
import { company, MAN, profitOf } from './helpers';
import { naive } from './naive';

// 実験の見どころ（UI-18、TST-07、設計書 7.4）。文の中身と、出す間。画面での並びは tests/ui/guide.test.tsx

const BOTH = Object.keys(LANGUAGES) as Language[];
const IDS = EXPERIMENTS.map(({ id }) => id);
const conditionsOf = (id: ExperimentId): Conditions => EXPERIMENTS.find((each) => each.id === id)!.conditions;
const beforeOf = (id: ExperimentId): ExperimentId | null => EXPERIMENTS.find((each) => each.id === id)!.before;
/** 実験を選んだ直後。初めに開いている「伸びる会社」も、選び直したのと同じになる */
const chosen = (id: ExperimentId): Player => open(createPlayer(), id);
const textOf = (player: Player, language: Language): string => {
  const guide = guideOf(player)!;
  return TEXTS[language].guide.looks[guide.id](guide.facts);
};
/** その月の、最後の記録 */
const endOf = ({ records }: Run, month: number): TransactionRecord => records.filter((each) => each.month === month).at(-1)!;
const cashIn = (run: Run, months: readonly number[]): readonly string[] => months.map((month) => man(endOf(run, month).state.balances.cash));
const profitIn = (run: Run, months: readonly number[]): readonly string[] => months.map((month) => man(profitOf(endOf(run, month).state.balances)));
const firstShort = (conditions: Conditions): readonly [month: number, short: string] | null => {
  const [first] = naive(conditions).shortages;
  return first === undefined ? null : [first.month, man(first.short)];
};
/** 月末の現金の、いちばん少ない額と、その月 */
function lowestOf(run: Run): readonly [lowest: string, months: readonly number[]] {
  const ends = Array.from({ length: 36 }, (_, i) => endOf(run, i + 1).state.balances.cash);
  const lowest = Math.min(...ends);
  return [man(lowest), ends.flatMap((cash, i) => (cash === lowest ? [i + 1] : []))];
}

describe('要件 7.2 の「進めると分かること」が、計算と合う（UI-18）', () => {
  const runOf = (id: ExperimentId, changes: Partial<Conditions> = {}): Run => createRun({ ...conditionsOf(id), ...changes });
  const gapIn = (run: Run, month: number): number => gapOf(endOf(run, month).state).gap;

  it('横ばいの会社: 2 か月目の 40 まで減り、3 か月目から増える。毎月、利益が出る', () => {
    const run = runOf('flat-1');
    expect(cashIn(run, [0, 1, 2, 3, 4])).toEqual(['200', '120', '40', '60', '80']);
    const ends = Array.from({ length: 34 }, (_, i) => [endOf(run, i + 2), endOf(run, i + 3)] as const);
    expect(ends.every(([last, next]) => next.state.balances.cash > last.state.balances.cash)).toBe(true);
    expect(profitIn(run, [1, 2, 3, 36])).toEqual(['20', '40', '60', '720']);
  });

  it('伸びる会社: 利益は「前」より多いのに、3 か月目に 12 足りない', () => {
    const [run, before] = [runOf('growing-1'), runOf('flat-1')];
    expect([profitIn(run, [1, 2]), profitIn(before, [1, 2]), firstShort(run.conditions)]).toEqual([['20', '46'], ['20', '40'], [3, '12']]);
  });

  it('伸びの上限: 5・6 か月目に 0 になるが、足りる。21 では、5 か月目に 5 足りない', () => {
    expect([lowestOf(runOf('limit-1')), firstShort(conditionsOf('limit-1')), firstShort({ ...conditionsOf('limit-1'), growth: 21 * MAN })]).toEqual([['0', [5, 6]], null, [5, '5']]);
  });

  it('入金を早める: 足りる。最少は 2 か月目の 116。利益の累計は、「前」が止まる 3 か月目まで同じで、4 か月目に、「比べる」の表で 38 違って見える', () => {
    const [run, before] = [runOf('early-receipt-1'), runOf('growing-1')];
    expect([firstShort(run.conditions), lowestOf(run)]).toEqual([null, ['116', [2]]]);
    expect([profitIn(run, [1, 2, 3]), firstShort(before.conditions)]).toEqual([['20', '46', '78'], [3, '12']]);
    const differences = new Map<number, string>();
    for (let player = chosen('early-receipt-1'); recordOf(player.session).month < 5; player = step(player)) {
      const { profit } = versusAt(player.session, player.session.before!).rows;
      differences.set(recordOf(player.session).month, man(profit.after - profit.before));
    }
    expect([...differences]).toEqual([[0, '0'], [1, '0'], [2, '0'], [3, '0'], [4, '38']]);
  });

  it('前金をもらう: 足りる。最少は 4 か月目の 71。すき間が、「前」より小さい', () => {
    const [run, before] = [runOf('advance-1'), runOf('growing-1')];
    expect([firstShort(run.conditions), lowestOf(run)]).toEqual([null, ['71', [4]]]);
    for (const month of [1, 2]) expect(gapIn(run, month)).toBeLessThan(gapIn(before, month));
  });

  it('支払いを遅らせる: 足りる。最少は 3 か月目の 116。すき間は、待ってもらった原価の分だけ小さい', () => {
    const [run, before] = [runOf('late-payment-1'), runOf('growing-1')];
    expect([firstShort(run.conditions), lowestOf(run)]).toEqual([null, ['116', [3]]]);
    for (const month of [1, 2]) expect(gapIn(before, month) - gapIn(run, month)).toBe(endOf(run, month).state.balances.payable);
  });

  it('借りてつなぐ: 足りる。最少は、返した 12 か月目の 6', () => {
    const run = runOf('loan-1');
    expect([firstShort(run.conditions), lowestOf(run), endOf(run, 12).kind]).toEqual([null, ['6', [12]], 'repay']);
  });

  it('開発が長い会社: 月末の現金が「前」より多いのは 3 か月目まで。5 か月目に 80 足りない。月末の作りかけは 120 まで', () => {
    const [run, before] = [runOf('long-1'), runOf('flat-1')];
    expect([cashIn(run, [1, 2, 3, 4]), cashIn(before, [1, 2, 3, 4]), firstShort(run.conditions)]).toEqual([['180', '140', '80', '0'], ['120', '40', '60', '80'], [5, '80']]);
    expect([1, 2, 3, 4, 5].map((month) => man(endOf(run, month).state.balances.workInProgress))).toEqual(['20', '60', '120', '120', '120']);
  });

  it('長い開発で前金をもらう: 足りる。最少は 5 か月目の 70', () => {
    expect([firstShort(conditionsOf('long-advance-1')), lowestOf(runOf('long-advance-1'))]).toEqual([null, ['70', [5]]]);
  });

  it('1 か月目の代金の遅れ: 3 か月目に、80 の支払いに 40 足りない。利益の累計は、「前」と同じ 60。遅れた 100 は、4 か月目に全部入る', () => {
    const [run, before] = [runOf('delay-first-1'), runOf('flat-1')];
    expect([cashIn(run, [1, 2]), cashIn(before, [1, 2, 3]), firstShort(run.conditions)]).toEqual([['120', '40'], ['120', '40', '60'], [3, '40']]);
    const short = run.records[run.firstShortage!]!;
    expect([man(short.shortage!.due), man(profitOf(short.state.balances)), profitIn(before, [3])]).toEqual(['80', '60', ['60']]);
    expect(run.records.filter(({ kind }) => kind === 'receive-late').map(({ month, amount }) => [month, man(amount)])).toEqual([[4, '100']]);
  });

  it('6 か月目の代金の遅れ: 8 か月目の月末は 60（「前」は 160）で、支払える。9 か月目の月末は、どちらも 180', () => {
    const [run, before] = [runOf('delay-sixth-1'), runOf('flat-1')];
    expect([cashIn(run, [7, 8, 9]), cashIn(before, [7, 8, 9]), firstShort(run.conditions), lowestOf(run)]).toEqual([['140', '60', '180'], ['140', '160', '180'], null, ['40', [2]]]);
    expect(run.records.filter(({ month, kind }) => month === 8 && kind === 'pay-cost').map(({ amount }) => man(amount))).toEqual(['80']);
  });

  it('「月末」を問うものは、1 件ずつでも 1 か月ずつでも、同じ額に着く（P49）', () => {
    for (const id of ['flat-1', 'limit-1', 'long-1', 'delay-sixth-1'] as const) {
      const walked = (player: Player): ReadonlyMap<number, number> => {
        const ends = new Map<number, number>();
        for (let now = player; ; now = step(now)) {
          const { month, kind, state } = recordOf(now.session);
          if (kind !== 'shortage') ends.set(month, state.balances.cash);
          if (step(now) === now) return ends;
        }
      };
      const [byEvent, byMonth] = [walked(chosen(id)), walked(setUnit(chosen(id), 'month'))];
      for (const [month, cash] of byMonth) expect([id, month, byEvent.get(month)]).toEqual([id, month, cash]);
      expect(byMonth.size).toBeGreaterThan(4);
    }
  });
});

describe('見どころの文（UI-18）', () => {
  /** 「前」の会社の、初めの不足。文では、月と額の順が言語で違う */
  const shortIn = (id: ExperimentId): readonly [month: string, short: string] => {
    const [month, short] = firstShort(conditionsOf(beforeOf(id)!))!;
    return [String(month), short];
  };
  /** 文に出る数を、出る順に。条件と、別に書いた計算（naive）から求める */
  const numbersOf = (id: ExperimentId, language: Language): readonly string[] => {
    const { growth, advanceRate, developmentMonths, firstSales, delay, loan, receiptLag, paymentLag } = conditionsOf(id);
    if (id === 'flat-1' || id === 'growing-1') return [];
    if (id === 'limit-1') return [man(growth), man(growth + MAN)];
    if (id === 'long-1') return [String(developmentMonths)];
    if (delay !== null) {
      const due = String(delay.deal + developmentMonths - 1 + receiptLag), receipt = String(Number(due) + delay.months);
      const money = [...(language === 'ja' ? [String(delay.deal)] : []), man(firstSales), due, receipt, due];
      return id === 'delay-first-1' ? money : [...money, due, receipt];
    }
    const [month, short] = shortIn(id);
    const first = language === 'ja' ? [month, short] : [short, month];
    const other = conditionsOf(beforeOf(id)!);
    // 英語では、「1 か月」を言葉（one）で書く
    if (id === 'early-receipt-1') return [...first, ...(language === 'ja' ? [String(other.receiptLag - receiptLag)] : []), month];
    if (id === 'late-payment-1') return [...first, ...(language === 'ja' ? [String(paymentLag - other.paymentLag)] : [])];
    if (id === 'loan-1') return [...first, ...(language === 'ja' ? [String(loan!.borrowMonth), man(loan!.amount)] : [man(loan!.amount), String(loan!.borrowMonth)]), String(loan!.repayMonth)];
    return [...first, String(advanceRate)];
  };

  it('遅れる代金の額は、前金を除いた残り。月は、納品してから数える。11 の実験には無い組で、次に足す実験のために見ておく', () => {
    const conditions = { ...conditionsOf('delay-first-1'), advanceRate: 30, developmentMonths: 3, delay: { deal: 2, months: 3 } };
    expect(guideFactsOf(createRun(conditions), null).late).toEqual({ deal: 2, amount: 70 * MAN, due: 6, receipt: 9 });
    expect(guideFactsOf(createRun(conditionsOf('flat-1')), null).late).toBeNull();
  });

  it('数は、どれも、条件か、条件から決まる月か、「前」の会社の初めの不足（3 か月目の 12、5 か月目の 80）', () => {
    for (const language of BOTH) for (const id of IDS) expect([id, textOf(chosen(id), language).match(/\d[\d,.]*\d|\d/g) ?? []]).toEqual([id, numbersOf(id, language)]);
    expect([shortIn('early-receipt-1'), shortIn('long-advance-1')]).toEqual([['3', '12'], ['5', '80']]);
    expect([conditionsOf('growing-1').receiptLag - conditionsOf('early-receipt-1').receiptLag, conditionsOf('late-payment-1').paymentLag - conditionsOf('growing-1').paymentLag]).toEqual([1, 1]); // 英語の one month
  });

  it('数は、渡した値から作る。直には書いていない', () => {
    const facts = { growth: 41 * MAN, advanceRate: 42, developmentMonths: 43, loan: { amount: 44 * MAN, borrowMonth: 45, repayMonth: 46 }, before: { month: 47, short: 48 * MAN }, late: { deal: 49, amount: 50 * MAN, due: 51, receipt: 52 } };
    for (const language of BOTH) for (const id of IDS) for (const number of TEXTS[language].guide.looks[id](facts).match(/\d+/g) ?? []) expect([id, number === '1' ? 41 : Number(number)]).toEqual([id, expect.toSatisfy((each: number) => each >= 41 && each <= 52)]);
  });

  it('その実験の結末を書かない。足りるかは、問うだけにする', () => {
    /** 「前」の会社の結末と、問いの形を除いた残り */
    const rest = { ja: (text: string) => text.replace(/^「前」は、\d+ か月目に \d+ 足りなかった。/, '').replace(/足りるか。/g, ''), en: (text: string) => text.replace(/^“Before” was \d+ short in month \d+\. /, '').replace(/^Is there enough cash .*?\?/, '') };
    const told = { ja: /足り|不足|支払え|上限|結末/, en: /short|enough|cannot|limit|outcome/i };
    for (const language of BOTH) for (const id of IDS) expect(rest[language](textOf(chosen(id), language)), id).not.toMatch(told[language]);
    expect('「前」は、3 か月目に 12 足りなかった。足りる。').toMatch(told.ja);
  });

  it('文の中の画面の名前は、その言語の画面の字と同じで、どの窓でも出ている「Step ▶」と「伸び（月）」だけ', () => {
    for (const language of BOTH) {
      const { controls, conditions, versus } = TEXTS[language];
      const names = IDS.flatMap((id) => [...textOf(chosen(id), language).matchAll(/「([^」]+)」|“([^”]+)”/g)].map(([, ja, en]) => (ja ?? en)!.toLowerCase()));
      expect([...new Set(names)].sort()).toEqual([controls.step, conditions.growth, versus.before].map((name) => name.toLowerCase()).sort());
    }
  });
});

describe('見どころを出す間（UI-18、AD-29）', () => {
  const shown = (player: Player): ExperimentId | null => guideOf(player)?.id ?? null;

  it('実験を選ぶ、Reset、Step Back、共有 URL の、どの道で始まりに着いても出る。1 つ進めると消える', () => {
    expect(shown(createPlayer())).toBe('growing-1');
    for (const id of IDS) {
      const first = chosen(id);
      const moved = step(first);
      const shared = openShared(createPlayer(), { ...START, session: first.session, isComparing: first.isComparing, isVeiled: false });
      expect([shown(first), shown(moved), shown(stepBack(moved)), shown(reset(step(moved))), shown(shared)], id).toEqual([id, null, id, id, id]);
    }
  });

  it('9 つの条件のどれか 1 つ、「前」、「比べる」の入り切りが違えば出ない。元に戻すと、また出る', () => {
    for (const id of IDS) {
      const first = chosen(id);
      const now = conditionsOf(id);
      const edits: readonly (readonly [away: (player: Player) => Player, back: (player: Player) => Player])[] = [
        ...(['capital', 'growth', 'costRate', 'receiptLag', 'paymentLag', 'advanceRate', 'developmentMonths'] as const).map((key) => {
          const other = { capital: 201 * MAN, growth: 33 * MAN, costRate: 79, receiptLag: 0, paymentLag: 1 - now.paymentLag, advanceRate: 10, developmentMonths: 5 }[key];
          return [(player: Player) => change(player, key, other), (player: Player) => change(player, key, now[key])] as const;
        }),
        // 5 か月目の代金が遅れる実験は無い
        [(player) => putDelay(player, now.delay === null ? 5 : null), (player) => putDelay(player, now.delay?.deal ?? null)],
        [(player) => putLoan(player, now.loan === null), (player) => putLoan(player, now.loan !== null)],
      ];
      expect(edits).toHaveLength(9);
      for (const [index, [away, back]] of edits.entries()) {
        const changed = away(first);
        // 比べていない実験では、変えると「前」が入る。続けて元の値に戻せば、無くなる。「支払い」を変えると、ほかの実験と同じ条件になることがあるが、「前」が違う
        expect([id, index, shown(changed), shown(back(changed))]).toEqual([id, index, null, id]);
      }
      expect([shown(keepBefore(first)), shown({ ...first, isComparing: !first.isComparing })]).toEqual([null, null]);
      if (first.isComparing) expect([shown(compare(first, false)), shown(compare(compare(first, false), true))]).toEqual([null, id]);
    }
  });

  it('「前」が無い実験では、「前」が残っていれば出ない。別の実験の条件でも、どの実験でもない条件でも', () => {
    for (const id of ['flat-1', 'limit-1'] as const) {
      const first = chosen(id);
      for (const before of [conditionsOf('growing-1'), company({ costRate: 79 })]) expect([id, shown({ ...first, session: { ...first.session, before: createRun(before) } })]).toEqual([id, null]);
    }
    // 画面の操作だけで着く: 原価を 79% に変えて、1 つ進めて、始まりに戻り、80% に戻す
    const left = change(reset(step(change(chosen('flat-1'), 'costRate', 79))), 'costRate', 80);
    expect([left.session.position, left.isComparing, left.session.before?.conditions.costRate, shown(left)]).toEqual([0, false, 79, null]);
  });

  it('伏せているかどうかとは、別に決まる', () => {
    for (const isVeiled of [true, false]) expect(shown({ ...chosen('loan-1'), isVeiled })).toBe('loan-1');
  });
});
