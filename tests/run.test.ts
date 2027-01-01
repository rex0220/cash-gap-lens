import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type Kind, type TransactionRecord } from '../src/engine';
import { company, conditions, MAN, profitOf } from './helpers';

const recordsOf = (changes: Partial<Conditions> = {}): readonly TransactionRecord[] => createRun(company(changes)).records;
const inMonth = (records: readonly TransactionRecord[], month: number): TransactionRecord[] => records.filter((record) => record.month === month);
const kindsOf = (records: readonly TransactionRecord[]): Kind[] => records.map(({ kind }) => kind);
const ofKind = (records: readonly TransactionRecord[], kind: Kind): TransactionRecord[] => records.filter((record) => record.kind === kind);
const at = (records: readonly TransactionRecord[], position: number): TransactionRecord => {
  const record = records[position];
  if (!record) throw new Error(`記録がありません: ${position}`);
  return record;
};
const last = (records: readonly TransactionRecord[]): TransactionRecord => at(records, records.length - 1);
const MONTHS = Array.from({ length: 36 }, (_, index) => index + 1);

/** 伸びる会社（要件 7.1） */
const GROWING = { growth: 30 * MAN };

describe('1 か月の取引の順（BIZ-01・BIZ-02）', () => {
  it('前金と借入のある会社の、初めの 4 か月', () => {
    const records = recordsOf({ capital: 1000 * MAN, advanceRate: 30, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 4 } });
    expect([0, 1, 2, 3, 4].map((month) => kindsOf(inMonth(records, month)))).toEqual([
      ['start'],
      ['order', 'advance', 'deliver', 'pay-cost'],
      ['order', 'advance', 'deliver', 'pay-cost'],
      ['order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost'],
      ['order', 'advance', 'deliver', 'receive', 'pay-cost', 'repay'],
    ]);
  });

  it('36 か月の終わりまで動き、番号は 0 から続き、月は戻らない（ENG-04）', () => {
    const records = recordsOf(GROWING);
    expect(records.map(({ position }) => position)).toEqual(records.map((_, index) => index));
    expect([...new Set(records.map(({ month }) => month))]).toEqual([0, ...MONTHS]);
    expect(records.every(({ month }, index) => index === 0 || month >= at(records, index - 1).month)).toBe(true);
  });

  it('額が 0 の取引は飛ばす', () => {
    const months = (kind: Kind, changes: Partial<Conditions>): number[] => ofKind(recordsOf(changes), kind).map(({ month }) => month);
    expect(months('advance', {})).toEqual([]);
    expect(months('advance', { advanceRate: 10 })).toEqual(MONTHS);
    expect(months('receive', { receiptLag: 2 })).toEqual(MONTHS.slice(2));
    expect(months('receive', { receiptLag: 1 })).toEqual(MONTHS.slice(1));
    expect(months('receive', { receiptLag: 0 })).toEqual(MONTHS);
    expect(months('pay-cost', { paymentLag: 1 })).toEqual(MONTHS.slice(1));
    expect(months('pay-cost', { paymentLag: 0 })).toEqual(MONTHS);
    expect([...months('borrow', {}), ...months('repay', {})]).toEqual([]);
    const loan = { amount: 1 * MAN, borrowMonth: 35, repayMonth: 36 };
    expect([...months('borrow', { loan }), ...months('repay', { loan })]).toEqual([35, 36]);
  });

  it('元手が 0 でも、始まりの記録はある。仕訳は無い（AD-08）', () => {
    const start = at(recordsOf({ capital: 0 }), 0);
    expect([start.kind, start.month, start.amount, start.entry, start.state.balances.cash]).toEqual(['start', 0, 0, null, 0]);
  });
});

describe('取引の額（BIZ-03・BIZ-04）', () => {
  it('売上は伸びの額ずつ増え、原価と前金は、その割合になる', () => {
    const records = recordsOf({ capital: 1000 * MAN, growth: 7 * MAN, costRate: 81, advanceRate: 30 });
    const amounts = (kind: Kind, month: number): number[] => ofKind(inMonth(records, month), kind).map(({ amount }) => amount);
    // 1 か月目は 100 万円、4 か月目は 121 万円、36 か月目は 345 万円
    expect([1, 4, 36].map((month) => amounts('order', month))).toEqual([[1_000_000], [1_210_000], [3_450_000]]);
    expect([1, 4, 36].map((month) => amounts('deliver', month))).toEqual([[1_000_000], [1_210_000], [3_450_000]]);
    expect([1, 4, 36].map((month) => amounts('advance', month))).toEqual([[300_000], [363_000], [1_035_000]]);
    expect([1, 4, 36].map((month) => amounts('pay-cost', month))).toEqual([[810_000], [980_100], [2_794_500]]);
    // 4 か月目に入るのは、2 か月目の 107 万円から前金を引いた残り
    expect(amounts('receive', 4)).toEqual([749_000]);
  });

  it('前金は、受注した月に前受金になり、納品で売上に変わる', () => {
    const [, advance, deliver] = inMonth(recordsOf({ advanceRate: 30 }), 1);
    expect(advance?.state.balances).toMatchObject({ cash: 230 * MAN, advances: 30 * MAN, sales: 0 });
    expect(deliver?.state.balances).toMatchObject({ cash: 230 * MAN, advances: 0, receivable: 70 * MAN, sales: 100 * MAN });
  });

  it('納品で、利益は「売上 − 原価」だけ増え、現金は動かない（AD-14）', () => {
    const records = recordsOf(GROWING);
    const [before, after] = [at(records, 7).state.balances, at(records, 8).state.balances];
    expect(at(records, 8).kind).toBe('deliver');
    expect([profitOf(after) - profitOf(before), after.cash - before.cash]).toEqual([32 * MAN, 0]);
  });
});

