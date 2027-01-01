import { describe, expect, it } from 'vitest';
import {
  changeConditions,
  type Conditions,
  createRun,
  deliveryOf,
  keepAsBefore,
  type Move,
  openSession,
  reset,
  type Run,
  seek,
  type Session,
  step,
  stepBack,
  type StepUnit,
  toDivergence,
  toFirstShortage,
  topUp,
  type TransactionRecord,
} from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { company, ENDS, MAN } from './helpers';

const GROWING = company({ growth: 30 * MAN });
const go = (move: Move<string>): Session => {
  if (!move.ok) throw new Error(`動けるはずの操作: ${move.reason}`);
  return move.session;
};
const refusal = (move: Move<string>): string | null => (move.ok ? null : move.reason);
const here = ({ run, position }: Session): TransactionRecord => {
  const record = run.records[position];
  if (!record) throw new Error(`記録がありません: ${position}`);
  return record;
};
/** 記録の件数の上限（設計書 3.4）。進み方が壊れたときに、テストが終わらなくなるのを防ぐ */
const MOST_RECORDS = 257;
/** 不足のたびに足しながら、終わりまで進む。通った所を、順に返す */
function walk(conditions: Conditions, unit: StepUnit): Session[] {
  const visited = [openSession(conditions)];
  for (;;) {
    if (visited.length > MOST_RECORDS) throw new Error('終わりに着かない');
    const session = visited.at(-1) as Session;
    const move = step(session, unit);
    if (move.ok) visited.push(move.session);
    else if (move.reason === 'needs-top-up') visited.push(go(topUp(session)));
    else return visited;
  }
}
const positions = (sessions: readonly { readonly position: number }[]): number[] => sessions.map(({ position }) => position);
/** 終わりから「1 か月」ずつ、始まりまで戻る。通った番号を、小さい順に返す */
function walkBack(conditions: Conditions): number[] {
  const back = [walk(conditions, 'month').at(-1) as Session];
  for (;;) {
    if (back.length > MOST_RECORDS) throw new Error('始まりに着かない');
    const move = stepBack(back[0] as Session, 'month');
    if (!move.ok) return positions(back);
    back.unshift(move.session);
  }
}
/** 「1 か月」で止まるはずの番号（AD-06）。位置の移動を使わず、記録の列だけから求める */
const stopsOf = ({ records }: Run): number[] => positions(records.filter(({ kind, month }, index) => kind === 'shortage' || month !== records[index + 1]?.month));
const topUpsOf = ({ records }: Run): number[] => positions(records.filter(({ kind }) => kind === 'top-up'));
const inOrder = (numbers: readonly number[]): number[] => [...numbers].sort((a, b) => a - b);
/** 「1 か月」の単位で n 回進む。不足では足す */
const after = (conditions: Conditions, moves: number): Session => walk(conditions, 'month')[moves] as Session;

