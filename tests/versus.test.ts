import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, matchAt, monthEndsOf, openSession, placesOf, type Run, type Session, type State } from '../src/engine';
import { differencesOf } from '../src/explain';
import { EXPERIMENTS, type ExperimentId } from '../src/samples';
import { FIRST_VIEW, type View } from '../src/share/view';
import { TEXTS } from '../src/text';
import { gazeAt } from '../src/ui/model/gaze';
import { DIAMOND, type GapFigure, gapFigure, RING } from '../src/ui/model/gap';
import { sessionOf } from '../src/ui/model/player';
import { widthOf } from '../src/ui/model/scale';
import { matchedRecord, versusAt, writtenDifference, writtenDivergence } from '../src/ui/model/versus';
import { company, ENDS, endsWith, MAN, profitOf } from './helpers';
import { naive } from './naive';

const TEXT = TEXTS.ja;

// 「比べる」の値と図、「眺める」の動き（UI-02・05・08・11・14、CMP-03〜06、EXP-05、設計書 5.6・5.9・5.11・6.8）

const SIZE = { width: 720, height: 560, fontSize: 12, isSmall: false };
const FLAT = company();
const GROWING = company({ growth: 30 * MAN });
/** 「開発が長い会社」と「長い開発で前金をもらう」。画面に出すまでは、条件を直に書く */
const [LONG, LONG_ADVANCE] = [company({ developmentMonths: 4 }), company({ developmentMonths: 4, advanceRate: 30 })];
const conditionsOf = (id: ExperimentId): Conditions => EXPERIMENTS.find((each) => each.id === id)!.conditions;
const at = (after: Conditions, before: Conditions | null, position: number, reached = position): Session => openSession(after, before, { position, reached });
const draw = (session: Session, view: Partial<View> = {}, size = SIZE): GapFigure => gapFigure(session, session.before, { ...FIRST_VIEW, ...view }, size, TEXT);
const positionOf = ({ records }: Run, month: number, kind: string): number => {
  const found = records.findIndex((record) => record.month === month && record.kind === kind);
  if (found < 0) throw new Error(`記録がない: ${month} ${kind}`);
  return found;
};
const equityOf = ({ balances }: State): number => balances.capital + profitOf(balances);
function yenOf({ ticks }: GapFigure): (y: number) => number {
  const [a, b] = [ticks[0]!, ticks.at(-1)!];
  return (y) => a.value + ((y - a.y) / (b.y - a.y)) * (b.value - a.value);
}
/** 横の位置から、場所（1 か月 = 24）へ */
const placeAt = ({ box }: GapFigure, span: number) => (x: number): number => ((x - box.left) / (box.right - box.left)) * span * 24;

describe('違う条件（CMP-06）', () => {
  it('同じ条件なら空。借入は、額と 2 つの月のどれが違っても、1 つと数える', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };
    expect([differencesOf(FLAT, FLAT), differencesOf(company({ loan }), company({ loan: { ...loan } }))]).toEqual([[], []]);
    for (const other of [null, { ...loan, amount: 90 * MAN }, { ...loan, borrowMonth: 4 }, { ...loan, repayMonth: 13 }, { amount: MAN, borrowMonth: 1, repayMonth: 2 }]) {
      expect(differencesOf(company({ loan }), company({ loan: other }))).toEqual([{ key: 'loan', before: loan, after: other }]);
      expect(differencesOf(company({ loan: other }), company({ loan }))).toEqual([{ key: 'loan', before: other, after: loan }]);
    }
  });

  it('遅れる代金は、注文と月数の両方が違っても、1 つと数える（CMP-06、設計書 8.6）', () => {
    const delay = { deal: 1, months: 1 };
    expect(differencesOf(company({ delay }), company({ delay: { ...delay } }))).toEqual([]);
    for (const other of [null, { ...delay, deal: 2 }, { ...delay, months: 3 }, { deal: 12, months: 2 }]) {
      expect(differencesOf(company({ delay }), company({ delay: other }))).toEqual([{ key: 'delay', before: delay, after: other }]);
      expect(differencesOf(company({ delay: other }), company({ delay }))).toEqual([{ key: 'delay', before: other, after: delay }]);
    }
    const all = [differencesOf(FLAT, company({ delay })), differencesOf(company({ delay }), company({ delay: { deal: 6, months: 2 } }))].map(([each]) => [TEXTS.ja, TEXTS.en].map((text) => writtenDifference(each!, text)));
    expect(all).toEqual([
      ['遅れる代金 無し → 1 か月目（1 か月遅れ）', 'Late receipt None → month 1 (1 month late)'],
      ['遅れる代金 1 か月目（1 か月遅れ） → 6 か月目（2 か月遅れ）', 'Late receipt month 1 (1 month late) → month 6 (2 months late)'],
    ]);
  });

  it('9 つのどれが違っても出る。順は、いつも同じ', () => {
    const changes: Partial<Conditions> = { capital: 0, growth: 30 * MAN, costRate: 95, receiptLag: 1, paymentLag: 1, advanceRate: 30, developmentMonths: 4, delay: { deal: 3, months: 2 }, loan: { amount: 80 * MAN, borrowMonth: 2, repayMonth: 5 } };
    for (const [key, value] of Object.entries(changes)) expect(differencesOf(FLAT, company({ [key]: value })).map((each) => each.key)).toEqual([key]);
    const all = differencesOf(FLAT, company(changes));
    expect(all.map((each) => writtenDifference(each, TEXT))).toEqual(['伸び（月） 0 → 30', '初めの元手 200 → 0', '原価の割合 80% → 95%', '前金 0% → 30%', '入金 翌々月末 → 翌月末', '支払い 当月末 → 翌月末', '開発 1 か月 → 4 か月', '遅れる代金 無し → 3 か月目（2 か月遅れ）', '借入 無し → 80（2 か月目に借り、5 か月目に返す）']);
  });
});

