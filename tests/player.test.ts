import { describe, expect, it } from 'vitest';
import { type Conditions, type Loan, openSession, type Session } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { FIRST_VIEW } from '../src/share/view';
import { change, changeLoan, compare, createPlayer, experimentOf, keepBefore, open, openShared, pause, type Player, putLoan, recordOf, refresh, reset, run, seek, setSpeed, setUnit, SPEEDS, step, stepBack, tick, toDivergence, toFirstShortage, topUp, whyNotStep } from '../src/ui/model/player';
import { company, MAN } from './helpers';

// 再生と操作（STP-01〜07、CMP-02、UI-10、設計書 5.4 の表）

type Operate = (player: Player) => Player;
const all = (player: Player, ...operations: readonly Operate[]): Player => operations.reduce((now, operate) => operate(now), player);
const times = (count: number, operate: Operate): Operate => (player) => all(player, ...Array.from({ length: count }, () => operate));
const conditionsOf = ({ session }: Player): Conditions => session.run.conditions;
const brief = ({ session }: Player): unknown[] => [recordOf(session).month, recordOf(session).kind, session.position, session.reached];
const inside = ({ run: { conditions }, before, position, reached }: Session): unknown[] => [conditions, before?.conditions ?? null, position, reached];

const start = createPlayer();
/** 「伸びる会社」の、初めての不足（記録 10）と、足した直後（11） */
const short = times(10, step)(start);
const added = topUp(short);
const setCost = (value: number): Operate => (player) => change(player, 'costRate', value);

describe('開いたとき（5.4、EXP-02・03）', () => {
  it('「伸びる会社」の始まりで止まっている。「前」は「横ばいの会社」で、比べている。1 秒に 1 回、1 件ずつ', () => {
    expect([experimentOf(conditionsOf(start)), experimentOf(start.session.before!.conditions), start.isComparing, start.isRunning, start.speed, start.unit, brief(start)]).toEqual(['growing-1', 'flat-1', true, false, 1, 'transaction', [0, 'start', 0, 0]]);
  });

  it('実験を開くと、始まりで止まる。「前」がある実験だけ、比べる。速さと単位は変えず、つまみを作り直す', () => {
    const busy = all(start, (p) => setSpeed(p, 2), (p) => setUnit(p, 'month'), run, setCost(90));
    for (const { id, before, conditions } of EXPERIMENTS) {
      const player = open(run(busy), id);
      expect(inside(player.session)).toEqual([conditions, before && EXPERIMENTS.find((each) => each.id === before)!.conditions, 0, 0]);
      expect([player.isComparing, player.isRunning, player.editing, player.speed, player.unit, player.openings, experimentOf(conditionsOf(player))]).toEqual([before !== null, false, null, 2, 'month', busy.openings + 1, id]);
    }
    expect(open(start, 'growing-1').openings).toBe(1); // 中身が同じでも、入れ替えたとみなす
  });

  it('共有 URL を開くと、会社・位置・「比べる」・単位が URL のものになり、止まる。速さは変えず、つまみを作り直す（SHR-01、5.12）', () => {
    const busy = run(setCost(90)(setSpeed(start, 2)));
    const session = openSession(company({ costRate: 70 }), company(), { position: 3, reached: 5 });
    const player = openShared(busy, { session, isComparing: false, view: FIRST_VIEW, unit: 'month' });
    expect(player).toEqual({ session, isComparing: false, isRunning: false, speed: 2, unit: 'month', editing: null, openings: busy.openings + 1, changes: busy.changes + 1 });
    expect([createPlayer({ session, isComparing: false, view: FIRST_VIEW, unit: 'month' }).session, busy.unit]).toEqual([session, 'transaction']);
  });

  it('`changes` は、条件を変えたときと、会社を入れ替えたときだけ増える。変えて元に戻しても増える（5.12）', () => {
    const counts = (operate: Operate): number => operate(short).changes - short.changes;
    expect([setCost(79), (p: Player) => all(p, setCost(79), setCost(80)), (p: Player) => putLoan(p, true), (p: Player) => all(p, (q) => putLoan(q, true), (q) => changeLoan(q, 'amount', MAN)), (p: Player) => open(p, 'growing-1')].map(counts)).toEqual([1, 2, 1, 2, 1]);
    expect([setCost(80), step, topUp, stepBack, reset, toFirstShortage, (p: Player) => compare(p, false), keepBefore, (p: Player) => run(stepBack(p)), pause, refresh, (p: Player) => setUnit(setSpeed(p, 2), 'month')].map(counts)).toEqual(Array(12).fill(0));
  });

  it('どの実験とも違う条件には、名前が無い。元の値に戻すと、名前も戻る', () => {
    const changed = setCost(79)(start);
    expect([experimentOf(conditionsOf(changed)), experimentOf(conditionsOf(setCost(80)(changed)))]).toEqual([null, 'growing-1']);
  });
});