describe('進む（STP-01、ENG-04）', () => {
  it('取引 1 件ずつでは、すべての記録を順に通る', () => {
    const visited = walk(GROWING, 'transaction');
    expect(positions(visited)).toEqual(createRun(GROWING).records.map(({ position }) => position));
  });

  it('1 か月ずつでは、月末と不足で止まる', () => {
    // 始まり、1・2 か月目の終わり、3 か月目の不足（10）と足した元手（11）と終わり（12）、4 か月目の不足（16）……
    expect(positions(walk(GROWING, 'month')).slice(0, 9)).toEqual([0, 3, 6, 10, 11, 12, 16, 17, 18]);
    expect(positions(walk(company(), 'month')).slice(0, 5)).toEqual([0, 3, 6, 10, 14]);
    expect(walk(company(), 'month')).toHaveLength(37);
  });

  it('月の途中から 1 か月進むと、その月の終わりに着く', () => {
    const middle = go(step(openSession(GROWING), 'transaction'));
    expect(go(step(middle, 'month')).position).toBe(3);
  });

  it('1 か月に 2 回不足すれば、2 回止まる', () => {
    const visited = walk(company({ capital: 0, loan: { amount: 100 * MAN, borrowMonth: 1, repayMonth: 2 } }), 'month');
    expect(visited.map((session) => [here(session).month, here(session).kind]).slice(0, 7)).toEqual([
      [0, 'start'],
      [1, 'pay-cost'],
      [2, 'shortage'],
      [2, 'top-up'],
      [2, 'shortage'],
      [2, 'top-up'],
      [2, 'repay'],
    ]);
  });

  it('36 か月の終わりで止まり、そう知らせる', () => {
    for (const unit of ['transaction', 'month'] as const) {
      const end = walk(GROWING, unit).at(-1) as Session;
      expect([end.position, here(end).month]).toEqual([152, 36]);
      expect([step(end, 'transaction'), step(end, 'month')].map(refusal)).toEqual(['at-end', 'at-end']);
    }
  });

  it('範囲の端のすべての条件で、1 件ずつは全部の記録を、1 か月ずつは月末と不足を、1 つも飛ばさずに通る（TST-02）', () => {
    const wrong = ENDS.filter((conditions) => {
      const run = createRun(conditions);
      const expected = { transaction: positions(run.records), month: inOrder([...stopsOf(run), ...topUpsOf(run)]) };
      return (['transaction', 'month'] as const).some((unit) => String(positions(walk(conditions, unit))) !== String(expected[unit]));
    });
    expect(wrong).toEqual([]);
  });

  it('範囲の端のすべての条件の、どの不足でも、足すことを選ぶまで進めない（BIZ-06、TST-02）', () => {
    const shorts = ENDS.flatMap((conditions) => walk(conditions, 'month').filter((session) => here(session).kind === 'shortage'));
    expect(shorts.length).toBeGreaterThan(900);
    expect(shorts.filter((session) => (['transaction', 'month'] as const).some((unit) => refusal(step(session, unit)) !== 'needs-top-up'))).toEqual([]);
  });
});

describe('戻る（STP-02）', () => {
  it.each(EXPERIMENTS)('実験 $id の、通ったすべての所で、進んで戻ると、元の記録に着く。着いたことのある範囲は縮まらない（TST-02、R3）', ({ conditions }) => {
    const roundTrip = (session: Session, unit: StepUnit): void => {
      const next = step(session, unit);
      if (!next.ok) return;
      const back = go(stepBack(next.session, unit));
      expect(here(back)).toBe(here(session));
      expect(back.reached).toBe(next.session.position);
    };
    for (const session of walk(conditions, 'transaction')) roundTrip(session, 'transaction');
    for (const session of walk(conditions, 'month').filter((visited) => here(visited).kind !== 'top-up')) roundTrip(session, 'month');
  });

  it('終わりから 1 か月ずつ戻ると、月末と不足を逆にたどり、始まりで止まる', () => {
    // 3 か月目の不足（10）と終わり（12）、4 か月目の不足（16）と終わり（18）。足した元手では止まらない
    expect(walkBack(GROWING).slice(0, 7)).toEqual([0, 3, 6, 10, 12, 16, 18]);
    expect(ENDS.filter((conditions) => String(walkBack(conditions)) !== String(stopsOf(createRun(conditions))))).toEqual([]);
    expect((['transaction', 'month'] as const).map((unit) => refusal(stepBack(openSession(GROWING), unit)))).toEqual(['at-start', 'at-start']);
  });

  it('月の途中と、元手を足した直後から 1 か月進んで戻ると、その手前の止まる所に着く（R2）', () => {
    const middle = go(step(openSession(GROWING), 'transaction'));
    const added = go(topUp(after(GROWING, 3)));
    const passed = [middle, added].map((session) => {
      const next = go(step(session, 'month'));
      return [session.position, next.position, go(stepBack(next, 'month')).position];
    });
    expect(passed).toEqual([
      [1, 3, 0],
      [11, 12, 10],
    ]);
  });
});