/** 「前」と「後」の組。実験の 5 つ、範囲の端、両方が不足するもの、同じ条件、開発の月数が違うもの */
const PAIRS: readonly (readonly [Conditions, Conditions])[] = [
  ...EXPERIMENTS.flatMap(({ id, before }) => (before === null ? [] : [[conditionsOf(before), conditionsOf(id)] as const])),
  ...Array.from({ length: 40 }, (_, index) => [ENDS[(index * 131) % ENDS.length]!, ENDS[(index * 59 + 17) % ENDS.length]!] as const),
  [GROWING, GROWING],
  [GROWING, FLAT],
  [GROWING, company({ growth: 30 * MAN, costRate: 81 })],
  [FLAT, LONG],
  [LONG, FLAT],
  [LONG, LONG_ADVANCE],
  ...[2, 3, 4, 5, 6].flatMap((months) => [months, months * 31].map((index) => [endsWith((months % 6) + 1)[(index * 131) % ENDS.length]!, endsWith(months)[(index * 59 + 17) % ENDS.length]!] as const)),
];

describe('「比べる」の欄の値（UI-05、CMP-03〜05）', () => {
  it('すべての組の、すべての記録で、同じ所の 4 つの額が、その 2 つの記録の値と合う。「前」が止まった知らせは、初めの不足の場所を過ぎてから', () => {
    for (const [before, after] of PAIRS) {
      const session = openSession(after, before);
      const [mine, theirs] = [session.run, createRun(before)];
      const [places, theirPlaces] = [placesOf(mine), placesOf(theirs)];
      const stop = theirs.firstShortage === null ? Infinity : theirPlaces[theirs.firstShortage]!;
      mine.records.forEach(({ state }, position) => {
        const right = places[position + 1] ?? Infinity; // いまの帯の右の端
        const found = theirs.records[theirPlaces.filter((place) => place < Math.min(right, stop)).length - 1]!;
        const values = versusAt({ ...session, position }, theirs);
        expect(values.rows).toEqual({
          cash: { before: found.state.balances.cash, after: state.balances.cash },
          profit: { before: profitOf(found.state.balances), after: profitOf(state.balances) },
          receivable: { before: found.state.balances.receivable, after: state.balances.receivable },
          workInProgress: { before: found.state.balances.workInProgress, after: state.balances.workInProgress },
        });
        const stopped = stop < right ? theirs.records[theirs.firstShortage!]! : null;
        expect(values.stoppedAt).toEqual(stopped && { month: stopped.month, payment: stopped.shortage!.payment });
        expect(matchedRecord({ ...session, position }, theirs)).toBe(theirs.records[matchAt(mine, position, theirs).position]);
      });
    }
  });

  it('36 か月の結果は、別に書いた計算と同じ。いまの所によらない（TST-03）', () => {
    for (const [before, after] of PAIRS) {
      const session = openSession(after, before);
      const { endings, limits, isCut } = versusAt(session, session.before!);
      for (const [conditions, ending, limit] of [[before, endings.before, limits.before], [after, endings.after, limits.after]] as const) {
        const { shortages, monthEndCash } = naive(conditions);
        if (shortages.length > 0) expect(ending).toMatchObject({ kind: 'short', ...shortages[0]! });
        else expect(ending).toMatchObject({ kind: 'enough', lowest: Math.min(...monthEndCash) });
        const isEnough = (growth: number): boolean => naive({ ...conditions, growth: growth * MAN }).shortages.length === 0;
        if (limit.kind === 'limit') expect([isEnough(limit.growth / MAN), isEnough(limit.growth / MAN + 1)]).toEqual([true, false]);
        else expect(isEnough(limit.kind === 'none-in-range' ? 50 : 0)).toBe(limit.kind === 'none-in-range');
      }
      expect(isCut).toBe(naive(before).shortages.length + naive(after).shortages.length > 0);
      const last = session.run.records.length - 1;
      expect(versusAt({ ...session, position: last }, session.before!)).toMatchObject({ endings, limits, isCut });
    }
  });

  it('EXP-03 の、「伸びる会社」の分かれ目: 利益は 2 か月目の納品（前 40、後 46）、現金は 2 か月目の原価の支払い（前 40、後 16）', () => {
    const { divergences } = versusAt(openSession(GROWING, FLAT), createRun(FLAT));
    expect([writtenDivergence(divergences.profit!, TEXT), writtenDivergence(divergences.cash!, TEXT)]).toEqual(['2 か月目の納品（前 40、後 46）', '2 か月目の原価の支払い（前 40、後 16）']);
    const same = versusAt(openSession(GROWING, GROWING), createRun(GROWING));
    expect([same.divergences, same.isCut]).toEqual([{ profit: null, cash: null }, true]);
  });
});

