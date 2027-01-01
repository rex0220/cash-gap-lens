import { describe, expect, it } from 'vitest';
import { createRun, type Run } from '../src/engine';
import { delayed, delayFaultsOf, describeDelayEnds } from './delays';
import { faultsOf } from './faults';
import { company } from './helpers';

describeDelayEnds(1);

describe('誤りを見つける道具の確かめ（TST-08）', () => {
  const [conditions, delay] = [company(), { deal: 1, months: 1 }];
  const [plain, run] = [createRun(conditions), delayed(conditions, delay)];
  const at = run.records.findIndex(({ kind }) => kind === 'late');
  const change = (position: number, changes: object): Run => ({ ...run, records: run.records.map((record) => (record.position === position ? { ...record, ...changes } : record)) });
  const withBalance = (position: number, changes: object): Run => change(position, { state: { ...run.records[position]!.state, balances: { ...run.records[position]!.state.balances, ...changes } } });

  it('正しい記録では、誤りが無い', () => {
    expect([at, faultsOf(run), delayFaultsOf(run, plain)]).toEqual([9, [], []]);
  });

  it('入金の遅れの額、利益、現金、代金の内訳だけを誤った記録を見つける', () => {
    expect(delayFaultsOf(change(at, { amount: 0 }), plain)).toEqual(['入金の遅れ（BIZ-14）']);
    expect(delayFaultsOf(withBalance(12, { sales: 0 }), plain)).toEqual(['12 pay-cost: 利益と、ほかの残高が、遅れで変わる（BIZ-16）']);
    expect(delayFaultsOf(withBalance(12, { cash: 100 }), plain)).toEqual(['12 pay-cost: 足した元手を除いた現金']);
    const [oldest, ...rest] = run.records[12]!.state.receivables;
    expect(delayFaultsOf(change(12, { state: { ...run.records[12]!.state, receivables: [...rest, oldest!] } }), plain)).toEqual(['12 pay-cost: まだ入っていない代金の内訳（ACC-04）']);
  });

  it('遅れの無い会社の記録を、遅れのある会社のものとして渡すと見つける', () => {
    expect(delayFaultsOf({ ...plain, conditions: run.conditions }, plain)).toEqual(['入金の遅れ（BIZ-14）', '遅れた入金（BIZ-15）', 'ほかの入金の月（BIZ-10）', 'ほかの入金の件数', '遅れた入金の順（BIZ-01）']);
  });
});
