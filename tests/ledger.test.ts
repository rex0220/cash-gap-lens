import { describe, expect, it } from 'vitest';
import { type Balances, deliverEntry, ENTRIES, type Entry, NO_BALANCES, post } from '../src/engine/ledger';

/** 仕訳を「借方 / 貸方」の文字列にする */
const text = ({ debit, credit }: Entry): string => [debit, credit].map((lines) => lines.map(({ account, amount }) => `${account} ${amount}`).join(', ')).join(' / ');
/** 書いた科目のほかは 0 の残高 */
const balances = (some: Partial<Balances>): Balances => ({ ...NO_BALANCES, ...some });
/** ACC-02 の式の、左と右の差 */
const gapInEquation = ({ cash, capital, sales, costOfSales, receivable, workInProgress, payable, advances, loan }: Balances): number =>
  cash - (capital + (sales - costOfSales) - receivable - workInProgress + payable + advances + loan);
/** どの科目からも引ける、ACC-02 の成り立つ残高 */
const RICH = balances({ cash: 900, receivable: 500, workInProgress: 150, costOfSales: 400, payable: 450, advances: 200, loan: 100, capital: 700, sales: 500 });

const ALL: [name: string, entry: Entry, expected: string, changes: Partial<Balances>][] = [
  ['始まり（元手）', ENTRIES.start(50), 'cash 50 / capital 50', { cash: 950, capital: 750 }],
  ['前金の入金', ENTRIES.advance(50), 'cash 50 / advances 50', { cash: 950, advances: 250 }],
  [
    '納品（前金なし）',
    deliverEntry({ sales: 100, cost: 80, advance: 0 }, 'payable'),
    'receivable 100, costOfSales 80 / sales 100, payable 80',
    { receivable: 600, costOfSales: 480, sales: 600, payable: 530 },
  ],
  [
    '納品（前金あり）',
    deliverEntry({ sales: 100, cost: 80, advance: 30 }, 'payable'),
    'advances 30, receivable 70, costOfSales 80 / sales 100, payable 80',
    { advances: 170, receivable: 570, costOfSales: 480, sales: 600, payable: 530 },
  ],
  ['開発を進める', ENTRIES.work(50), 'workInProgress 50 / payable 50', { workInProgress: 200, payable: 500 }],
  [
    '開発が 2 か月以上の納品（前金なし）',
    deliverEntry({ sales: 100, cost: 80, advance: 0 }, 'workInProgress'),
    'receivable 100, costOfSales 80 / sales 100, workInProgress 80',
    { receivable: 600, costOfSales: 480, sales: 600, workInProgress: 70 },
  ],
  [
    '開発が 2 か月以上の納品（前金あり）',
    deliverEntry({ sales: 100, cost: 80, advance: 30 }, 'workInProgress'),
    'advances 30, receivable 70, costOfSales 80 / sales 100, workInProgress 80',
    { advances: 170, receivable: 570, costOfSales: 480, sales: 600, workInProgress: 70 },
  ],
  ['月末の入金', ENTRIES.receive(50), 'cash 50 / receivable 50', { cash: 950, receivable: 450 }],
  ['借入', ENTRIES.borrow(50), 'cash 50 / loan 50', { cash: 950, loan: 150 }],
  ['原価の支払い', ENTRIES['pay-cost'](50), 'payable 50 / cash 50', { payable: 400, cash: 850 }],
  ['借入の返済', ENTRIES.repay(50), 'loan 50 / cash 50', { loan: 50, cash: 850 }],
  ['足した元手', ENTRIES['top-up'](50), 'cash 50 / capital 50', { cash: 950, capital: 750 }],
];

describe('取引ごとの仕訳（ACC-01、設計書 3.3・6.4 の表）', () => {
  it('表の取引を、すべて確かめている', () => {
    expect(ALL).toHaveLength(Object.keys(ENTRIES).length + 4);
  });

  it.each(ALL)('%s', (_, entry, expected, changes) => {
    expect(text(entry)).toBe(expected);
    expect(post(RICH, entry)).toEqual({ ...RICH, ...changes });
  });

  it.each(ALL)('%s の後も、ACC-02 の式が成り立つ', (_, entry) => {
    expect(gapInEquation(RICH)).toBe(0);
    expect(gapInEquation(post(RICH, entry))).toBe(0);
  });

  it.each(['payable', 'workInProgress'] as const)('納品では、利益が「売上 − 原価」だけ増え、現金は動かない（BIZ-01、AD-14）: 原価は %s', (costFrom) => {
    const after = post(RICH, deliverEntry({ sales: 100, cost: 80, advance: 30 }, costFrom));
    expect(after.sales - after.costOfSales - (RICH.sales - RICH.costOfSales)).toBe(20);
    expect(after.cash).toBe(RICH.cash);
  });
});

describe('成り立たない仕訳は例外にする（ACC-01、ENG-03）', () => {
  it.each<[string, Entry, RegExp]>([
    ['貸借が合わない', { debit: [{ account: 'cash', amount: 100 }], credit: [{ account: 'sales', amount: 99 }] }, /借方 100 と貸方 99/],
    ['片側だけ', { debit: [{ account: 'cash', amount: 100 }], credit: [] }, /借方 100 と貸方 0/],
    ['行が無い', { debit: [], credit: [] }, /行がありません/],
    ['0 円', ENTRIES.start(0), /1 円以上の整数/],
    ['マイナスの額', ENTRIES.start(-1), /1 円以上の整数/],
    ['端数', ENTRIES.start(0.5), /1 円以上の整数/],
    ['NaN', ENTRIES.start(Number.NaN), /1 円以上の整数/],
    ['無限大', ENTRIES.start(Number.POSITIVE_INFINITY), /1 円以上の整数/],
    ['現金がマイナスになる支払い', ENTRIES['pay-cost'](RICH.cash + 1), /残高/],
    ['無い売掛金の入金', ENTRIES.receive(RICH.receivable + 1), /残高が、0 円以上の整数ではありません: receivable -1/],
    ['正しく表せない大きさの残高', ENTRIES.start(Number.MAX_SAFE_INTEGER), /残高/],
    ['かけた原価より多い、仕掛品の納品', deliverEntry({ sales: 200, cost: 151, advance: 0 }, 'workInProgress'), /残高が、0 円以上の整数ではありません: workInProgress -1/],
  ])('%s', (_, entry, message) => {
    expect(() => post(RICH, entry)).toThrow(message);
  });

  it('現金を使い切る支払いは、できる（BIZ-05）', () => {
    const before = balances({ cash: 80, payable: 80 });
    expect(post(before, ENTRIES['pay-cost'](80))).toEqual(NO_BALANCES);
    expect(() => post(balances({ cash: 79, payable: 80 }), ENTRIES['pay-cost'](80))).toThrow(/cash -1/);
  });
});

describe('残高は書き換えない（ENG-03）', () => {
  it('成功しても、例外になっても、元の残高は変わらない', () => {
    const before = { ...RICH };
    post(before, ENTRIES['pay-cost'](50));
    expect(() => post(before, ENTRIES['pay-cost'](901))).toThrow();
    expect(before).toEqual(RICH);
  });

  it('返した残高と仕訳は、中まで凍結してある', () => {
    const entry = deliverEntry({ sales: 100, cost: 80, advance: 30 }, 'payable');
    expect([post(RICH, entry), NO_BALANCES, entry, entry.debit, entry.credit, ...entry.debit, ...entry.credit].every(Object.isFrozen)).toBe(true);
  });
});