describe('足すことを選ぶまで、不足の先へは進めない（BIZ-05・BIZ-06）', () => {
  it('足さずにできる操作を、どの順でどれだけ重ねても、初めの不足より先へは行けない', () => {
    // 着ける状態（位置と、着いたことのある所）を、残らず調べる
    const first = openSession(GROWING);
    const seen = new Map([['0 0', first]]);
    for (const session of seen.values()) {
      const moves = [step(session, 'transaction'), step(session, 'month'), stepBack(session, 'transaction'), stepBack(session, 'month'), toFirstShortage(session)];
      const next = [...moves.flatMap((move) => (move.ok ? [move.session] : [])), reset(session)];
      for (let position = 0; position <= session.reached; position += 1) next.push(seek(session, position));
      for (const found of next) {
        const key = `${found.position} ${found.reached}`;
        if (!seen.has(key)) seen.set(key, found);
      }
    }
    expect(Math.max(...[...seen.values()].map(({ reached }) => reached))).toBe(10);
    expect(seen.size).toBe(66); // 0 ≦ 位置 ≦ 着いた所 ≦ 10 の、すべての組
  });

  it('初めて着いた不足では、どちらの単位でも進めない。足すと、1 件だけ進む', () => {
    const short = after(GROWING, 3);
    expect([short.position, refusal(step(short, 'transaction')), refusal(step(short, 'month'))]).toEqual([10, 'needs-top-up', 'needs-top-up']);
    const added = go(topUp(short));
    expect([added.position, added.reached, here(added).kind]).toEqual([11, 11, 'top-up']);
    expect(here(go(step(added, 'transaction'))).kind).toBe('pay-cost');
  });

  it('不足の所でなければ、足せない', () => {
    expect([after(GROWING, 0), after(GROWING, 2), after(GROWING, 4)].map((session) => refusal(topUp(session)))).toEqual(['not-short', 'not-short', 'not-short']);
  });

  it('足した後に戻れば、選び直さずに進める。二重には足さない。次の不足では、また選ぶ（P3）', () => {
    const second = after(GROWING, 6);
    expect([second.position, here(second).kind]).toEqual([16, 'shortage']);
    const first = seek(second, 10);
    expect(go(step(first, 'transaction')).position).toBe(11);
    expect(go(step(first, 'month')).position).toBe(12);
    expect(here(go(topUp(first))).state.topUps).toBe(12 * MAN);
    expect(refusal(step(second, 'month'))).toBe('needs-top-up');
  });
});

describe('足りなくなる直前へ（STP-03、P4）', () => {
  it('前・その場・後のどこからでも、初めの不足の 1 つ前へ移る', () => {
    const starts = [openSession(GROWING), after(GROWING, 1), after(GROWING, 3), after(GROWING, 4), after(GROWING, 6), walk(GROWING, 'month').at(-1) as Session];
    expect(starts.map(({ position }) => position)).toEqual([0, 3, 10, 11, 16, 152]);
    for (const start of starts) {
      const moved = go(toFirstShortage(start));
      expect([moved.position, moved.reached]).toEqual([9, Math.max(9, start.reached)]);
      expect(here(go(step(moved, 'transaction'))).kind).toBe('shortage');
    }
  });

  it('36 か月の中で起きなければ、そう知らせる', () => {
    expect(refusal(toFirstShortage(openSession(company())))).toBe('no-shortage');
  });

  it('範囲の端の、不足するすべての条件で、直前の次が不足になる', () => {
    const wrong = ENDS.filter((conditions) => {
      const move = toFirstShortage(openSession(conditions));
      if (!move.ok) return createRun(conditions).records.some(({ kind }) => kind === 'shortage');
      return here(go(step(move.session, 'transaction'))).kind !== 'shortage' || createRun(conditions).records.slice(0, move.session.position + 1).some(({ kind }) => kind === 'shortage');
    });
    expect(wrong).toEqual([]);
  });
});

describe('着いたことのある記録へ移る（STP-04・STP-06）', () => {
  it('不足から、まだ入金されていない売上の納品の直後へ移れる。戻ってこられる', () => {
    const short = after(GROWING, 3);
    const deals = here(short).state.receivables.map(({ deal }) => deal);
    expect(deals.map((deal) => here(seek(short, deliveryOf(short.run, deal))))).toMatchObject([
      { kind: 'deliver', month: 2, amount: 130 * MAN },
      { kind: 'deliver', month: 3, amount: 160 * MAN },
    ]);
    expect(seek(seek(short, 5), 10)).toEqual(short);
  });

  it('-0 は 0 にそろえる', () => {
    expect(Object.is(seek(after(GROWING, 3), -0).position, 0)).toBe(true);
  });

  it.each([-1, 11, 1.5, Number.NaN])('まだ着いていない所と、無い番号は、例外にする: %d', (position) => {
    expect(() => seek(after(GROWING, 3), position)).toThrow(RangeError);
  });
});

