import { describe, expect, it } from 'vitest';
import { type CashFlow, type Conditions, createRun, deliveryOf, gapOf, monthEndsOf, outcomeOf, type ProfitAndLoss, type Run, type Statements, statementsAt } from '../src/engine';
import { EXPERIMENTS } from '../src/samples';
import { company, ENDS, MAN, profitOf } from './helpers';

const runOf = (changes: Partial<Conditions> = {}): Run => createRun(company(changes));
const GROWING = runOf({ growth: 30 * MAN });
/** 中の数を、すべて万円に直す */
const inMan = (value: object): unknown => JSON.parse(JSON.stringify(value), (_, inner: unknown) => (typeof inner === 'number' ? inner / MAN : inner));
const endOf = (run: Run, month: number): number => monthEndsOf(run)[month - 1]?.position ?? Number.NaN;

const flow = (
  opening: number,
  [advances, receipts, costPayments, operating]: [number, number, number, number],
  [capital, borrowed, repaid, financing]: [number, number, number, number],
  closing: number,
): CashFlow => ({
  opening,
  operating: { advances, receipts, costPayments, total: operating },
  financing: { capital, borrowed, repaid, total: financing },
  closing,
});

describe('3 つの表を、手で計算した値と比べる（ACC-03）', () => {
  it('伸びる会社の、初めの不足（記録 10）', () => {
    expect(inMan(statementsAt(GROWING, 10))).toEqual({
      profitAndLoss: { month: { sales: 160, costOfSales: 128, profit: 32 }, total: { sales: 390, costOfSales: 312, profit: 78 } },
      balanceSheet: {
        assets: { cash: 116, receivable: 290, workInProgress: 0, total: 406 },
        liabilities: { payable: 128, advances: 0, loan: 0, total: 128 },
        equity: { capital: 200, profit: 78, total: 278 },
      },
      cashFlow: { month: flow(16, [0, 100, 0, 100], [0, 0, 0, 0], 116), total: flow(0, [0, 100, -184, -84], [200, 0, 0, 200], 116) },
    });
  });

  it('足りない 12 を足して払った後（記録 12）。足した元手は、財務に入る', () => {
    const { balanceSheet, cashFlow } = statementsAt(GROWING, 12);
    expect(inMan(balanceSheet.equity)).toEqual({ capital: 212, profit: 78, total: 290 });
    expect(inMan(cashFlow)).toEqual({ month: flow(16, [0, 100, -128, -28], [12, 0, 0, 12], 0), total: flow(0, [0, 100, -312, -212], [212, 0, 0, 212], 0) });
  });

  it('月の途中では、そこまでに起きたことだけが入る。納品の直後（記録 8）は、利益だけが増えている', () => {
    const { profitAndLoss, cashFlow } = statementsAt(GROWING, 8);
    expect(inMan(profitAndLoss.month)).toEqual({ sales: 160, costOfSales: 128, profit: 32 });
    expect(inMan(cashFlow.month)).toEqual(flow(16, [0, 0, 0, 0], [0, 0, 0, 0], 16));
  });

  it('始まり（記録 0）では、損益は 0、現金の動きは初めの元手だけ', () => {
    const none = { sales: 0, costOfSales: 0, profit: 0 };
    const start = flow(0, [0, 0, 0, 0], [200, 0, 0, 200], 200);
    expect(inMan(statementsAt(GROWING, 0))).toMatchObject({ profitAndLoss: { month: none, total: none }, cashFlow: { month: start, total: start } });
  });

  it('前金・借入・返済のある会社', () => {
    // 横ばい、前金 30、3 か月目に 100 借り、4 か月目に返す。月末の現金は 150、100、220、140
    const run = runOf({ advanceRate: 30, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 4 } });
    const months = [1, 2, 3, 4].map((month) => inMan(statementsAt(run, endOf(run, month)).cashFlow.month));
    expect(months).toEqual([
      flow(200, [30, 0, -80, -50], [0, 0, 0, 0], 150),
      flow(150, [30, 0, -80, -50], [0, 0, 0, 0], 100),
      flow(100, [30, 70, -80, 20], [0, 100, 0, 100], 220),
      flow(220, [30, 70, -80, 20], [0, 0, -100, -100], 140),
    ]);
    // 前金を受け取った直後（納品の前）は、前受金が 30
    const advance = run.records.find(({ kind }) => kind === 'advance')?.position ?? 0;
    expect(inMan(statementsAt(run, advance).balanceSheet.liabilities)).toEqual({ payable: 0, advances: 30, loan: 0, total: 30 });
    expect(inMan(statementsAt(run, endOf(run, 3)).balanceSheet.liabilities)).toEqual({ payable: 0, advances: 0, loan: 100, total: 100 });
  });
});

