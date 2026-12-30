import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES, type Conditions, type Run } from '../src/engine';
import { MONTH_ORDER, runInOrder } from '../src/engine/run';
import { EXPERIMENTS } from '../src/samples';
import { decodeShare, encodeShare, type Shared } from '../src/share/url';
import { FIGURES, SPANS, TABS } from '../src/share/view';
import { createPlayer, openShared, reset } from '../src/ui/model/player';
import { naive } from './naive';
import { asFirst, type FirstReadings, readingsOf } from './readings';

// 公開した共有 URL を、どの CPU でも、後の版でも、同じ状態で開く（TST-05、SHR-01。設計書 5.15 の「共有 URL の一覧」）。
// 一覧は scripts/write-urls.mjs が作る。タグを付けた後は書き直さない。ここが通らなくなったら、公開した URL も、同じ画面で開けなくなっている。

/** 1 行: `#` の後ろの文字と、一覧を作ったときの読み出し */
interface Line {
  readonly text: string;
  readonly readings: FirstReadings;
}
const [head = '', ...rows] = readFileSync(fileURLToPath(new URL('urls/v1.0.0.txt', import.meta.url)), 'utf8').trimEnd().split('\n');
const LINES = rows.map((row): Line => {
  const [text = '', readings = ''] = row.split('\t');
  return { text, readings: JSON.parse(readings) as FirstReadings };
});
const read = (text: string): Shared => {
  const result = decodeShare(text);
  if (!result.ok) throw new Error(`${result.problem}: ${text}`);
  return result.shared;
};

describe('公開した共有 URL の一覧（SHR-01・SHR-03、TST-05）', () => {
  it('すべて開ける。読み出しが完全に同じで、書き直しても同じ文字になる。止まって開き、Reset で始まりに戻る', () => {
    expect(head).toMatch(/^# (arm64|x64)（Node\.js v/);
    expect(LINES).toHaveLength(167);
    for (const { text, readings } of LINES) {
      const shared = read(text);
      expect(asFirst(readingsOf(shared)), text).toStrictEqual(readings);
      const player = openShared(createPlayer(), shared);
      expect([encodeShare({ ...player, view: shared.view }), player.isRunning], text).toEqual([text, false]);
      const { run, before, position, reached } = reset(player).session;
      expect([run === shared.session.run, before === shared.session.before, position, reached], text).toEqual([true, true, 0, 0]);
    }
  });

  it('一覧の、月の終わりの現金と、不足の額と、足した元手は、エンジンとは別に書いた計算とも合う（TST-03）', () => {
    const count = { 月の終わり: 0, 不足: 0, 前: 0 };
    const total = (shortages: readonly { readonly short: number }[]): number => shortages.reduce((sum, { short }) => sum + short, 0);
    for (const { text, readings: { was, at, to, before } } of LINES) {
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
    // 調べる所が無くなって、素通りしていないか
    expect(Object.entries(count).filter(([, each]) => each < 15)).toEqual([]);
  });

  it('借入と、同じ月の入金を、続けて指す行がある。1 か月の順のどの隣どうしが入れ替わっても、一覧の読み出しと違う行が出る（BIZ-01、AD-22）', () => {
    const pairs = LINES.filter(({ readings: { now, at: { kind, position, month } } }) => kind === 'borrow' && LINES.some(({ readings: other }) => JSON.stringify(other.now) === JSON.stringify(now) && other.at.kind === 'receive' && other.at.month === month && other.at.position === position - 1));
    expect(pairs.length).toBeGreaterThan(2);

    /** 番号の所の、月・取引・残高が、一覧と違うか。帳簿に付けられない順（前金を受け取る前の納品など）も、違うとみなす */
    const differs = ({ now, at, to }: FirstReadings, order: typeof MONTH_ORDER): boolean => {
      let run: Run;
      try {
        run = runInOrder({ ...now, developmentMonths: 1 }, order);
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
    // 「開発を進める」は、開発が 1 か月の会社では起きない
    const kinds = MONTH_ORDER.filter((kind) => kind !== 'work');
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
    const find = (id: string | null): Omit<Conditions, 'developmentMonths'> | null => {
      const found = EXPERIMENTS.find((each) => each.id === id);
      if (!found) return null;
      const { developmentMonths: _, ...conditions } = found.conditions;
      return conditions;
    };
    const first = EXPERIMENTS.filter(({ id }) => ['flat-1', 'growing-1', 'limit-1', 'early-receipt-1', 'advance-1', 'late-payment-1', 'loan-1'].includes(id));
    expect(first).toHaveLength(7);
    has('実験と「前」', seen(({ now, was }) => JSON.stringify([now, was])), first.map(({ id, before }) => JSON.stringify([find(id), find(before)])));
    const { loan, developmentMonths: _, ...ranges } = CONDITION_RANGES;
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

    has('見え方と単位の、すべての組', seen(({ view: { figure, tab, span, isAhead }, unit }) => [figure, tab, span, isAhead, unit].join()), FIGURES.flatMap((figure) => TABS.flatMap((tab) => SPANS.flatMap((span) => [true, false].flatMap((isAhead) => ['transaction', 'month'].map((unit) => [figure, tab, span, isAhead, unit].join()))))));
  });
});