describe('Run（UI-10）', () => {
  it('押したらすぐ 1 つ進み、その後は 1 回ずつ進んで、不足で止まる', () => {
    let player = run(start);
    expect([player.session.position, player.isRunning]).toEqual([1, true]);
    while (player.isRunning) player = tick(player);
    expect([brief(player), whyNotStep(player)]).toEqual([[3, 'shortage', 10, 10], 'needs-top-up']);
    expect([run(player), step(player), tick(player)]).toEqual([player, player, player]); // 足すまで進めない
  });

  it('足した後に戻ってきた不足でも止まり、もう一度押すと進む', () => {
    let player = run(all(added, stepBack, stepBack, stepBack));
    while (player.isRunning) player = tick(player);
    expect([brief(player), whyNotStep(player)]).toEqual([[3, 'shortage', 10, 11], null]);
    expect(brief(run(player))).toEqual([3, 'top-up', 11, 11]);
  });

  it('不足の無い会社では、36 か月の終わりで止まる。1 か月ずつなら、押したときの 1 回と、あと 35 回', () => {
    let player = run(setUnit(open(start, 'flat-1'), 'month'));
    let ticks = 0;
    for (; player.isRunning; ticks += 1) player = tick(player);
    expect([ticks, recordOf(player.session).month, player.session.position, whyNotStep(player)]).toEqual([35, 36, player.session.run.records.length - 1, 'at-end']);
    expect(run(player)).toBe(player);
  });

  it('不足の 1 つ前で押すと、進んだ所で止まる', () => {
    expect([run(stepBack(short)).isRunning, brief(run(times(9, step)(start)))]).toEqual([false, [3, 'shortage', 10, 10]]);
  });

  it('止まっていれば、時計が届いても進まない。動いている間に単位を替えると、次から変わる', () => {
    expect(tick(start)).toBe(start);
    const moved = tick(setUnit(run(start), 'month'));
    expect([moved.isRunning, brief(moved)]).toEqual([true, [1, 'pay-cost', 3, 3]]);
  });
});

/** 5.4 の表。操作の後に動くか（`keeps` = 変えない）と、続けている変更を区切るか */
const TABLE: readonly (readonly [name: string, operate: Operate, then: 'stops' | 'keeps' | 'runs', cuts: boolean])[] = [
  ['Run', run, 'runs', true],
  ['Pause', pause, 'stops', false],
  ['Step', step, 'stops', true],
  ['「比べる」を切る', (p) => compare(p, false), 'keeps', true],
  ['いまの条件を「前」にする', keepBefore, 'keeps', true],
  ['実験を選ぶ', (p) => open(p, 'loan-1'), 'stops', true],
  ['共有 URL を開く', (p) => openShared(p, { session: p.session, isComparing: p.isComparing, view: FIRST_VIEW, unit: p.unit }), 'stops', true], // 中身が同じでも
  ['足りなくなる直前へ', toFirstShortage, 'stops', true],
  ['分かれ目へ', (p) => toDivergence(p, 'cash'), 'stops', true],
  ['選んである値を、もう一度選ぶ', (p) => all(p, setCost(conditionsOf(p).costRate), (q) => putLoan(q, false), (q) => compare(q, q.isComparing)), 'keeps', false],
  ['「眺める」の出入り', refresh, 'stops', false],
  ['速さと単位', (p) => setUnit(setSpeed(p, 2), 'month'), 'keeps', false],
  ['いまいる記録へ移る', (p) => seek(p, p.session.position), 'stops', false],
  ['始まりの Step Back', (p) => (p.session.position === 0 ? stepBack(p) : p), 'keeps', false],
  ['不足でない所で、元手に足す', topUp, 'keeps', false],
  ['始まりの Reset', (p) => (p.session.reached === 0 ? reset(p) : p), 'keeps', false],
];

describe('操作の表（5.4、STP-05）', () => {
  it.each(TABLE)('%s の後の動き', (_, operate, then) => {
    const running = run(start);
    expect([operate(running).isRunning, operate(start).isRunning]).toEqual({ stops: [false, false], keeps: [true, false], runs: [true, true] }[then]);
  });

  it.each(TABLE)('%s で、続けている変更を区切るか', (_, operate, __, cuts) => {
    const base = times(4, step)(start);
    const editing = setCost(79)(base);
    const after = operate(editing);
    expect(after.editing === null).toBe(cuts);
    if (cuts) return;
    expect(inside(setCost(80)(after).session)).toEqual(inside(base.session)); // 元の値に戻すと、元の位置に戻る
  });

  it('区切った後に元の値へ戻しても、元の位置には戻らない', () => {
    const base = times(4, step)(start);
    const cut = all(base, setCost(79), (p) => compare(p, false), (p) => compare(p, true), setCost(80)); // 入れてすぐ切るのも、区切り
    expect([brief(cut), conditionsOf(cut)]).toEqual([[0, 'start', 0, 0], conditionsOf(base)]);
  });

  it('続けて変えている間に、ページが隠れて止まっても、1 回の変更のまま', () => {
    const base = times(4, step)(start);
    expect(inside(all(base, setCost(79), pause, setCost(80)).session)).toEqual(inside(base.session));
  });
});

