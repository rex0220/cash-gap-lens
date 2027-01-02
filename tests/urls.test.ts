import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES, type Run } from '../src/engine';
import { MONTH_ORDER, runInOrder } from '../src/engine/run';
import { EXPERIMENTS } from '../src/samples';
import { decodeShare, encodeShare, type Shared } from '../src/share/url';
import { FIGURES, SPANS, TABS } from '../src/share/view';
import { createPlayer, openShared, reset } from '../src/ui/model/player';
import { naive } from './naive';
import { asFirst, asSecond, type FirstReadings, type Readings, readingsOf, type SecondReadings } from './readings';

// 公開した共有 URL を、どの CPU でも、後の版でも、同じ状態で開く（TST-05、SHR-01。設計書 5.15 の「共有 URL の一覧」）。
// 一覧は scripts/write-urls.mjs が作る。タグを付けた後は書き直さない。ここが通らなくなったら、公開した URL も、同じ画面で開けなくなっている。

/** 1 行: `#` の後ろの文字と、一覧を作ったときの読み出し */
interface Line<T> {
  readonly text: string;
  readonly readings: T;
}
function listOf<T>(version: string): { readonly head: string; readonly lines: readonly Line<T>[] } {
  const [head = '', ...rows] = readFileSync(fileURLToPath(new URL(`urls/${version}.txt`, import.meta.url)), 'utf8').trimEnd().split('\n');
  return {
    head,
    lines: rows.map((row) => {
      const [text = '', readings = ''] = row.split('\t');
      return { text, readings: JSON.parse(readings) as T };
    }),
  };
}
const { head, lines: LINES } = listOf<FirstReadings>('v1.0.0');
/** 開発が 2 か月以上の会社の入るもの。版 2 で書く（SHR-04） */
const { head: longHead, lines: LONG } = listOf<SecondReadings>('v1.1.0');
/** 代金が 1 件だけ遅れる会社の入るもの。版 3 で書く（SHR-05） */
const { head: lateHead, lines: LATE } = listOf<Readings>('v1.3.0');
const read = (text: string): Shared => {
  const result = decodeShare(text);
  if (!result.ok) throw new Error(`${result.problem}: ${text}`);
  return result.shared;
};

/** 開いて、読み出しと、書き直した文字と、止まっていることと、Reset を比べる */
function opens(text: string, readings: unknown, readAs: (shared: Shared) => unknown): void {
  const shared = read(text);
  expect(readAs(shared), text).toStrictEqual(readings);
  const player = openShared(createPlayer(), { ...shared, isVeiled: false });
  expect([encodeShare({ ...player, view: shared.view }), player.isRunning], text).toEqual([text, false]);
  const { run, before, position, reached } = reset(player).session;
  expect([run === shared.session.run, before === shared.session.before, position, reached], text).toEqual([true, true, 0, 0]);
}
/** 月の終わりの現金と、不足と、足した元手を、別に書いた計算と比べる。比べた数を返す */
function matchesNaive(lines: readonly Line<Pick<FirstReadings, 'was'> & { readonly at: Spot; readonly to: Spot; readonly before: (Spot & { readonly stopped: boolean }) | null }>[]): Readonly<Record<string, number>> {
  const count = { 月の終わり: 0, 不足: 0, 前: 0 };
  const total = (shortages: readonly { readonly short: number }[]): number => shortages.reduce((sum, { short }) => sum + short, 0);
  for (const { text, readings: { was, at, to, before } } of lines) {
    const { session } = read(text);
    const { records } = session.run;
    const { monthEndCash, shortages } = naive(session.run.conditions);
    for (const { position, month, kind, payment, short, topUps, balances } of [at, to]) {
      if (payment !== null) {
        // 足した元手には、その不足の分まで入る
        const index = shortages.findIndex((each) => each.month === month && each.payment === payment);
        expect([shortages[index]?.short, total(shortages.slice(0, kind === 'top-up' ? index + 1 : index))], text).toEqual([short, topUps]);
        count.不足 += 1;
      }
      if (month > 0 && records[position + 1]?.month !== month) {
        expect([balances.cash, topUps], text).toEqual([monthEndCash[month - 1], total(shortages.filter((each) => each.month <= month))]);
        count.月の終わり += 1;
      }
    }
    // 36 か月の終わりでは、「前」は、初めの不足の手前で止まっているか、同じ 36 か月の終わりにいる
    if (was !== null && before !== null && at.position === records.length - 1) {
      const own = naive(session.before!.conditions);
      expect([before.stopped, before.month, before.topUps, before.stopped || before.balances.cash === own.monthEndCash[35]], text).toEqual([own.shortages.length > 0, own.shortages[0]?.month ?? 36, 0, true]);
      count.前 += 1;
    }
  }
  return count;
}
type Spot = Omit<FirstReadings['at'], 'balances'> & { readonly balances: { readonly cash: number } };
/** v1.1.0 の一覧の行の数 */
const LONG_COUNT = 246;
/** v1.3.0 の一覧の行の数 */
const LATE_COUNT = 389;
/** 見え方と単位の、すべての組 */
const LOOKS = FIGURES.flatMap((figure) => TABS.flatMap((tab) => SPANS.flatMap((span) => [true, false].flatMap((isAhead) => ['transaction', 'month'].map((unit) => [figure, tab, span, isAhead, unit].join())))));