describe('月末の現金の入れ替わりの 1 行（EXP-05、設計書 6.6・6.8）', () => {
  /** 「比べる」の欄に出す文。出さなければ `null` */
  const said = (before: Conditions, after: Conditions, { versus: t } = TEXT): string | null => {
    const { crossing, isCut } = versusAt(openSession(after, before), createRun(before));
    return crossing === null ? null : crossing === 'none' ? t.noCrossing(isCut) : t.crossing(crossing.month, crossing.since, crossing.first, String(crossing.before / MAN), String(crossing.after / MAN));
  };

  it('横ばいの会社と、開発が長い会社: 初めは長いほうが多く、4 か月目に逆になる。「前」と「後」を入れ替えると、そのとおりに書く', () => {
    expect([said(FLAT, LONG), said(LONG, FLAT)]).toEqual(['月末の現金は、初めは「後」が多く、4 か月目に逆になる（前 80、後 0）。', '月末の現金は、初めは「前」が多く、4 か月目に逆になる（前 0、後 80）。']);
    expect(said(FLAT, LONG, TEXTS.en)).toBe('At month end, “after” has more cash at first, but it is the other way round in month 4 (before 80, after 0).');
  });

  it('1 か月目が同じ額なら、初めて差が付いた月を書く。後でまた同じ額になることがあるので、「2 か月目からは」とは書かない（2C-02）', () => {
    const [late, long] = [company({ paymentLag: 1 }), company({ paymentLag: 1, developmentMonths: 4 })];
    expect([late, long].map((each) => monthEndsOf(createRun(each)).slice(0, 4).map(({ cash }) => cash / MAN))).toEqual([[200, 120, 140, 160], [200, 180, 140, 80]]); // 3 か月目は、また同じ額
    expect(said(late, long)).toBe('月末の現金は、初めて差が付いた 2 か月目は「後」が多く、4 か月目に逆になる（前 160、後 80）。');
    expect(said(late, long, TEXTS.en)).toBe('At month end, “after” has more cash in month 2, when the two first differ, but it is the other way round in month 4 (before 160, after 80).');
  });

  it('ほかの条件も違えば、開発の短いほうが初めに多いこともある（2R-02）', () => {
    expect(said(FLAT, company({ capital: 130 * MAN, developmentMonths: 4 }))).toBe('月末の現金は、初めは「前」が多く、2 か月目に逆になる（前 40、後 70）。');
  });

  it('逆にならなければ、そう書く。どちらかが不足するなら、不足するまで。どちらも足りるなら、36 か月', () => {
    const enough = [company({ capital: 1000 * MAN, receiptLag: 0, paymentLag: 1 }), company({ capital: 1000 * MAN, receiptLag: 0, paymentLag: 1, developmentMonths: 4 })] as const; // 入金が先に来るので、短いほうが、初めから多い
    expect(enough.map((each) => naive(each).shortages.length)).toEqual([0, 0]);
    expect([said(...enough), said(...enough, TEXTS.en)]).toEqual(['月末の現金は、36 か月、逆にならない。', 'At month end, the one with more cash does not change in the 36 months.']);
    const poor = [company({ capital: 0 }), company({ capital: 0, developmentMonths: 4 })] as const; // 1 か月目に、どちらも不足する
    expect([said(...poor), said(...poor, TEXTS.en)]).toEqual(['月末の現金は、どちらかが不足するまで、逆にならない。', 'At month end, the one with more cash does not change before one of them runs short.']);
  });

  it('開発の月数が同じ 2 つでは、ほかの条件が違っても、出さない。いまの所によらず、同じ文になる', () => {
    for (const [before, after] of PAIRS) {
      const session = openSession(after, before);
      const theirs = createRun(before);
      const { crossing } = versusAt(session, theirs);
      expect(crossing === null).toBe(before.developmentMonths === after.developmentMonths);
      for (const position of [1, 9, session.run.records.length - 1]) expect(versusAt({ ...session, position }, theirs).crossing).toEqual(crossing);
    }
    expect([said(LONG, LONG_ADVANCE), said(LONG, LONG)]).toEqual([null, null]);
  });
});