describe('移る操作（STP-02〜04・06・07）', () => {
  it('Step Back・Reset・直前へ・履歴。Reset の後は、選び直す', () => {
    expect(brief(stepBack(added))).toEqual([3, 'shortage', 10, 11]);
    expect(brief(toFirstShortage(start))).toEqual([3, 'receive', 9, 9]);
    expect(brief(toFirstShortage(step(added)))).toEqual([3, 'receive', 9, 12]);
    expect(brief(seek(added, 2))).toEqual([1, 'deliver', 2, 11]);
    expect([brief(reset(added)), whyNotStep(times(10, step)(reset(added)))]).toEqual([[0, 'start', 0, 0], 'needs-top-up']);
    expect(brief(stepBack(setUnit(short, 'month')))).toEqual([2, 'pay-cost', 6, 10]);
  });

  it('足した後の不足へ、履歴と Step Back のどちらで戻っても、選び直さずに進める', () => {
    const further = times(3, step)(added);
    for (const back of [seek(further, 10), times(4, stepBack)(further)]) expect([brief(back), brief(step(back))]).toEqual([[3, 'shortage', 10, 14], [3, 'top-up', 11, 14]]);
    expect(brief(topUp(seek(further, 10)))).toEqual([3, 'top-up', 11, 14]); // 二重には足さない
    expect(topUp(seek(further, 10)).session.run).toBe(further.session.run);
  });

  it('不足が無ければ、直前へは移れず、動きも変えない', () => {
    const flat = run(open(start, 'flat-1'));
    expect(toFirstShortage(flat)).toBe(flat);
  });
});

describe('条件を変える（STP-05、CMP-02、AD-18）', () => {
  it('比べている間は、何度変えても「前」が同じ。初めの月に戻って止まる', () => {
    const changed = all(run(start), setCost(85), (p) => change(p, 'capital', 300 * MAN), (p) => change(p, 'receiptLag', 1));
    expect([changed.session.before, changed.isRunning, brief(changed)]).toEqual([start.session.before, false, [0, 'start', 0, 0]]);
    expect(conditionsOf(changed)).toEqual({ ...conditionsOf(start), costRate: 85, capital: 300 * MAN, receiptLag: 1 });
  });

  it('比べていなければ、変え始める前の結果が「前」になる。途中の値は「前」にならない', () => {
    const off = compare(short, false);
    const changed = all(off, setCost(81), setCost(82), setCost(83));
    expect(inside(changed.session)).toEqual([{ ...conditionsOf(off), costRate: 83 }, conditionsOf(off), 0, 0]);
    expect(changed.isComparing).toBe(false);
    expect(change(changed, 'growth', 0).session.before!.conditions.costRate).toBe(83); // ほかの条件からは、新しい変更
    expect(all(changed, setCost(80)).session).toBe(off.session);
  });

  it('同じ値なら、渡されたものをそのまま返す。動いていても止まらない', () => {
    const running = run(start);
    expect([setCost(80)(running), change(running, 'growth', 30 * MAN), putLoan(running, false), changeLoan(running, 'amount', 5 * MAN)].every((each) => each === running)).toBe(true);
  });

  it('2 つのつまみから交互に届いても、両方の値が残る', () => {
    const changed = all(start, setCost(81), (p) => change(p, 'growth', 10 * MAN), setCost(82), (p) => change(p, 'growth', 11 * MAN));
    expect(conditionsOf(changed)).toEqual({ ...conditionsOf(start), costRate: 82, growth: 11 * MAN });
  });

  it('範囲の外の値は、受け取らない', () => {
    for (const value of [96, 49, 80.5, NaN, Infinity]) expect(setCost(value)(short)).toBe(short);
    expect(change(short, 'capital', 1001 * MAN)).toBe(short);
  });

  it('渡した状態は、変わらない（ENG-03）', () => {
    const copy = structuredClone(short);
    void all(short, setCost(90), run, tick, (p) => putLoan(p, true), (p) => changeLoan(p, 'borrowMonth', 20), keepBefore, reset);
    expect(short).toEqual(copy);
  });
});

