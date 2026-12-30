import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, parseConditions } from '../src/engine';
import { faultsOf } from './faults';
import { company, ENDS, MAN } from './helpers';

describe('範囲の端どうしの、すべての組み合わせ（TST-02、DEF-01）', () => {
  const runs = ENDS.map((conditions) => createRun(conditions));
  const total = runs.reduce((sum, { records }) => sum + records.length, 0);

  it('組み合わせは 672 通り。不足する条件も、しない条件も入っている', () => {
    expect(new Set(ENDS.map((conditions) => JSON.stringify(conditions))).size).toBe(672);
    expect(new Set(runs.map(({ firstShortage }) => firstShortage === null)).size).toBe(2);
    expect(total).toBeGreaterThan(100_000);
  });

  it('どの記録の後でも、貸借・ACC-02・内訳が合い、現金がマイナスにならず、端数が出ない（ACC-01・ACC-02、ENG-02・ENG-03）', () => {
    expect(runs.flatMap((run, index) => faultsOf(run).slice(0, 3).map((fault) => `${JSON.stringify(ENDS[index])} ${fault}`))).toEqual([]);
  });

  it('記録は、257 件を超えない（STP-06）', () => {
    expect(Math.max(...runs.map(({ records }) => records.length))).toBeLessThanOrEqual(257);
  });

  it('もう一度作っても、すべての値が同じ（ENG-02）', () => {
    expect(ENDS.filter((conditions, index) => JSON.stringify(createRun(conditions)) !== JSON.stringify(runs[index]))).toEqual([]);
  });

  it('足した合計を初めの元手に足すと、不足せず、いちばん少ない現金がちょうど 0 になる。100 円でも少ないと、不足する（BIZ-06、Q1）', () => {
    // 必要な元手は計算の結果なので、条件として入れられる範囲（1 万円きざみ、1,000 万円まで）に収まらないことがある。検査を通さずに渡す（設計書 3.7）
    const wrong: Conditions[] = [];
    let [count, outside] = [0, 0];
    for (const { conditions, records, firstShortage } of runs) {
      if (firstShortage === null) continue;
      count += 1;
      const capital = conditions.capital + (records.at(-1)?.state.topUps ?? 0);
      if (!parseConditions({ ...conditions, capital }).ok) outside += 1;
      const enough = createRun({ ...conditions, capital });
      const lowest = Math.min(...enough.records.map(({ state }) => state.balances.cash));
      const lacking = createRun({ ...conditions, capital: capital - 100 });
      if (enough.firstShortage !== null || lowest !== 0 || lacking.firstShortage === null) wrong.push(conditions);
    }
    expect(wrong).toEqual([]);
    expect(count).toBeGreaterThan(100);
    expect(outside).toBeGreaterThan(0);
  });
});

describe('誤りを見つける道具の確かめ（TST-02）', () => {
  it('残高を 1 円変えた記録を見つける', () => {
    const run = createRun(company({ growth: 30 * MAN }));
    const records = run.records.map((record) =>
      record.position === 9 ? { ...record, state: { ...record.state, balances: { ...record.state.balances, cash: record.state.balances.cash + 1 } } } : record,
    );
    expect(faultsOf(run)).toEqual([]);
    expect(faultsOf({ ...run, records })).toEqual(['仕訳を足し直した残高', 'ACC-02 の式', '貸借対照表の左右', '100 円の倍数（ENG-02）'].map((name) => `9 receive: ${name}`));
  });

  it('不足の記録の、手元の現金だけの誤りを見つける', () => {
    const run = createRun(company({ growth: 30 * MAN }));
    const records = run.records.map((record) => (record.position === 10 && record.shortage ? { ...record, shortage: { ...record.shortage, cash: 0 } } : record));
    expect(faultsOf({ ...run, records })).toEqual(['10 shortage: 不足の、手元の現金・払う額・足りない額（BIZ-05）']);
  });
});
