// 記録の列の、帳簿と金額の誤りを探す（TST-02・06）。開発の月数によらない決まりだけを見る
import type { Account, Run } from '../src/engine';
import { profitOf } from './helpers';

/** 残高が、借方で増える科目 */
const DEBIT_SIDE: readonly Account[] = ['cash', 'receivable', 'workInProgress', 'costOfSales'];
const sumOf = (items: readonly { readonly amount: number }[]): number => items.reduce((sum, { amount }) => sum + amount, 0);

/** 記録の列の誤りを、すべて言葉で返す。エンジンの残高は使わず、仕訳だけから残高を足し直して比べる */
export function faultsOf({ records }: Run): string[] {
  const faults: string[] = [];
  const replayed: Record<Account, number> = { cash: 0, receivable: 0, workInProgress: 0, costOfSales: 0, payable: 0, advances: 0, loan: 0, capital: 0, sales: 0 };
  let [profit, topUps] = [0, 0];
  for (const { position, kind, amount, entry, shortage, state } of records) {
    const { balances, receivables, works, payables } = state;
    const check = (ok: boolean, name: string): void => {
      if (!ok) faults.push(`${position} ${kind}: ${name}`);
    };
    if (entry) {
      check(sumOf(entry.debit) === sumOf(entry.credit), '仕訳の貸借（ACC-01）');
      for (const line of entry.debit) replayed[line.account] += DEBIT_SIDE.includes(line.account) ? line.amount : -line.amount;
      for (const line of entry.credit) replayed[line.account] += DEBIT_SIDE.includes(line.account) ? -line.amount : line.amount;
    }
    check((entry === null) === (kind === 'order' || kind === 'late' || kind === 'shortage' || (kind === 'start' && amount === 0)), '仕訳の有無');
    check(JSON.stringify(Object.entries(balances).sort()) === JSON.stringify(Object.entries(replayed).sort()), '仕訳を足し直した残高');

    const { cash, receivable, workInProgress, payable, advances, loan, capital } = balances;
    check(cash === capital + profitOf(balances) - receivable - workInProgress + payable + advances + loan, 'ACC-02 の式');
    check(cash + receivable + workInProgress === payable + advances + loan + capital + profitOf(balances), '貸借対照表の左右');
    check(cash >= 0, '現金がマイナス（ENG-03）');
    check((shortage !== null) === (kind === 'shortage'), '不足の内訳の有無');
    if (shortage) check(shortage.cash === cash && shortage.due - shortage.cash === shortage.short && shortage.short === amount, '不足の、手元の現金・払う額・足りない額（BIZ-05）');
    // 万円で小数 2 桁までに収まる（設計書 4 章）
    check([amount, ...Object.values(balances), ...[...receivables, ...works, ...payables].map((lot) => lot.amount)].every((yen) => Number.isSafeInteger(yen) && yen % 100 === 0), '100 円の倍数（ENG-02）');
    check(receivable === sumOf(receivables) && workInProgress === sumOf(works) && payable === sumOf(payables), '売掛金・仕掛品・買掛金の内訳（ACC-04・05）');
    check(kind === 'deliver' ? profitOf(balances) > profit : profitOf(balances) === profit, '利益は納品だけで増える（DEF-02）');
    if (kind === 'top-up') topUps += amount;
    check(state.topUps === topUps, '足した元手の合計（BIZ-06）');
    profit = profitOf(balances);
  }
  return faults;
}
