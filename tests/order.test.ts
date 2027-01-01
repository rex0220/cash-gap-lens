import { describe, expect, it } from 'vitest';
import { MONTH_ORDER, runInOrder } from '../src/engine/run';
import { company, MAN } from './helpers';

describe('入金と支払いの順（BIZ-01・BIZ-02、TST-02）', () => {
  it('支払いを入金より先にすると、「横ばいの会社」が 3 か月目に 40 不足する', () => {
    const { records, firstShortage } = runInOrder(company(), ['order', 'advance', 'deliver', 'borrow', 'pay-cost', 'repay', 'receive']);
    expect(records[firstShortage ?? 0]).toMatchObject({ kind: 'shortage', month: 3, amount: 40 * MAN, shortage: { payment: 'pay-cost', due: 80 * MAN, cash: 40 * MAN } });
  });

  it('支払いを入金より先にすると、開発が 2 か月の会社も、足りなくなる。決まった順では、最少が 3 か月目の 0 で足りる（要件 7.1）', () => {
    const long = company({ developmentMonths: 2 });
    expect(runInOrder(long, ['order', 'advance', 'work', 'deliver', 'borrow', 'pay-cost', 'repay', 'receive']).firstShortage).not.toBeNull();
    expect(runInOrder(long, MONTH_ORDER).firstShortage).toBeNull();
  });

  it('決まった順では、「横ばいの会社」は不足しない', () => {
    expect(MONTH_ORDER).toEqual(['order', 'advance', 'work', 'deliver', 'receive-late', 'receive', 'borrow', 'pay-cost', 'repay']);
    expect(runInOrder(company(), MONTH_ORDER).firstShortage).toBeNull();
  });

  it('遅れた代金は、納品の後、その月の入金の前に入る。2 つの入金を支払いより後にすると、足りるはずの初めの元手 240 でも足りない（BIZ-02・15、要件 7.1）', () => {
    const late = company({ capital: 240 * MAN, delay: { deal: 1, months: 1 } });
    const run = runInOrder(late, MONTH_ORDER);
    expect(run.firstShortage).toBeNull();
    expect(run.records.filter(({ month }) => month === 4).map(({ kind, deal }) => [kind, deal])).toEqual([['order', 4], ['deliver', 4], ['receive-late', 1], ['receive', 2], ['pay-cost', 4]]);
    // 4 か月目の原価は、2 か月目の代金で払える。遅れた代金だけを後にしても足りるので、2 つとも後にして確かめる
    const after = runInOrder(late, ['order', 'advance', 'deliver', 'borrow', 'pay-cost', 'repay', 'receive-late', 'receive']);
    expect(after.records[after.firstShortage ?? 0]).toMatchObject({ kind: 'shortage', month: 4 });
  });
});