describe('いまの取引の帯（CMP-03、AD-15、設計書 5.6）', () => {
  it('右の端は、いつも、比べる所（次の取引の場所）。細いときは、左へ広げる。取引の場所の縦の線は動かない', () => {
    let widened = 0;
    for (const [before, after] of PAIRS.slice(0, 20))
      for (const span of [6, 36] as const)
        for (const width of [975, 414, 247]) {
          const session = openSession(after, before);
          const places = placesOf(session.run);
          for (let position = 0; position < places.length; position += 1) {
            if (places[position]! >= span * 24) break;
            const figure = draw({ ...session, position, reached: position }, { span }, { ...SIZE, width });
            const xOf = (place: number): number => figure.box.left + ((figure.box.right - figure.box.left) * Math.min(place, span * 24)) / (span * 24);
            if (figure.months.at(-1)!.month > span) break; // いまの月が入らず、広がった
            const { at: line, from, to } = figure.now;
            expect(to).toBeCloseTo(xOf(places[position + 1] ?? 36 * 24), 6);
            expect(line).toBeCloseTo(xOf(places[position]!), 6);
            expect(from).toBeCloseTo(Math.min(line, to - 2), 6);
            if (from < line) widened += 1;
          }
        }
    expect(widened).toBeGreaterThan(100);
  });
});

