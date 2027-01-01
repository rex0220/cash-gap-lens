import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Conditions, type Cost, createRun, type Lot, placesOf, type Run } from '../src/engine';
import { explain } from '../src/explain';
import { TEXTS, tellStory } from '../src/text';
import { company, conditions as fields, ENDS, endsWith, MAN } from './helpers';
import { digestOf, toldAll, written, writtenLong, writtenPair } from './records';

// 開発が 1 か月の会社の記録が、v1.0.0 と 1 つも違わないこと（TST-06、設計書 6.12。AD-23）。
// 開発が 2 か月以上の会社の記録と、どの会社の解説の文も、v1.2.0 と 1 つも違わないこと（TST-08、SHR-05、設計書 8.12）。
// 2 つの控えは、scripts/write-records.mjs が、タグのコードで作った。書き直さない。ここが通らなくなったら、公開した共有 URL の番号も、同じ所を指さなくなっている。

interface Line {
  readonly text: string;
  readonly count: number;
  readonly digest: string;
}
function listOf(version: string): { readonly head: string; readonly lines: readonly Line[] } {
  const [head = '', ...rows] = readFileSync(fileURLToPath(new URL(`records-${version}.txt`, import.meta.url)), 'utf8').trimEnd().split('\n');
  return {
    head,
    lines: rows.map((row) => {
      const [text = '', count = '', digest = ''] = row.split('\t');
      return { text, count: Number(count), digest };
    }),
  };
}
const { head, lines: LINES } = listOf('v1.0.0');
const { head: longHead, lines: ALL } = listOf('v1.2.0');
/** 記録の行と、解説の行（`now=` で始まる） */
const [LONG, TOLD] = [ALL.filter(({ text }) => !text.startsWith('now=')), ALL.filter(({ text }) => text.startsWith('now='))];
/** 公開した共有 URL に書いてある条件を、鍵ごとに */
const usedIn = (version: string): readonly string[] => [...readFileSync(fileURLToPath(new URL(`urls/${version}.txt`, import.meta.url)), 'utf8').matchAll(/(?:now|was)=([\d.]+)/g)].map(([, text = '']) => text);

/** 控えの条件を読む。入金の遅れは無い。開発の月数は、版 2 の形（8 つか 11 の数）なら 8 つ目、版 1 の形なら 1 か月 */
function conditionsOf(text: string): Conditions {
  const numbers = text.split('.').map(Number);
  const [capital = 0, firstSales = 0, growth = 0, costRate = 0, receiptLag = 0, paymentLag = 0, advanceRate = 0, ...rest] = numbers;
  const [developmentMonths = 1, amount, borrowMonth = 0, repayMonth = 0] = rest.length === 1 || rest.length === 4 ? rest : [1, ...rest];
  const loan = amount === undefined ? null : { amount: amount * MAN, borrowMonth, repayMonth };
  return { capital: capital * MAN, firstSales: firstSales * MAN, growth: growth * MAN, costRate, receiptLag, paymentLag, advanceRate, developmentMonths, delay: null, loan };
}
const runOf = (text: string): Run => createRun(conditionsOf(text));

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
    const used = usedIn('v1.0.0');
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

  it('標準の条件に足した項目は、開発の月数と、遅れる代金だけ', () => {
    expect(Object.keys(fields())).toEqual(['capital', 'firstSales', 'growth', 'costRate', 'receiptLag', 'paymentLag', 'advanceRate', 'developmentMonths', 'delay', 'loan']);
  });
});

describe('v1.2.0 の記録の控え（TST-08、SHR-05）', () => {
  it('開発が 2・6 か月の範囲の端の 1,344 通りと、公開した共有 URL の、開発が 2 か月以上の会社の、1,360 通りがある', () => {
    expect(longHead).toMatch(/^# v1\.2\.0 の記録と解説/);
    const known = new Set(LONG.map(({ text }) => text));
    expect([LONG.length, known.size]).toEqual([1360, 1360]);
    expect([2, 6].flatMap(endsWith).filter((conditions) => !known.has(writtenLong(conditions)))).toEqual([]);
    const used = usedIn('v1.1.0').filter((text) => conditionsOf(text).developmentMonths > 1);
    expect([used.length > 300, used.filter((text) => !known.has(text))]).toEqual([true, []]);
    // 読み違えていないか: 読んで書くと、元の文字にもどる
    expect(LONG.filter(({ text }) => writtenLong(conditionsOf(text)) !== text)).toEqual([]);
  });

  it('どの条件でも、記録の件数・中身・場所が、v1.2.0 と完全に同じ。状態にも記録にも、足した項目は無い', () => {
    expect(
      LONG.filter(({ text, count, digest: last }) => {
        const run = runOf(text);
        return run.records.length !== count || digestOf([run.firstShortage, run.records, placesOf(run)]) !== last;
      }).map(({ text }) => text),
    ).toEqual([]);
  });

  /** `now=…&was=…` の、2 つの条件 */
  const pairOf = (text: string): readonly [Conditions, Conditions | null] => {
    const [, now = '', was] = /^now=([\d.]+)(?:&was=([\d.]+))?$/.exec(text) ?? [];
    return [conditionsOf(now), was === undefined ? null : conditionsOf(was)];
  };

  it('解説の控えは 252 組。公開した共有 URL の組と、開発が 1・2・6 か月の会社が入っている', () => {
    expect([TOLD.length, new Set(TOLD.map(({ text }) => text)).size]).toEqual([252, 252]);
    expect(TOLD.filter(({ text }) => writtenPair(...pairOf(text)) !== text)).toEqual([]);
    const known = new Set(TOLD.map(({ text }) => text));
    // 比べていない URL では、「前」は解説に出ないので、いまの会社だけで書いてある
    const urls = ['v1.0.0', 'v1.1.0'].flatMap((version) => [...readFileSync(fileURLToPath(new URL(`urls/${version}.txt`, import.meta.url)), 'utf8').matchAll(/now=([\d.]+)(?:&was=([\d.]+)(&cmp=1)?)?/g)]);
    const wanted = new Set(urls.map(([, now = '', was, isComparing]) => writtenPair(conditionsOf(now), was !== undefined && isComparing ? conditionsOf(was) : null)));
    expect([wanted.size, [...wanted].filter((text) => !known.has(text))]).toEqual([69, []]);
    const months = TOLD.map(({ text }) => pairOf(text)[0].developmentMonths);
    expect([1, 2, 6].filter((each) => months.filter((own) => own === each).length < 60)).toEqual([]);
  });

  it('すべての記録の、日本語と英語の解説の文が、v1.2.0 と 1 文字も違わない', () => {
    expect(
      TOLD.filter(({ text, count, digest: last }) => {
        const [now, was] = pairOf(text);
        const [run, before] = [createRun(now), was && createRun(was)];
        return run.records.length !== count || digestOf(toldAll(count, (position, language) => tellStory(explain(run, position, before), TEXTS[language]))) !== last;
      }).map(({ text }) => text),
    ).toEqual([]);
  });

  it('遅れる代金があると、記録も、解説の文も、控えと違う（比べ方が素通りしていないか）', () => {
    const text = '200.100.0.80.2.0.0.4';
    const late = createRun(company({ ...conditionsOf(text), delay: { deal: 6, months: 1 } }));
    expect(digestOf([late.firstShortage, late.records, placesOf(late)])).not.toBe(LONG.find((line) => line.text === text)?.digest);
    const told = digestOf(toldAll(late.records.length, (position, language) => tellStory(explain(late, position, null), TEXTS[language])));
    expect(TOLD.map(({ digest: last }) => last)).not.toContain(told);
  });
});
