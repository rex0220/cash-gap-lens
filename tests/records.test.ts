import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Cost, createRun, type Lot, placesOf, type Run } from '../src/engine';
import { conditions as fields, ENDS, MAN } from './helpers';
import { digestOf, written } from './records';

// 開発が 1 か月の会社の記録が、v1.0.0 と 1 つも違わないこと（TST-06、設計書 6.12。AD-23）。
// 控えは、scripts/write-records.mjs が、タグ v1.0.0 のコードで作った。書き直さない。ここが通らなくなったら、公開した共有 URL の番号も、同じ所を指さなくなっている。

const [head = '', ...rows] = readFileSync(fileURLToPath(new URL('records-v1.0.0.txt', import.meta.url)), 'utf8').trimEnd().split('\n');
const LINES = rows.map((row) => {
  const [text = '', count = '', digest = ''] = row.split('\t');
  return { text, count: Number(count), digest };
});

/** 控えの条件を読む。開発は 1 か月とする */
function runOf(text: string): Run {
  const [capital = 0, firstSales = 0, growth = 0, costRate = 0, receiptLag = 0, paymentLag = 0, advanceRate = 0, amount, borrowMonth = 0, repayMonth = 0] = text.split('.').map(Number);
  const loan = amount === undefined ? null : { amount: amount * MAN, borrowMonth, repayMonth };
  return createRun({ capital: capital * MAN, firstSales: firstSales * MAN, growth: growth * MAN, costRate, receiptLag, paymentLag, advanceRate, developmentMonths: 1, loan });
}

function withoutMonth(cost: Cost): Lot {
  const { month: _, ...lot } = cost;
  return lot;
}
/** v1.0.0 の後に足した項目を、決まった値だと確かめてから外す。知らない項目は残すので、要約が変わる */
function asFirst({ firstShortage, records }: Run): unknown {
  return [
    firstShortage,
    records.map(({ state: { balances, works, payables, ...state }, ...record }) => {
      const { workInProgress, ...rest } = balances;
      if (workInProgress !== 0 || works.length > 0 || payables.some(({ month, deal }) => month !== deal)) throw new Error(`足した項目が、開発 1 か月の値でない: ${record.position}`);
      return { ...record, state: { ...state, balances: rest, payables: payables.map(withoutMonth) } };
    }),
  ];
}
const digest = (run: Run): string => {
  const [firstShortage, records] = asFirst(run) as [unknown, unknown];
  return digestOf([firstShortage, records, placesOf(run)]);
};

describe('v1.0.0 の記録の控え（TST-06）', () => {
  it('範囲の端の 672 通りと、公開した共有 URL の条件の、688 通りがある', () => {
    expect(head).toMatch(/^# v1\.0\.0 の記録/);
    expect(new Set(LINES.map(({ text }) => text)).size).toBe(688);
    const known = new Set(LINES.map(({ text }) => text));
    expect(ENDS.filter((conditions) => !known.has(written(conditions)))).toEqual([]);
    const urls = readFileSync(fileURLToPath(new URL('urls/v1.0.0.txt', import.meta.url)), 'utf8');
    const used = [...urls.matchAll(/(?:now|was)=([\d.]+)/g)].map(([, text = '']) => text);
    expect([used.length > 200, used.filter((text) => !known.has(text))]).toEqual([true, []]);
  });

  it('どの条件でも、記録の件数・中身・場所が、v1.0.0 と完全に同じ', () => {
    expect(
      LINES.filter(({ text, count, digest: first }) => {
        const run = runOf(text);
        return run.records.length !== count || digest(run) !== first;
      }).map(({ text }) => text),
    ).toEqual([]);
  });

  it('値が 1 つ違うか、知らない項目が増えると、要約が変わる。足した項目が 0 でなければ、例外にする', () => {
    const run = runOf('200.100.0.80.2.0.0');
    const change = (state: object): Run => ({ ...run, records: run.records.map((record) => (record.position === 9 ? { ...record, state: { ...record.state, ...state } } : record)) });
    const first = LINES.find(({ text }) => text === '200.100.0.80.2.0.0')?.digest;
    expect(digest(change({}))).toBe(first);
    expect(digest(change({ topUps: 1 }))).not.toBe(first);
    expect(digest(change({ extra: 0 }))).not.toBe(first);
    expect(() => digest(change({ works: [{ deal: 1, amount: 100 }] }))).toThrow(/足した項目/);
  });

  it('標準の条件に足した項目は、開発の月数だけ', () => {
    expect(Object.keys(fields())).toEqual(['capital', 'firstSales', 'growth', 'costRate', 'receiptLag', 'paymentLag', 'advanceRate', 'developmentMonths', 'loan']);
  });
});