describe('借入（DEF-01、CMP-06、5.4）', () => {
  const months = (player: Player): unknown => conditionsOf(player).loan && [conditionsOf(player).loan!.borrowMonth, conditionsOf(player).loan!.repayMonth];
  const set = (key: keyof Loan, value: number): Operate => (player) => changeLoan(player, key, value);
  const lent = putLoan(start, true);

  it('「あり」にしたら、100 万円を 3 か月目に借りて、12 か月目に返す', () => {
    expect(conditionsOf(lent).loan).toEqual({ amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 });
  });

  it('借りる月を 3 → 15 → 3 と動かすと、返す月は 12 → 16 → 12', () => {
    const later = set('borrowMonth', 15)(lent);
    expect([months(later), months(set('borrowMonth', 3)(later))]).toEqual([[15, 16], [3, 12]]);
    expect(months(set('borrowMonth', 35)(lent))).toEqual([35, 36]);
  });

  it('返す月を 12 → 2 → 12 と動かすと、借りる月は 3 → 1 → 3', () => {
    const sooner = set('repayMonth', 2)(lent);
    expect([months(sooner), months(set('repayMonth', 12)(sooner))]).toEqual([[1, 2], [3, 12]]);
  });

  it('ずれている間に、もう片方も自分で動かしたら、その値を選んだ月にする', () => {
    const both = all(lent, set('borrowMonth', 15), set('repayMonth', 20));
    expect([months(both), months(set('borrowMonth', 3)(both)), months(all(both, set('repayMonth', 10), set('repayMonth', 30)))]).toEqual([[15, 20], [3, 20], [15, 30]]);
  });

  it('ずれた月に、見えている値と同じ値が届いても、何もしない。17 → 16 と動かせば、16 が選んだ月になる', () => {
    const later = set('borrowMonth', 15)(lent);
    expect(set('repayMonth', 16)(later)).toBe(later);
    expect(months(all(later, set('repayMonth', 17), set('repayMonth', 16), set('borrowMonth', 3)))).toEqual([3, 16]);
  });

  it('続けて変えている間は、「無し」にして「あり」に戻すと、消す前の値に戻る。区切ったら、初めの値から', () => {
    const chosen = all(lent, set('amount', 250 * MAN), set('borrowMonth', 6));
    const off = putLoan(chosen, false);
    expect([months(off), conditionsOf(putLoan(off, true)).loan]).toEqual([null, { amount: 250 * MAN, borrowMonth: 6, repayMonth: 12 }]);
    expect(conditionsOf(all(off, step, (p) => putLoan(p, true))).loan).toEqual({ amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 });
    expect(putLoan(chosen, false).session).toBe(start.session); // 借入の無い、元の状態に戻った
  });

  it('区切ったら、見えている月を、選んだ月とする', () => {
    const cut = all(lent, set('borrowMonth', 15), step);
    expect(months(set('borrowMonth', 3)(cut))).toEqual([3, 16]);
  });

  it('額・月・「無し／あり」を続けて動かしても、1 回の変更', () => {
    const base = compare(short, false);
    const changed = all(base, (p) => putLoan(p, true), set('amount', 50 * MAN), set('repayMonth', 9));
    expect(changed.session.before).toBe(base.session.run);
  });

  it('どう動かしても、返す月が後で、条件の検査を通る', () => {
    let player = lent;
    for (let index = 0; index < 400; index += 1) player = index % 3 === 0 ? set('repayMonth', 2 + ((index * 17) % 35))(player) : set('borrowMonth', 1 + ((index * 23) % 35))(player);
    const { borrowMonth, repayMonth } = conditionsOf(player).loan!;
    expect(repayMonth).toBeGreaterThan(borrowMonth);
  });
});

describe('比べる（CMP-01・02、5.4）', () => {
  it('入り切りで、「後」は変わらない。切って入れ直すと、同じ「前」と比べる', () => {
    const [off, on] = [compare(short, false), compare(compare(short, false), true)];
    expect([off.session, on.session]).toEqual([short.session, short.session]);
    expect([off.isComparing, on.isComparing]).toEqual([false, true]);
  });

  it('「前」が無ければ、入れられない。いまの条件を「前」にすると入り、位置は変わらない', () => {
    const flat = times(5, step)(open(start, 'flat-1'));
    expect(compare(flat, true)).toBe(flat);
    const kept = keepBefore(flat);
    expect([kept.isComparing, kept.session.before, kept.session.position]).toEqual([true, flat.session.run, 5]);
    expect(keepBefore(kept)).toBe(kept);
  });

  it('分かれ目へ移る。「前」が無ければ、何も変えない', () => {
    expect([brief(toDivergence(start, 'profit')), brief(toDivergence(start, 'cash'))]).toEqual([[2, 'deliver', 5, 5], [2, 'pay-cost', 6, 6]]);
    const flat = open(start, 'flat-1');
    expect(toDivergence(flat, 'cash')).toBe(flat);
  });
});

it('速さは、1 秒に ½・1・2 回（UI-10）', () => {
  expect(SPEEDS).toEqual([0.5, 1, 2]);
});