describe('表どうしが、いつも合う（ACC-03、GEN-02）', () => {
  /** 合わない所の名前。`previous` は、期の始めの表 */
  function faultsOf({ profitAndLoss, balanceSheet: { assets, liabilities, equity }, cashFlow }: Statements, previous: Statements | null): string[] {
    const checks: [string, boolean][] = [
      ['貸借対照表の左右', assets.total === liabilities.total + equity.total],
      ['貸借対照表の合計', assets.total === assets.cash + assets.receivable + assets.workInProgress && liabilities.total === liabilities.payable + liabilities.advances + liabilities.loan && equity.total === equity.capital + equity.profit],
      ['損益計算書と貸借対照表の利益', profitAndLoss.total.profit === equity.profit],
      ['現金の動きの始め', cashFlow.total.opening === 0 && cashFlow.month.opening === (previous?.balanceSheet.assets.cash ?? 0)],
    ];
    for (const [name, pl, cash, from] of [['月', profitAndLoss.month, cashFlow.month, previous], ['累計', profitAndLoss.total, cashFlow.total, null]] as const) {
      const [before, debts] = [from?.balanceSheet, from?.balanceSheet.liabilities];
      // 営業の現金を、利益と残高の増え方から、別に求める
      const operating =
        pl.profit - (assets.receivable - (before?.assets.receivable ?? 0)) - (assets.workInProgress - (before?.assets.workInProgress ?? 0)) + (liabilities.payable - (debts?.payable ?? 0)) + (liabilities.advances - (debts?.advances ?? 0));
      const financing = equity.capital - (before?.equity.capital ?? 0) + (liabilities.loan - (debts?.loan ?? 0));
      checks.push(
        [`${name}の損益の引き算`, pl.profit === pl.sales - pl.costOfSales],
        [`${name}の営業の現金`, cash.operating.total === operating && operating === cash.operating.advances + cash.operating.receipts + cash.operating.costPayments],
        [`${name}の財務の現金`, cash.financing.total === financing && financing === cash.financing.capital + cash.financing.borrowed + cash.financing.repaid],
        [`${name}の現金の終わり`, cash.closing === assets.cash && cash.opening + cash.operating.total + cash.financing.total === cash.closing],
        [`${name}の符号`, cash.operating.costPayments <= 0 && cash.financing.repaid <= 0 && Math.min(cash.operating.advances, cash.operating.receipts, cash.financing.capital, cash.financing.borrowed) >= 0],
      );
    }
    return checks.filter(([, ok]) => !ok).map(([name]) => name);
  }
  const endBefore = (run: Run, month: number): Statements | null => {
    if (month === 0) return null;
    return statementsAt(run, month === 1 ? 0 : endOf(run, month - 1));
  };

  it.each(EXPERIMENTS)('実験 $id の、すべての記録', ({ conditions }) => {
    const run = createRun(conditions);
    expect(run.records.flatMap(({ position, month }) => faultsOf(statementsAt(run, position), endBefore(run, month)).map((fault) => `${position} ${fault}`))).toEqual([]);
  });

  it.each([1, 6, 12])('%d か月目の代金が遅れる会社の、すべての記録。遅れた入金は、営業の「入金」に入る（BIZ-15、設計書 8.7）', (deal) => {
    for (const changes of [{}, { growth: 30 * MAN, advanceRate: 30, developmentMonths: 3, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 } }]) {
      const run = runOf({ ...changes, delay: { deal, months: 2 } });
      expect(run.records.flatMap(({ position, month }) => faultsOf(statementsAt(run, position), endBefore(run, month)).map((fault) => `${position} ${fault}`))).toEqual([]);
    }
  });

  it('範囲の端の組み合わせの、すべての月末と、初めの不足', () => {
    const faults: string[] = [];
    let count = 0;
    for (const conditions of ENDS) {
      const run = createRun(conditions);
      const positions = [...monthEndsOf(run).map(({ position }) => position), ...(run.firstShortage === null ? [] : [run.firstShortage])];
      for (const position of positions) {
        count += 1;
        for (const fault of faultsOf(statementsAt(run, position), endBefore(run, run.records[position]?.month ?? 0))) faults.push(`${JSON.stringify(conditions)} ${position} ${fault}`);
      }
    }
    expect(faults.slice(0, 5)).toEqual([]);
    expect(count).toBeGreaterThan(24_000);
  });

  it('月ごとの値を足すと、累計になる', () => {
    const run = runOf({ growth: 30 * MAN, advanceRate: 10, loan: { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 } });
    const all = [0, ...monthEndsOf(run).map(({ position }) => position)].map((position) => statementsAt(run, position));
    const sum = (read: (pl: ProfitAndLoss, cash: CashFlow) => number): number => all.reduce((total, { profitAndLoss, cashFlow }) => total + read(profitAndLoss.month, cashFlow.month), 0);
    const { profitAndLoss, cashFlow } = statementsAt(run, run.records.length - 1);
    expect([sum((pl) => pl.sales), sum((pl) => pl.costOfSales), sum((pl) => pl.profit)]).toEqual([profitAndLoss.total.sales, profitAndLoss.total.costOfSales, profitAndLoss.total.profit]);
    expect([sum((_, cash) => cash.operating.total), sum((_, cash) => cash.financing.total)]).toEqual([cashFlow.total.operating.total, cashFlow.total.financing.total]);
  });
});