describe('「前」の線（UI-05・08、CMP-03・05）', () => {
  it('着いた所の、次の取引の手前まで。その先は「先も見せる」の線で、初めの不足まで続く。値と場所は、「前」の記録のとおり。境でも切れない', () => {
    let steps = 0;
    for (const [before, after] of PAIRS) {
      const theirs = createRun(before);
      const [places, stop] = [placesOf(theirs), theirs.firstShortage ?? theirs.records.length];
      const session = openSession(after, before);
      const mine = placesOf(session.run);
      for (const reached of [0, 1, 5, 12, 40, mine.length - 1].filter((each) => each < mine.length)) {
        const figure = draw({ ...session, position: reached, reached }, { span: 36 });
        const [yen, place] = [yenOf(figure), placeAt(figure, 36)];
        const { lines, ahead } = figure.earlier!;
        const edge = mine[reached + 1] ?? 36 * 24;
        const end = theirs.firstShortage === null ? 36 * 24 : places[theirs.firstShortage]!;
        // 途切れずに続く
        const all = [...lines.cash, ...ahead.cash];
        expect(place(all[0]!.from)).toBeCloseTo(0, 6);
        for (const [index, level] of all.slice(1).entries()) expect(level.from).toBeCloseTo(all[index]!.to, 6);
        expect(place(all.at(-1)!.to)).toBeCloseTo(end, 6);
        expect(place(lines.cash.at(-1)!.to)).toBeCloseTo(Math.min(edge, end), 6);
        // 先の線は、着いた線の終わりの点から始まる。境でちょうど値が変わるときも、縦の線でつながる
        for (const part of ['cash', 'equity'] as const) {
          const [joint, ...rest] = ahead[part];
          expect(joint === undefined).toBe(end <= edge);
          if (joint === undefined) continue;
          const last = lines[part].at(-1)!;
          expect(joint).toEqual({ from: last.to, to: last.to, y: last.y });
          expect(rest.every(({ from, to }) => place(from) >= edge - 1e-6 && to > from)).toBe(true);
          if (Math.abs(rest[0]!.y - last.y) > 1) steps += 1;
        }
        // どの記録の値も、その場所に出る
        for (const [part, value] of [['cash', ({ balances }: State) => balances.cash], ['equity', equityOf]] as const)
          for (const [index, { state }] of theirs.records.slice(0, stop).entries()) {
            const middle = (places[index]! + Math.min(end, places[index + 1] ?? 36 * 24)) / 2;
            const level = [...lines[part], ...ahead[part]].find(({ from, to }) => place(from) <= middle && middle <= place(to))!;
            expect(Math.abs(yen(level.y) - value(state))).toBeLessThan(1);
          }
      }
    }
    expect(steps).toBeGreaterThan(20); // 境でちょうど値が変わる所も、調べている
  });

  it('「先も見せる」を切ると、先の「前」の線と、まだ着いていない「前」の不足は出ない。比べていなければ、何も無い', () => {
    const last = createRun(FLAT).records.length - 1;
    const figure = draw(at(FLAT, GROWING, 3), { isAhead: false });
    expect([figure.earlier!.ahead, figure.earlier!.ring]).toEqual([{ equity: [], cash: [] }, null]);
    expect(draw(at(FLAT, GROWING, 3)).earlier!.ring).not.toBeNull();
    const session = at(FLAT, GROWING, last);
    const alone = gapFigure(session, null, FIRST_VIEW, SIZE, TEXT);
    expect([alone.earlier, alone.splits, alone.labels.some(({ key }) => key === 'stopped')]).toEqual([null, [], false]);
  });

  it('縦軸に、「前」の初めの不足の手前までが入る。その先は入れない（5.6）。進めても、縦の目盛りと「前」の線の高さは動かない', () => {
    const rich = company({ capital: 1000 * MAN });
    const figure = draw(at(FLAT, rich, 0));
    const yen = yenOf(figure);
    expect(yen(figure.box.top)).toBeGreaterThan(1000 * MAN);
    const alone = gapFigure(at(FLAT, null, 0), null, FIRST_VIEW, SIZE, TEXT);
    expect(yenOf(alone)(alone.box.top)).toBeLessThan(500 * MAN);
    // 範囲の外の「前」も、縦軸に入らない
    const growing = createRun(conditionsOf('limit-1'));
    const inside = Math.max(...growing.records.filter(({ month }) => month <= 6).map(({ state }) => equityOf(state)));
    const narrow = draw(at(FLAT, growing.conditions, 0));
    expect(yenOf(narrow)(narrow.box.top)).toBeLessThan(inside * 1.15);
    // 「前」は 3 か月目で止まるので、足し続けた後の大きな額は、縦軸に入らない
    const broke = company({ capital: 0, growth: 50 * MAN, costRate: 95 });
    expect(draw(at(FLAT, broke, 0), { span: 36 }).ticks).toEqual(gapFigure(at(FLAT, null, 0), null, { ...FIRST_VIEW, span: 36 }, SIZE, TEXT).ticks);
    const { records } = createRun(GROWING);
    const whole = draw(at(GROWING, FLAT, records.length - 1), { span: 36 });
    for (let position = 0; position < records.length; position += 7) {
      const each = draw(at(GROWING, FLAT, position), { span: 36 });
      expect([each.ticks, each.zero, [...each.earlier!.lines.cash, ...each.earlier!.ahead.cash].at(-1)]).toEqual([whole.ticks, whole.zero, whole.earlier!.lines.cash.at(-1)]);
    }
  });
});