describe('やり直す（STP-05・STP-07）', () => {
  const flat = company();

  it('Reset は、始まりに戻す。「前」は残し、足したことは忘れる', () => {
    const session = changeConditions(openSession(flat), GROWING);
    const far = go(topUp(go(step(go(toFirstShortage(session)), 'transaction'))));
    const again = reset(far);
    expect([far.position, again.position, again.reached]).toEqual([11, 0, 0]);
    expect(again.run).toBe(session.run);
    expect(again.before?.conditions).toEqual(flat);
    expect(refusal(step(go(step(go(toFirstShortage(again)), 'transaction')), 'month'))).toBe('needs-top-up');
  });

  it('条件を変えると、初めの月からになり、変える前の結果が「前」に残る', () => {
    const old = after(GROWING, 2);
    const changed = changeConditions(old, flat);
    expect([changed.position, changed.reached, changed.run.conditions]).toEqual([0, 0, flat]);
    expect(changed.before).toBe(old.run);
    expect(changeConditions(changed, GROWING).before).toBe(changed.run);
  });

  it('条件が同じなら、何も変えない', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };
    for (const conditions of [GROWING, company({ loan })]) {
      const session = after(conditions, 2);
      expect(changeConditions(session, { ...conditions, loan: conditions.loan && { ...conditions.loan } })).toBe(session);
    }
  });

  it('遅れる代金は、注文と月数が同じなら、同じ条件とみなす。「前」も替わらない（BIZ-13）', () => {
    const late = company({ delay: { deal: 6, months: 1 } });
    const session = after(late, 2);
    const again = { ...late, delay: { ...late.delay! } };
    expect([changeConditions(session, again), changeConditions(session, again, true)].every((each) => each === session)).toBe(true);
    const kept = openSession(late, again);
    expect(keepAsBefore(kept)).toBe(kept);
  });

  it.each<[string, Partial<Conditions>]>([
    ['元手', { capital: 201 * MAN }],
    ['伸び', { growth: 1 * MAN }],
    ['原価の割合', { costRate: 81 }],
    ['入金の時期', { receiptLag: 1 }],
    ['支払いの時期', { paymentLag: 1 }],
    ['前金の割合', { advanceRate: 10 }],
    ['遅れる代金', { delay: { deal: 7, months: 1 } }],
    ['遅れの月数', { delay: { deal: 6, months: 2 } }],
    ['遅れを無しにする', { delay: null }],
    ['借入の額', { loan: { amount: 101 * MAN, borrowMonth: 3, repayMonth: 12 } }],
    ['借りる月', { loan: { amount: 100 * MAN, borrowMonth: 4, repayMonth: 12 } }],
    ['返す月', { loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 13 } }],
    ['借入を無しにする', { loan: null }],
  ])('1 つだけ違っても、変えたとみなす: %s', (_, changes) => {
    const base = { delay: { deal: 6, months: 1 }, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 } };
    const [from, to] = [company(base), company({ ...base, ...changes })];
    expect(changeConditions(openSession(from), to).run.conditions).toEqual(to);
    expect(changeConditions(openSession(to), from).run.conditions).toEqual(from);
  });

  it('「前」を入れて開ける（EXP-02）', () => {
    const session = openSession(flat, GROWING);
    expect([session.position, session.run.conditions, session.before?.conditions]).toEqual([0, flat, GROWING]);
    expect(openSession(flat).before).toBeNull();
  });
});