describe('伸びる会社の、初めの 3 か月（要件 7.1、設計書 3.4 の表）', () => {
  // 手で計算した値。単位は万円: 種類、額、現金、売掛金、買掛金、利益の累計、元手
  const EXPECTED: [Kind, ...number[]][] = [
    ['start', 200, 200, 0, 0, 0, 200],
    ['order', 100, 200, 0, 0, 0, 200],
    ['deliver', 100, 200, 100, 80, 20, 200],
    ['pay-cost', 80, 120, 100, 0, 20, 200],
    ['order', 130, 120, 100, 0, 20, 200],
    ['deliver', 130, 120, 230, 104, 46, 200],
    ['pay-cost', 104, 16, 230, 0, 46, 200],
    ['order', 160, 16, 230, 0, 46, 200],
    ['deliver', 160, 16, 390, 128, 78, 200],
    ['receive', 100, 116, 290, 128, 78, 200],
    ['shortage', 12, 116, 290, 128, 78, 200],
    ['top-up', 12, 128, 290, 128, 78, 212],
    ['pay-cost', 128, 0, 290, 0, 78, 212],
  ];

  it('記録 0〜12 の値が、すべて合う', () => {
    const actual = recordsOf(GROWING)
      .slice(0, EXPECTED.length)
      .map(({ kind, amount, state: { balances } }) => [
        kind,
        ...[amount, balances.cash, balances.receivable, balances.payable, profitOf(balances), balances.capital].map((yen) => yen / MAN),
      ]);
    expect(actual).toEqual(EXPECTED);
  });

  it('初めの不足は記録 10。足りない額、できなかった支払い、まだ入金されていない売上が分かる（BIZ-05、ACC-04）', () => {
    const { records, firstShortage } = createRun(company(GROWING));
    expect(firstShortage).toBe(10);
    const { deal, entry, shortage, state } = at(records, 10);
    expect([deal, entry]).toEqual([3, null]);
    expect(shortage).toEqual({ payment: 'pay-cost', due: 128 * MAN, cash: 116 * MAN, short: 12 * MAN });
    expect(state.receivables).toEqual([
      { deal: 2, amount: 130 * MAN },
      { deal: 3, amount: 160 * MAN },
    ]);
    expect([state.payables, state.works]).toEqual([[{ deal: 3, month: 3, amount: 128 * MAN }], []]);
  });

  it('不足が無ければ、firstShortage は null', () => {
    expect(createRun(company()).firstShortage).toBeNull();
  });
});

describe('どの注文の分か（ACC-04、AD-05）', () => {
  it.each([0, 1, 2])('入金は、%d か月前の納品の分。額は、その納品の売掛金と同じ', (receiptLag) => {
    const records = recordsOf({ ...GROWING, advanceRate: 20, receiptLag });
    const receipts = ofKind(records, 'receive');
    expect(receipts.map(({ month, deal }) => month - (deal ?? 0))).toEqual(receipts.map(() => receiptLag));
    for (const { deal, amount } of receipts) {
      const delivery = ofKind(records, 'deliver').find((record) => record.deal === deal);
      expect(delivery?.entry?.debit).toContainEqual({ account: 'receivable', amount });
    }
  });

  it.each([0, 1])('原価の支払いは、%d か月前の納品の分。額は、その納品の買掛金と同じ', (paymentLag) => {
    const records = recordsOf({ ...GROWING, paymentLag });
    const payments = ofKind(records, 'pay-cost');
    expect(payments.map(({ month, deal }) => month - (deal ?? 0))).toEqual(payments.map(() => paymentLag));
    for (const { deal, amount } of payments) {
      const delivery = ofKind(records, 'deliver').find((record) => record.deal === deal);
      expect(delivery?.entry?.credit).toContainEqual({ account: 'payable', amount });
    }
  });

  it('入金と支払いが済んだ分は、内訳から消える。36 か月目の後には、最後の 2 か月の売掛金が残る', () => {
    const { receivables, payables } = last(recordsOf(GROWING)).state;
    expect(receivables.map(({ deal }) => deal)).toEqual([35, 36]);
    expect(payables).toEqual([]);
  });

  it('注文によらない取引の deal は null', () => {
    const records = recordsOf({ capital: 0, loan: { amount: 100 * MAN, borrowMonth: 1, repayMonth: 2 } });
    for (const kind of ['start', 'borrow', 'repay', 'top-up'] as const) {
      const found = ofKind(records, kind);
      expect([kind, found.length > 0, found.every(({ deal }) => deal === null)]).toEqual([kind, true, true]);
    }
  });
});