describe('すき間（ACC-02）', () => {
  it('伸びる会社の初めの不足では、すき間 162 = 売掛金 290 − 買掛金 128', () => {
    const state = GROWING.records[10]?.state;
    expect(state && inMan(gapOf(state))).toEqual({ capitalAndProfit: 278, cash: 116, gap: 162, receivable: 290, workInProgress: 0, payable: 128, advances: 0, loan: 0 });
  });

  it('範囲の端の、すべての記録で、4 つの分がすき間と合う。借りた分だけ現金が多ければ、マイナスになる', () => {
    let [wrong, negative] = [0, 0];
    for (const { records } of ENDS.map((conditions) => createRun(conditions)))
      for (const { state } of records) {
        const { capitalAndProfit, cash, gap, receivable, workInProgress, payable, advances, loan } = gapOf(state);
        if (gap !== capitalAndProfit - cash || gap !== receivable + workInProgress - payable - advances - loan || cash !== state.balances.cash || capitalAndProfit !== state.balances.capital + profitOf(state.balances)) wrong += 1;
        if (gap < 0) negative += 1;
      }
    expect(wrong).toBe(0);
    expect(negative).toBeGreaterThan(0);
  });
});

describe('月末の一覧と、結末（7.1、AD-13）', () => {
  it('月末は 36 件。どれも、その月の最後の記録', () => {
    const ends = monthEndsOf(GROWING);
    expect(ends.map(({ month }) => month)).toEqual(Array.from({ length: 36 }, (_, index) => index + 1));
    for (const { month, position } of ends) expect(GROWING.records.filter((record) => record.month === month).at(-1)?.position).toBe(position);
    expect(inMan(ends[1] ?? {})).toMatchObject({ cash: 16, profit: 46, receivable: 230 });
  });

  it('不足する会社の最少の現金は、その月より前の月末から選ぶ', () => {
    const { shortage, lowestCash } = outcomeOf(GROWING);
    expect(shortage).toBe(GROWING.records[10]);
    expect(lowestCash).toEqual({ amount: 16 * MAN, months: [2] });
  });

  it('1 か月目に不足すれば、最少の現金は無い', () => {
    const { shortage, lowestCash } = outcomeOf(runOf({ capital: 0 }));
    expect([shortage?.month, lowestCash]).toEqual([1, null]);
  });

  it('月の途中や、初めの元手のほうが少なくても、月末だけで数える（P5）', () => {
    // 元手 50、当月末の入金: 現金は初めの 50 がいちばん少ないが、月末では 1 か月目の 70
    expect(outcomeOf(runOf({ capital: 50 * MAN, receiptLag: 0 })).lowestCash).toEqual({ amount: 70 * MAN, months: [1] });
  });
});

describe('納品の記録と、範囲の外（ACC-04、STP-04）', () => {
  it('まだ入金されていない売上から、その納品の記録が分かる', () => {
    const lots = GROWING.records[10]?.state.receivables ?? [];
    expect(lots.map(({ deal }) => deliveryOf(GROWING, deal))).toEqual([5, 8]);
    expect(GROWING.records[5]).toMatchObject({ kind: 'deliver', month: 2, amount: 130 * MAN });
  });

  it.each([-1, 1.5, 153, Number.NaN])('無い番号の記録 %d は、例外にする', (position) => {
    expect(() => statementsAt(GROWING, position)).toThrow(RangeError);
  });

  it.each([0, 37, 1.5])('無い月の納品 %d は、例外にする', (deal) => {
    expect(() => deliveryOf(GROWING, deal)).toThrow(RangeError);
  });
});

it('読み出した値は、中まで凍結してある（ENG-03）', () => {
  const statements = statementsAt(GROWING, 10);
  const values = [statements, statements.cashFlow.month.operating, statements.balanceSheet.assets, monthEndsOf(GROWING), monthEndsOf(GROWING)[0], outcomeOf(GROWING), outcomeOf(GROWING).lowestCash?.months];
  expect(values.map(Object.isFrozen)).toEqual(values.map(() => true));
});