describe('「前」を留める、入れ替える、分かれ目へ移る（CMP-02・04、設計書 5.3）', () => {
  const flat = company();

  it('留めている間は、何度変えても「前」が同じ。留めなければ、変える前が「前」になる', () => {
    const start = openSession(GROWING, flat);
    const [once, twice] = [80, 90].map((costRate) => changeConditions(start, { ...GROWING, costRate: costRate + 1 }, true));
    expect([once?.before, twice?.before]).toEqual([start.before, start.before]);
    expect(changeConditions(once!, flat, true).before).toBe(start.before);
    expect(changeConditions(start, flat).before).toBe(start.run);
  });

  it('留めるときに「前」が無ければ、無いまま。条件が同じなら、留めても留めなくても、渡した Session をそのまま返す', () => {
    const session = after(GROWING, 4);
    expect(changeConditions(session, flat, true).before).toBeNull();
    for (const keepBefore of [true, false]) expect(changeConditions(session, { ...GROWING }, keepBefore)).toBe(session);
  });

  it('いまの条件を「前」にする。位置は変わらず、もう同じ条件が「前」にあれば、そのまま返す', () => {
    const session = seek(after(GROWING, 6), 4);
    const kept = keepAsBefore(session);
    expect(kept).toEqual({ ...session, before: session.run });
    expect(keepAsBefore(kept)).toBe(kept);
    const same = openSession(GROWING, GROWING);
    expect(keepAsBefore(same)).toBe(same);
    expect(keepAsBefore(openSession(GROWING, flat)).before?.conditions).toEqual(GROWING);
  });

  it('分かれ目へは、まだ着いていなければ進み、過ぎていれば戻る。無ければ、わけを返す', () => {
    const start = openSession(GROWING, flat);
    const cash = go(toDivergence(start, 'cash'));
    expect([here(cash).month, here(cash).kind, cash.reached]).toEqual([2, 'pay-cost', cash.position]);
    const profit = go(toDivergence(cash, 'profit'));
    expect([here(profit).month, here(profit).kind, profit.reached]).toEqual([2, 'deliver', cash.position]);
    expect(refusal(toDivergence(openSession(GROWING), 'cash'))).toBe('no-before');
    expect(refusal(toDivergence(openSession(GROWING, GROWING), 'cash'))).toBe('no-divergence');
  });

  it('「前」だけにある分かれ目では、手前の「後」の記録へ移る（CMP-04）', () => {
    const late = openSession({ ...GROWING, paymentLag: 1 }, GROWING);
    expect([here(go(toDivergence(late, 'cash'))).month, here(go(toDivergence(late, 'cash'))).kind]).toEqual([1, 'deliver']);
  });
});

describe('途中の位置から開く（SHR-01、設計書 5.3）', () => {
  it('着いたことのある所と、いまの位置を渡せる。渡した位置から、そのまま進める', () => {
    const session = openSession(GROWING, company(), { position: 10, reached: 12 });
    expect(session).toEqual({ ...openSession(GROWING, company()), position: 10, reached: 12 });
    expect(here(session).kind).toBe('shortage');
    expect(go(step(session, 'transaction')).position).toBe(11); // 足した後なので、選び直さない
    expect(refusal(step(openSession(GROWING, null, { position: 10, reached: 10 }), 'transaction'))).toBe('needs-top-up');
  });

  it('-0 は 0 にそろえる', () => {
    const { position, reached } = openSession(GROWING, null, { position: -0, reached: -0 });
    expect([Object.is(position, 0), Object.is(reached, 0)]).toEqual([true, true]);
  });

  it.each([
    [-1, 5],
    [6, 5],
    [1.5, 5],
    [NaN, 5],
    [0, 1.5],
    [0, NaN],
    [0, 153],
    [0, Infinity],
  ])('開けない位置（%d、%d）は、例外にする', (position, reached) => {
    expect(() => openSession(GROWING, null, { position, reached })).toThrow(RangeError);
  });
  it('いちばん終わりの記録では、開ける', () => {
    expect(openSession(GROWING, null, { position: 152, reached: 152 }).reached).toBe(152);
  });
});

it('どの操作も、渡した Session を変えない。返した値は凍結してある（ENG-03）', () => {
  const session = after(GROWING, 4);
  const copy = { ...session };
  const compared = openSession(GROWING, company());
  const results = [step(session, 'month'), stepBack(session, 'month'), toFirstShortage(session), topUp(session), toDivergence(compared, 'cash'), toDivergence(session, 'cash')];
  const sessions = [seek(session, 3), reset(session), changeConditions(session, company()), changeConditions(session, company(), true), keepAsBefore(session), openSession(GROWING), openSession(GROWING, null, { position: 1, reached: 2 })];
  expect(session).toEqual(copy);
  expect([session, ...results, ...results.flatMap((move) => (move.ok ? [move.session] : [])), ...sessions].every(Object.isFrozen)).toBe(true);
});
