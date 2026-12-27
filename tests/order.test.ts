import { describe, expect, it } from 'vitest';
import { MONTH_ORDER, runInOrder } from '../src/engine/run';
import { company, MAN } from './helpers';

describe('入金と支払いの順（BIZ-01・BIZ-02、TST-02）', () => {
  it('支払いを入金より先にすると、「横ばいの会社」が 3 か月目に 40 不足する', () => {
    const { records, firstShortage } = runInOrder(company(), ['order', 'advance', 'deliver', 'borrow', 'pay-cost', 'repay', 'receive']);
    expect(records[firstShortage ?? 0]).toMatchObject({ kind: 'shortage', month: 3, amount: 40 * MAN, shortage: { payment: 'pay-cost', due: 80 * MAN, cash: 40 * MAN } });
  });

  it('決まった順では、「横ばいの会社」は不足しない', () => {
    expect(MONTH_ORDER).toEqual(['order', 'advance', 'deliver', 'receive', 'borrow', 'pay-cost', 'repay']);
    expect(runInOrder(company(), MONTH_ORDER).firstShortage).toBeNull();
  });
});