describe('不足と、足した元手（BIZ-05・BIZ-06、TST-02）', () => {
  it('不足の前後で、帳簿も内訳も変わらない', () => {
    const records = recordsOf(GROWING);
    const shortages = ofKind(records, 'shortage');
    expect(shortages).toHaveLength(5);
    for (const { position, state } of shortages) expect(state).toEqual(at(records, position - 1).state);
  });

  it('不足の次は、足りない額ちょうどの元手。その次に支払い、現金は 0 になる', () => {
    const records = recordsOf(GROWING);
    for (const { position, amount, shortage } of ofKind(records, 'shortage')) {
      const [topUp, payment] = [at(records, position + 1), at(records, position + 2)];
      expect([topUp.kind, topUp.amount, topUp.state.balances.cash]).toEqual(['top-up', amount, shortage?.due]);
      expect([payment.kind, payment.amount, payment.state.balances.cash]).toEqual([shortage?.payment, shortage?.due, 0]);
    }
  });

  it('伸びる会社では、3〜7 か月目に 12・22・16・10・4 を足し、合計は 64（要件 7.1）', () => {
    const records = recordsOf(GROWING);
    expect(ofKind(records, 'top-up').map(({ month, amount, state }) => [month, amount / MAN, state.topUps / MAN])).toEqual([
      [3, 12, 12],
      [4, 22, 34],
      [5, 16, 50],
      [6, 10, 60],
      [7, 4, 64],
    ]);
    expect([last(records).state.topUps, last(records).state.balances.capital]).toEqual([64 * MAN, 264 * MAN]);
  });

  it('1 か月に 2 回（原価と返済で）不足することがある', () => {
    // 1 か月目: 100 借りて、原価 80 を払い、残り 20。2 か月目: 原価 80 に 60 足りず、返済 100 に 100 足りない
    const records = recordsOf({ capital: 0, loan: { amount: 100 * MAN, borrowMonth: 1, repayMonth: 2 } });
    expect(kindsOf(inMonth(records, 1))).toEqual(['order', 'deliver', 'borrow', 'pay-cost']);
    expect(kindsOf(inMonth(records, 2))).toEqual(['order', 'deliver', 'shortage', 'top-up', 'pay-cost', 'shortage', 'top-up', 'repay']);
    expect(ofKind(inMonth(records, 2), 'shortage').map(({ deal, shortage }) => [deal, shortage])).toEqual([
      [2, { payment: 'pay-cost', due: 80 * MAN, cash: 20 * MAN, short: 60 * MAN }],
      [null, { payment: 'repay', due: 100 * MAN, cash: 0, short: 100 * MAN }],
    ]);
  });

  it('現金がちょうど足りれば、不足ではない。1 万円少なければ不足する', () => {
    // 伸び 0 では、2 か月目の終わりまでに 160 払う
    expect(createRun(company({ capital: 160 * MAN })).firstShortage).toBeNull();
    const { records, firstShortage } = createRun(company({ capital: 159 * MAN }));
    expect(at(records, firstShortage ?? 0)).toMatchObject({ month: 2, amount: 1 * MAN });
  });
});

describe('同じ条件なら同じ結果で、返した値は変わらない（ENG-02・ENG-03）', () => {
  const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };

  it('2 回作ると、すべての値が同じ', () => {
    expect(createRun(company({ ...GROWING, loan }))).toEqual(createRun(company({ ...GROWING, loan })));
  });

  it('渡した条件を写して持つ。渡した値は凍結せず、後で書き換えられても変わらない', () => {
    const [late, inner] = [{ deal: 6, months: 1 }, { ...loan }];
    const mine = conditions({ ...GROWING, delay: late, loan: inner }) as unknown as { -readonly [Key in keyof Conditions]: Conditions[Key] };
    const run = createRun(mine);
    expect([mine, late, inner].some(Object.isFrozen)).toBe(false);
    mine.growth = 0;
    late.deal = 1;
    inner.amount = 0;
    expect(run.conditions).toEqual(company({ ...GROWING, delay: { deal: 6, months: 1 }, loan }));
  });

  it('記録・仕訳・状態・内訳まで凍結してある', () => {
    const run = createRun(company(GROWING));
    const { entry, state } = at(run.records, 8);
    const values = [run, run.conditions, run.records, at(run.records, 8), entry, entry?.debit, state, state.balances, state.receivables, state.receivables[0], at(run.records, 10).shortage];
    expect(values.map(Object.isFrozen)).toEqual(values.map(() => true));
  });

  it('端数の出る条件は、例外にする（検査を通っていない値）', () => {
    expect(() => createRun({ ...company(), costRate: 33.333_33 })).toThrow(/1 円以上の整数/);
  });
});