describe('「前」の不足と、分かれ目の印（UI-02・05、CMP-04・05）', () => {
  it('同じ支払いで両方が不足しても、2 つの印は重ならない。同じ条件でも、原価だけが 1% 違っても', () => {
    for (const after of [GROWING, company({ growth: 30 * MAN, costRate: 81 })]) {
      const run = createRun(after);
      const figure = draw(at(after, GROWING, run.firstShortage!));
      const [mark, ring] = [figure.shortages[0]!, figure.earlier!.ring!];
      expect(ring.x).toBeCloseTo(mark.x, 6);
      expect(Math.abs(ring.y - mark.y)).toBeGreaterThan(RING + mark.arm);
      expect(figure.labels.map(({ key }) => key)).toContain('stopped');
      expect(yenOf(figure)(ring.from)).toBeCloseTo(116 * MAN, 0); // 点線が、元の高さを指す
    }
  });

  it('ほかの印も字も無ければ、丸付きの ✕ は、止まった所の現金の高さに出る', () => {
    const run = createRun(FLAT);
    const figure = draw(at(FLAT, GROWING, run.records.length - 1));
    const { x, y, from } = figure.earlier!.ring!;
    expect([y, Math.round(yenOf(figure)(y)), Math.round(placeAt(figure, 36)(x))]).toEqual([from, 116 * MAN, 64]);
  });

  it('◇ は、移る先に着いたことがあれば出る。「前」だけにある取引（支払いを遅らせる）でも、移ってすぐに出る', () => {
    const { id, before } = EXPERIMENTS.find((each) => each.id === 'late-payment-1')!;
    const [late, growing] = [conditionsOf(id), conditionsOf(before!)];
    const { divergences } = versusAt(openSession(late, growing), createRun(growing));
    expect(divergences.cash).toMatchObject({ who: 'before', month: 1, kind: 'pay-cost', before: 120 * MAN, after: 200 * MAN });
    const { position } = divergences.cash!;
    expect(draw(at(late, growing, position - 1)).splits).toEqual([]);
    const figure = draw(at(late, growing, position));
    expect(figure.splits.map(({ what, y }) => [what, Math.round(yenOf(figure)(y))])).toEqual([['cash', 200 * MAN]]);
    expect(figure.splits[0]!.x).toBeGreaterThan(figure.now.from);
    expect(figure.splits[0]!.x).toBeLessThan(figure.now.to);
    expect(draw(at(late, growing, 0, position)).splits).toHaveLength(1); // 戻っても残る
  });

  it('「伸びる会社」の 2 つの ◇ は、それぞれの線の上にある。小さい図には出さない', () => {
    const run = createRun(GROWING);
    const session = at(GROWING, FLAT, positionOf(run, 3, 'shortage'));
    const figure = draw(session);
    const [yen, place] = [yenOf(figure), placeAt(figure, 6)];
    expect(figure.splits.map(({ what, x, y }) => [what, Math.round(place(x)), Math.round(yen(y)) / MAN])).toEqual([['profit', 33, 246], ['cash', 42, 16]]);
    const small = draw(session, {}, { width: 300, height: 120, fontSize: 10.5, isSmall: true });
    expect([small.splits, small.labels, small.earlier!.lines.cash.length > 0]).toEqual([[], [], true]);
  });

  /** 使う大きさ。終わりの 3 つは、小さい図 */
  const SIZES = [[975, 769], [637, 291], [414, 236], [342, 523], [348, 187], [247, 173], [282, 237], [250, 118], [250, 84], [250, 68]] as const;
  it.each(SIZES)('%d×%d の図の、どの記録でも、丸付きの ✕ は、字・✕・◇ と重ならず、図からはみ出さない。数の字は、◇ とも重ならない', (width, height) => {
    const isSmall = height < 120;
    const size = { width, height, fontSize: isSmall ? 10.5 : 12, isSmall };
    interface Area { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
    const around = (x: number, y: number, half: number): Area => ({ left: x - half, right: x + half, top: y - half, bottom: y + half });
    const hits = (a: Area, b: Area): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const [counts, crowded] = [{ rings: 0, moved: 0, notes: 0 }, [] as string[]];
    for (const [before, after] of [[GROWING, conditionsOf('early-receipt-1')], [GROWING, GROWING], [GROWING, company({ growth: 30 * MAN, costRate: 81 })], [GROWING, conditionsOf('late-payment-1')], [company({ capital: 0, growth: 50 * MAN, costRate: 95 }), FLAT], [company({ capital: 0, costRate: 95 }), company({ capital: 60 * MAN, growth: 50 * MAN, costRate: 95 })], [FLAT, GROWING], [company({ growth: 21 * MAN }), company({ growth: 22 * MAN })]] as const) {
      const session = openSession(after, before);
      const { records } = session.run;
      for (const reached of [null, records.length - 1])
        for (let position = 0; position < records.length; position += isSmall ? 3 : 1) {
          const figure = draw({ ...session, position, reached: reached ?? position }, {}, size);
          const texts = figure.labels.map(({ key, x, y, anchor, text }) => {
            const wide = widthOf(text, 12);
            return { key, left: anchor === 'end' ? x - wide : x, right: anchor === 'end' ? x : x + wide, top: y - 10, bottom: y + 3 };
          });
          const crosses = figure.shortages.map(({ x, y, arm }) => around(x, y, arm));
          const diamonds = figure.splits.map(({ x, y }) => around(x, y, DIAMOND));
          const where = `${position}/${reached} ${figure.labels.map(({ text }) => text).join('、')}`;
          const marks = [...crosses, ...diamonds];
          expect(texts.some((text, index) => marks.some((mark) => hits(text, mark)) || texts.slice(index + 1).some((other) => hits(text, other))), `字が重なる ${where}`).toBe(false);
          expect(texts.every(({ left, right, top, bottom }) => left >= 0 && right <= width && top >= 0 && bottom <= height), `字がはみ出す ${where}`).toBe(true);
          // 「前: ここで不足」は、いまの所の縦の線にも掛からない
          expect(texts.some((text) => text.key === 'stopped' && text.left < figure.now.at && figure.now.at < text.right), `縦の線に掛かる ${where}`).toBe(false);
          const ring = figure.earlier!.ring;
          if (ring === null) continue;
          const own = around(ring.x, ring.y, RING);
          counts.rings += 1;
          if (ring.y !== ring.from) counts.moved += 1;
          if (texts.some(({ key }) => key === 'stopped')) counts.notes += 1;
          const bars = figure.shortages.map(({ x, bar }) => ({ left: x - 2.5, right: x + 2.5, top: Math.min(bar.from, bar.to), bottom: Math.max(bar.from, bar.to) })); // 足りない額の棒
          if ([...marks, ...texts, ...bars].some((mark) => hits(own, mark))) crowded.push(where);
          expect([own.left >= 0, own.right <= width, own.top >= 0, own.bottom <= height], `丸がはみ出す ${where}`).toEqual([true, true, true, true]);
        }
    }
    expect(crowded).toEqual([]);
    expect([counts.rings > 100, counts.moved > 0, counts.notes > 0]).toEqual([true, true, height > 170 && width > 12 * 24]);
  });
});

describe('眺めるの順と回数（UI-07・11、設計書 5.11）', () => {
  /** 最後の実験が終わって、初めに戻るまで */
  const TURN = Array.from({ length: 200 }, (_, count) => gazeAt(count));
  const total = TURN.findIndex(({ id }, count) => count > 0 && id === 'flat-1' && TURN[count - 1]!.id !== 'flat-1');

  it('11 の実験が、選ぶ欄と同じ順に進み、初めに戻る。同じ回数なら、いつも同じ場面', () => {
    const round = TURN.slice(0, total);
    expect(new Set(round.map(({ id }) => id)).size).toBe(11); // UI-17・28
    expect(round.map(({ id }) => id).filter((id, index, all) => id !== all[index - 1])).toEqual(EXPERIMENTS.map(({ id }) => id));
    for (let count = 0; count < total; count += 1) expect(gazeAt(count + total)).toBe(gazeAt(count));
  });

  it('始まりから 1 か月ずつ、12 か月目か、初めの不足まで。不足では 4 回分、12 か月目では 3 回分とどまる（着いた回を 1 回目と数える）', () => {
    for (const { id, before, conditions } of EXPERIMENTS) {
      const scenes = TURN.slice(0, total).filter((each) => each.id === id);
      const shortage = naive(conditions).shortages.find(({ month }) => month <= 12);
      const months = scenes.map(({ session }) => session.run.records[session.position]!.month);
      const last = shortage?.month ?? 12;
      expect(months).toEqual([...Array.from({ length: last + 1 }, (_, month) => month), ...Array<number>(shortage ? 3 : 2).fill(last)]);
      expect(scenes.every(({ session }) => session.position === session.reached)).toBe(true);
      const end = scenes.at(-1)!.session.run.records[scenes.at(-1)!.session.position]!;
      expect(end.shortage?.short ?? null).toBe(shortage?.short ?? null);
      expect(scenes.map(({ session }) => JSON.stringify(session.before?.conditions ?? null))).toEqual(scenes.map(() => JSON.stringify(before && conditionsOf(before)))); // 「前」のある実験では、「前」も重ねる
      expect(new Set(scenes.map(({ view }) => view.span))).toEqual(new Set([last > 6 ? 12 : 6])); // 途中で範囲が変わらない
    }
  });

  it('1 行の文に書いたことが、計算の結果と合う', () => {
    const { looks } = TEXT.gaze;
    expect(TEXT.gaze.note).toContain(`${EXPERIMENTS.length} の実験`);
    expect(TEXTS.en.gaze.note).toContain(`the ${EXPERIMENTS.length} experiments`);
    const ends = (id: ExperimentId) => {
      const { records } = createRun(conditionsOf(id));
      return Array.from({ length: 12 }, (_, index) => {
        const { state } = records.filter(({ month }) => month === index + 1).at(-1)!;
        return { cash: state.balances.cash, gap: equityOf(state) - state.balances.cash };
      });
    };
    const isUp = (values: readonly number[]): boolean => values.every((value, index) => index === 0 || value > values[index - 1]!);
    const [flat, limit, growing, early, advance, late, loan] = (['flat-1', 'limit-1', 'growing-1', 'early-receipt-1', 'advance-1', 'late-payment-1', 'loan-1'] as const).map(ends) as [ReturnType<typeof ends>, ...ReturnType<typeof ends>[]];
    expect(looks['flat-1']).toContain('すき間が広がるのは 2 か月目までで、その後は、現金が増えていく');
    expect([flat[0]!.gap < flat[1]!.gap, new Set(flat.slice(1).map(({ gap }) => gap)).size, isUp(flat.slice(1).map(({ cash }) => cash)), flat[0]!.cash > flat[1]!.cash]).toEqual([true, 1, true, true]); // 2 か月目までは減る
    expect(looks['limit-1']).toContain('すき間は広がり続け、現金は 0 まで減ってから増える');
    const cashes = limit!.map(({ cash }) => cash);
    const [first, last] = [cashes.indexOf(0), cashes.lastIndexOf(0)]; // 5 か月目と 6 か月目が 0
    expect([isUp(limit!.map(({ gap }) => gap)), first, last, isUp(cashes.slice(last)), isUp(cashes.slice(0, first + 1).map((cash) => -cash))]).toEqual([true, 4, 5, true, true]);
    expect(looks['early-receipt-1']).toContain('すき間が小さく、足りなくならない');
    expect(naive(conditionsOf('early-receipt-1')).shortages).toEqual([]);
    for (const [name, each] of [['early', early], ['advance', advance], ['late', late]] as const) expect(each![1]!.gap, name).toBeLessThan(growing![1]!.gap); // 「前」が止まる手前の月末
    expect(looks['loan-1']).toContain('3 か月目に借り、12 か月目に返す');
    expect(conditionsOf('loan-1').loan).toMatchObject({ borrowMonth: 3, repayMonth: 12 });
    expect(loan![11]!.cash).toBe(6 * MAN); // 返した後の底も、この中に入る
    expect(looks['advance-1']).toContain(`代金の ${conditionsOf('advance-1').advanceRate}%`);
    // 開発が長い 2 つ（EXP-05・06、UI-17）
    const [long, ahead] = (['long-1', 'long-advance-1'] as const).map(conditionsOf) as [Conditions, Conditions];
    const { records, firstShortage } = createRun(long);
    expect(looks['long-1']).toContain(`納品まで ${long.developmentMonths} か月。初めは「前」より現金が多いが、`);
    expect(ends('long-1').slice(0, 4).map(({ cash }, i) => cash > flat[i]!.cash)).toEqual([true, true, true, false]);
    expect(looks['long-1']).toContain('代金が入る前に足りなくなる');
    expect(records.findIndex(({ kind }) => kind === 'receive')).toBeGreaterThan(firstShortage!);
    expect(looks['long-advance-1']).toContain(`同じ ${ahead.developmentMonths} か月の開発で、注文のときに代金の ${ahead.advanceRate}% を受け取る。まだ納品していない相手から、先に受け取ったお金`);
    // 代金が 1 件だけ遅れる 2 つ（EXP-07、UI-28）。売上は毎月同じで、遅れは 1 か月
    for (const id of ['delay-first-1', 'delay-sixth-1'] as const) {
      const { growth, delay } = conditionsOf(id);
      expect([growth, delay!.months]).toEqual([0, 1]);
      expect([looks[id], TEXTS.en.gaze.looks[id]]).toEqual([`売上は毎月同じ。${delay!.deal} か月目の代金だけが、1 か月遅れて入る。`, `The same sales every month. Only the money for month ${delay!.deal} comes a month late.`]);
    }
    expect(Object.values(looks).some((look) => /倒産|おすすめ|べき/.test(look))).toBe(false); // BIZ-07、GEN-04
    // 英語の文も、同じことを書く（UI-06）
    const english = TEXTS.en.gaze.looks;
    expect(english['flat-1']).toContain('widens only until month 2. After that, cash keeps growing');
    expect(english['limit-1']).toContain('The gap keeps widening, and cash falls to 0 before it grows');
    expect(english['early-receipt-1']).toContain('The gap is smaller, and cash does not run short');
    expect(english['loan-1']).toContain('from month 3 to month 12');
    expect(english['advance-1']).toContain(`${conditionsOf('advance-1').advanceRate}% is paid with the order`);
    expect(english['long-1']).toContain(`takes ${long.developmentMonths} months. Cash is higher than “before” at first, then costs pile up`);
    expect(english['long-1']).toContain('it runs short before customers pay');
    expect(english['long-advance-1']).toContain(`The same ${ahead.developmentMonths} months, but ${ahead.advanceRate}% is paid with the order: money received early, before the delivery`);
  });

  it('実験の始まりの状態と同じものを使う（EXP-02）', () => {
    expect(gazeAt(0).session).toEqual(sessionOf('flat-1'));
  });
});