describe('公開した共有 URL の一覧（SHR-01・SHR-03、TST-05）', () => {
  it('すべて開ける。読み出しが完全に同じで、書き直しても同じ文字になる。止まって開き、Reset で始まりに戻る', () => {
    expect(head).toMatch(/^# (arm64|x64)（Node\.js v/);
    expect(LINES).toHaveLength(167);
    for (const { text, readings } of LINES) opens(text, readings, (shared) => asFirst(readingsOf(shared)));
  });

  it('一覧の、月の終わりの現金と、不足の額と、足した元手は、エンジンとは別に書いた計算とも合う（TST-03）', () => {
    // 調べる所が無くなって、素通りしていないか
    expect(Object.entries(matchesNaive(LINES)).filter(([, each]) => each < 15)).toEqual([]);
  });

  it('借入と、同じ月の入金を、続けて指す行がある。1 か月の順のどの隣どうしが入れ替わっても、一覧の読み出しと違う行が出る（BIZ-01、AD-22）', () => {
    const pairs = LINES.filter(({ readings: { now, at: { kind, position, month } } }) => kind === 'borrow' && LINES.some(({ readings: other }) => JSON.stringify(other.now) === JSON.stringify(now) && other.at.kind === 'receive' && other.at.month === month && other.at.position === position - 1));
    expect(pairs.length).toBeGreaterThan(2);

    /** 番号の所の、月・取引・残高が、一覧と違うか。帳簿に付けられない順（前金を受け取る前の納品など）も、違うとみなす */
    const differs = ({ now, at, to }: FirstReadings, order: typeof MONTH_ORDER): boolean => {
      let run: Run;
      try {
        run = runInOrder({ ...now, developmentMonths: 1, delay: null }, order);
      } catch {
        return true;
      }
      return [at, to].some(({ position, month, kind, balances }) => {
        const record = run.records[position];
        if (record === undefined) return true;
        const { workInProgress, ...own } = record.state.balances;
        return JSON.stringify([record.month, record.kind, own, workInProgress]) !== JSON.stringify([month, kind, balances, 0]);
      });
    };
    expect(LINES.filter(({ readings }) => differs(readings, MONTH_ORDER))).toEqual([]);
    // 「開発を進める」は、開発が 1 か月の会社では起きない。遅れた入金は、遅れの無い会社では起きない
    const kinds = MONTH_ORDER.filter((kind) => kind !== 'work' && kind !== 'receive-late');
    const swapped = kinds.slice(1).map((kind, i) => {
      const order = [...kinds];
      order.splice(i, 2, kind, kinds[i]!);
      return [`${kinds[i]!} と ${kind}`, LINES.filter(({ readings }) => differs(readings, order)).length] as const;
    });
    expect(swapped).toHaveLength(6);
    expect(swapped.filter(([, count]) => count < 5)).toEqual([]);
  });

  it('実験、範囲の端、同じ月の 2 回の不足、位置、見え方が、ひととおり入っている', () => {
    const all = LINES.map(({ readings }) => readings);
    const seen = (pick: (readings: FirstReadings) => unknown): Set<unknown> => new Set(all.map(pick));
    expect(new Set(LINES.map(({ text }) => text)).size).toBe(LINES.length);
    const has = (name: string, set: Set<unknown>, wanted: readonly unknown[]): void => expect([name, wanted.filter((each) => !set.has(each))]).toEqual([name, []]);

    // v1.0.0 にあった 7 つの実験と、そのときの範囲だけを見る。後から足した分は、後の版の一覧で見る
    const find = (id: string | null): FirstReadings['now'] | null => {
      const found = EXPERIMENTS.find((each) => each.id === id);
      if (!found) return null;
      const { developmentMonths: _, delay: __, ...conditions } = found.conditions;
      return conditions;
    };
    const first = EXPERIMENTS.filter(({ id }) => ['flat-1', 'growing-1', 'limit-1', 'early-receipt-1', 'advance-1', 'late-payment-1', 'loan-1'].includes(id));
    expect(first).toHaveLength(7);
    has('実験と「前」', seen(({ now, was }) => JSON.stringify([now, was])), first.map(({ id, before }) => JSON.stringify([find(id), find(before)])));
    const { loan, delay: _, developmentMonths: __, ...ranges } = CONDITION_RANGES;
    for (const [key, { min, max }] of Object.entries(ranges)) for (const who of ['now', 'was'] as const) has(`${who} の ${key} の端`, seen((readings) => readings[who]?.[key as keyof typeof ranges]), [min, max]);
    for (const [key, { min, max }] of Object.entries(loan)) has(`借入の ${key} の端`, seen(({ now }) => now.loan?.[key as keyof typeof loan]), [min, max]);
    has('入金の時期', seen(({ now }) => now.receiptLag), [0, 1, 2]);
    has('1 きざみの値', seen(({ now }) => (now.capital / 10_000) % 10 !== 0 && (now.growth / 10_000) % 10 !== 0 && now.costRate % 5 !== 0), [true]);
    has('「前」', seen(({ was, isComparing }) => (was === null ? '無い' : isComparing ? '比べている' : '比べていない')), ['無い', '比べている', '比べていない']);
    has('「前」が不足で止まった所', seen(({ before }) => before?.stopped), [true, false]);

    has('いる所', seen(({ at: { kind, payment } }) => [kind, payment].join(' ')), ['start ', 'shortage pay-cost', 'shortage repay', 'top-up pay-cost', 'top-up repay', 'repay ', 'order ', 'advance ', 'deliver ', 'receive ', 'borrow ', 'pay-cost ']);
    has('着いたばかりの不足と、足した後に戻った不足', seen(({ at, to }) => at.kind === 'shortage' && (at.position === to.position ? '着いたばかり' : '戻った')), ['着いたばかり', '戻った']);
    has('月', seen(({ at }) => at.month), [0, 1, 36]);
    // 元手 0・原価 95%・1 か月目に 1 万円を借りて 2 か月目に返す会社の、2 か月目の、2 つの足した元手（AD-22）。
    // 1 か月目は、受注・納品・借入・不足・足した元手・支払いで、1〜6 番。2 か月目は、受注・納品・不足・足した元手・支払い・不足・足した元手・返済で、7〜14 番
    const twice = all.filter(({ now, at }) => now.capital === 0 && now.costRate === 95 && now.loan?.amount === 10_000 && now.loan.repayMonth === 2 && at.month === 2 && at.kind === 'top-up');
    expect(twice.map(({ at: { position, payment } }) => [position, payment])).toEqual([
      [10, 'pay-cost'],
      [13, 'repay'],
    ]);

    has('見え方と単位の、すべての組', seen(({ view: { figure, tab, span, isAhead }, unit }) => [figure, tab, span, isAhead, unit].join()), LOOKS);
  });
});

describe('v1.1.0 で足した、開発が長い会社の一覧（SHR-01・04、TST-05、設計書 6.12）', () => {
  it('すべて版 2 で、開ける。読み出しが完全に同じで、書き直しても同じ文字になる。止まって開き、Reset で始まりに戻る', () => {
    expect(longHead).toMatch(/^# (arm64|x64)（Node\.js v/);
    expect(LONG).toHaveLength(LONG_COUNT);
    expect(new Set(LONG.map(({ text }) => text)).size).toBe(LONG.length);
    for (const { text, readings } of LONG) {
      expect([text.startsWith('v=2&'), Math.max(readings.now.developmentMonths, readings.was?.developmentMonths ?? 1) > 1], text).toEqual([true, true]);
      opens(text, readings, (shared) => asSecond(readingsOf(shared)));
    }
  });

  it('月の終わりの現金と、不足の額と、足した元手は、エンジンとは別に書いた計算とも合う（TST-03、BIZ-08〜12）', () => {
    expect(Object.entries(matchesNaive(LONG)).filter(([, each]) => each < 15)).toEqual([]);
  });

  it('1 か月の順の、「開発を進める」を入れたどの隣どうしが入れ替わっても、一覧の読み出しと違う行が出る（BIZ-01）', () => {
    const differs = ({ now, at, to }: SecondReadings, order: typeof MONTH_ORDER): boolean => {
      let run: Run;
      try {
        run = runInOrder({ ...now, delay: null }, order);
      } catch {
        return true;
      }
      return [at, to].some(({ position, month, kind, balances }) => {
        const record = run.records[position];
        return record === undefined || JSON.stringify([record.month, record.kind, record.state.balances]) !== JSON.stringify([month, kind, balances]);
      });
    };
    const all = LONG.map(({ readings }) => readings);
    expect(all.filter((readings) => differs(readings, MONTH_ORDER))).toEqual([]);
    // 遅れた入金は、遅れの無い会社では起きない
    const kinds = MONTH_ORDER.filter((kind) => kind !== 'receive-late');
    const swapped = kinds.slice(1).map((kind, i) => {
      const order = [...kinds];
      order.splice(i, 2, kind, kinds[i]!);
      return [`${kinds[i]!} と ${kind}`, all.filter((readings) => differs(readings, order)).length] as const;
    });
    expect(swapped).toHaveLength(7);
    expect(swapped.filter(([, count]) => count < 5)).toEqual([]);
  });

  it('足した実験、開発の月数、範囲の端、足りなくなり方、位置、見え方が、ひととおり入っている', () => {
    const all = LONG.map(({ readings }) => readings);
    const seen = (pick: (readings: SecondReadings) => unknown): Set<unknown> => new Set(all.map(pick));
    const has = (name: string, set: Set<unknown>, wanted: readonly unknown[]): void => expect([name, wanted.filter((each) => !set.has(each))]).toEqual([name, []]);
    const find = (id: string | null): SecondReadings['now'] | null => {
      const found = EXPERIMENTS.find((each) => each.id === id);
      if (!found) return null;
      const { delay: _, ...conditions } = found.conditions;
      return conditions;
    };
    const added = EXPERIMENTS.filter(({ id }) => id === 'long-1' || id === 'long-advance-1');
    expect(added).toHaveLength(2);
    has('実験と「前」', seen(({ now, was }) => JSON.stringify([now, was])), added.map(({ id, before }) => JSON.stringify([find(id), find(before)])));
    const months = [1, 2, 3, 4, 5, 6];
    expect([CONDITION_RANGES.developmentMonths.min, CONDITION_RANGES.developmentMonths.max]).toEqual([months[0], months.at(-1)]);
    has('開発の月数', seen(({ now }) => now.developmentMonths), months);
    has('「前」の開発の月数', seen(({ was }) => was?.developmentMonths), months);
    has('「前」だけが長い組、いまだけが長い組、どちらも長い組、「前」が無いもの', seen(({ now, was }) => [now.developmentMonths > 1, was === null ? null : was.developmentMonths > 1].join()), ['false,true', 'true,false', 'true,true', 'true,']);
    has('「前」', seen(({ was, isComparing }) => (was === null ? '無い' : isComparing ? '比べている' : '比べていない')), ['無い', '比べている', '比べていない']);
    const { loan, delay: _, developmentMonths: __, ...ranges } = CONDITION_RANGES;
    for (const [key, { min, max }] of Object.entries(ranges)) for (const who of ['now', 'was'] as const) has(`${who} の ${key} の端`, seen((readings) => readings[who]?.[key as keyof typeof ranges]), [min, max]);
    for (const [key, { min, max }] of Object.entries(loan)) has(`借入の ${key} の端`, seen(({ now }) => now.loan?.[key as keyof typeof loan]), [min, max]);
    has('入金の時期', seen(({ now }) => now.receiptLag), [0, 1, 2]);

    has('いる所', seen(({ at: { kind, payment } }) => [kind, payment].join(' ')), ['start ', 'order ', 'advance ', 'work ', 'deliver ', 'receive ', 'borrow ', 'pay-cost ', 'repay ', 'shortage pay-cost', 'shortage repay', 'top-up pay-cost', 'top-up repay']);
    has('月', seen(({ at }) => at.month), [0, 1, 36]);
    // 初めの納品より前の不足。利益は 0 で、「黒字のまま」とは書かない所（UI-04）
    expect(all.filter(({ now, at }) => at.kind === 'shortage' && at.month < now.developmentMonths && at.balances.sales === 0 && at.balances.workInProgress > 0).length).toBeGreaterThan(2);
    // 36 か月より後に納品する注文を受けた所
    expect(new Set(all.filter(({ now, at }) => at.kind === 'order' && at.month + now.developmentMonths - 1 > 36).map(({ now }) => now.developmentMonths)).size).toBeGreaterThan(3);
    // 割り切れない原価。納品の前の作りかけに、月ごとの端数の切り捨てが見える（BIZ-09）
    expect(all.some(({ now, at }) => now.developmentMonths === 3 && at.balances.workInProgress % 10_000 !== 0)).toBe(true);
    // 同じ月に、原価の支払いと返済の 2 回とも不足: 2 つの足した所と、2 つ目を足した後に、その不足へ戻った所（AD-22）
    const twice = (kind: string, payment: string, isBack: boolean): Set<string> => new Set(all.filter(({ now, at, to }) => now.loan?.repayMonth === at.month && at.kind === kind && at.payment === payment && at.position < to.position === isBack).map(({ now, at }) => JSON.stringify([now, at.month])));
    const [paid, repaid, back] = [new Set([...twice('top-up', 'pay-cost', false), ...twice('top-up', 'pay-cost', true)]), twice('top-up', 'repay', false), twice('shortage', 'repay', true)];
    expect([...repaid].filter((each) => paid.has(each) && back.has(each)).length).toBeGreaterThan(1);
    has('見え方と単位の、すべての組', seen(({ view: { figure, tab, span, isAhead }, unit }) => [figure, tab, span, isAhead, unit].join()), LOOKS);
  });
});

describe('v1.3.0 で足した、代金が遅れる会社の一覧（SHR-01・05、TST-05、設計書 8.12）', () => {
  const all = LATE.map(({ readings }) => readings);
  const isLate = ({ now, was }: Readings): boolean => now.delay !== null || (was !== null && was.delay !== null);

  it('すべて版 3 で、開ける。読み出しが完全に同じで、書き直しても同じ文字になる。止まって開き、Reset で始まりに戻る', () => {
    expect(lateHead).toMatch(/^# (arm64|x64)（Node\.js v/);
    expect(LATE).toHaveLength(LATE_COUNT);
    expect(new Set(LATE.map(({ text }) => text)).size).toBe(LATE.length);
    for (const { text, readings } of LATE) {
      expect([text.startsWith('v=3&'), isLate(readings)], text).toEqual([true, true]);
      opens(text, readings, readingsOf);
    }
  });

  it('月の終わりの現金と、不足の額と、足した元手は、エンジンとは別に書いた計算とも合う（TST-03、BIZ-13〜16）', () => {
    expect(Object.entries(matchesNaive(LATE)).filter(([, each]) => each < 15)).toEqual([]);
  });

  it('1 か月の順の、「遅れた入金」を入れたどの隣どうしが入れ替わっても、一覧の読み出しと違う行が出る（BIZ-01・15）', () => {
    const differs = ({ now, at, to }: Readings, order: typeof MONTH_ORDER): boolean => {
      let run: Run;
      try {
        run = runInOrder(now, order);
      } catch {
        return true;
      }
      return [at, to].some(({ position, month, kind, balances }) => {
        const record = run.records[position];
        return record === undefined || JSON.stringify([record.month, record.kind, record.state.balances]) !== JSON.stringify([month, kind, balances]);
      });
    };
    expect(all.filter((readings) => differs(readings, MONTH_ORDER))).toEqual([]);
    const swapped = MONTH_ORDER.slice(1).map((kind, i) => {
      const order = [...MONTH_ORDER];
      order.splice(i, 2, kind, MONTH_ORDER[i]!);
      return [`${MONTH_ORDER[i]!} と ${kind}`, all.filter((readings) => differs(readings, order)).length] as const;
    });
    expect(swapped).toHaveLength(8);
    expect(swapped.filter(([, count]) => count < 5)).toEqual([]);
  });

  it('足した実験、遅れる代金と月数、ほかの条件との組、足りなくなり方、位置、見え方が、ひととおり入っている', () => {
    const seen = (pick: (readings: Readings) => unknown): Set<unknown> => new Set(all.map(pick));
    const has = (name: string, set: Set<unknown>, wanted: readonly unknown[]): void => expect([name, wanted.filter((each) => !set.has(each))]).toEqual([name, []]);
    const find = (id: string | null): Readings['now'] | null => EXPERIMENTS.find((each) => each.id === id)?.conditions ?? null;
    const added = EXPERIMENTS.filter(({ id }) => id === 'delay-first-1' || id === 'delay-sixth-1');
    expect(added).toHaveLength(2);
    has('実験と「前」', seen(({ now, was }) => JSON.stringify([now, was])), added.map(({ id, before }) => JSON.stringify([find(id), find(before)])));
    const { deal, months } = CONDITION_RANGES.delay;
    expect([deal.min, deal.max, months.min, months.max]).toEqual([1, 12, 1, 3]);
    has('遅れる代金', seen(({ now }) => now.delay?.deal), Array.from({ length: 12 }, (_, i) => i + 1));
    has('遅れの月数', seen(({ now }) => now.delay?.months), [1, 2, 3]);
    has('「前」だけが遅れる組、いまだけが遅れる組、どちらも遅れる組、「前」が無いもの', seen(({ now, was }) => [now.delay !== null, was === null ? null : was.delay !== null].join()), ['false,true', 'true,false', 'true,true', 'true,']);
    has('どちらも遅れる組の違い', seen(({ now, was }) => now.delay && was?.delay && [now.delay.deal === was.delay.deal, now.delay.months === was.delay.months].join()), ['true,false', 'false,true', 'true,true', 'false,false']);
    has('前金・借入・長い開発との組', seen(({ now }) => now.delay && [now.advanceRate > 0, now.loan !== null, now.developmentMonths > 1].join()), ['true,false,false', 'false,true,false', 'false,false,true', 'true,false,true', 'true,true,true']);
    has('「前」', seen(({ was, isComparing }) => (was === null ? '無い' : isComparing ? '比べている' : '比べていない')), ['無い', '比べている', '比べていない']);
    const { loan, delay: _, ...ranges } = CONDITION_RANGES;
    for (const [key, { min, max }] of Object.entries(ranges)) for (const who of ['now', 'was'] as const) has(`${who} の ${key} の端`, seen((readings) => readings[who]?.[key as keyof typeof ranges]), [min, max]);
    for (const key of ['amount', 'repayMonth'] as const) has(`借入の ${key} の端`, seen(({ now }) => now.loan?.[key]), [loan[key].min, loan[key].max]);
    has('入金の時期', seen(({ now }) => now.delay && now.receiptLag), [0, 1, 2]);

    has('いる所', seen(({ at: { kind, payment } }) => [kind, payment].join(' ')), ['start ', 'order ', 'advance ', 'work ', 'deliver ', 'receive-late ', 'receive ', 'late ', 'borrow ', 'pay-cost ', 'repay ', 'shortage pay-cost', 'shortage repay', 'top-up pay-cost', 'top-up repay']);
    has('月', seen(({ at }) => at.month), [0, 1, 36]);
    // 遅れの残る間の不足と、そこで足した所。入るはずだった月から、入る月の前まで
    const isWaiting = ({ now: { delay, developmentMonths, receiptLag }, at }: Readings): boolean => {
      if (delay === null) return false;
      const due = delay.deal + developmentMonths - 1 + receiptLag;
      return at.month >= due && at.month < due + delay.months;
    };
    for (const kind of ['shortage', 'top-up'] as const) expect(new Set(all.filter((each) => each.at.kind === kind && isWaiting(each)).map(({ now }) => JSON.stringify(now))).size, kind).toBeGreaterThan(5);
    // 同じ月に、遅れた入金と、予定どおりの入金がある所（BIZ-15）
    const twice = all.filter(({ now, at }) => at.kind === 'receive-late' && all.some((other) => JSON.stringify(other.now) === JSON.stringify(now) && other.at.kind === 'receive' && other.at.month === at.month && other.at.position === at.position + 1));
    expect(twice.length).toBeGreaterThan(5);
    has('見え方と単位の、すべての組', seen(({ view: { figure, tab, span, isAhead }, unit }) => [figure, tab, span, isAhead, unit].join()), LOOKS);
  });
});
