import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const folder = (name: string): string => fileURLToPath(new URL(`../src/${name}`, import.meta.url));
const [ENGINE, SAMPLES, EXPLAIN, SHARE, TEXT, MODEL] = ['engine', 'samples', 'explain', 'share', 'text', 'ui/model'].map(folder) as [string, string, string, string, string, string];

/**
 * 場所ごとの、値も読み込んでよい場所と、型だけを読み込んでよい場所（設計書 1 章の表）。どれも、自分の中は読み込んでよい。
 * `src/ui/` の、`model` のほかは、何を読み込んでもよい
 */
const PLACES = [
  { root: ENGINE, values: [], types: [] },
  { root: SAMPLES, values: [], types: [ENGINE] },
  { root: EXPLAIN, values: [ENGINE], types: [] },
  { root: SHARE, values: [ENGINE], types: [] },
  { root: TEXT, values: [], types: [ENGINE, SAMPLES, EXPLAIN, SHARE] },
  { root: MODEL, values: [ENGINE, SAMPLES, EXPLAIN, SHARE, TEXT], types: [] },
] as const;

/**
 * エンジンで使わない書き方（ENG-01: ブラウザーの API、現在時刻、乱数）。
 * `random` は、取り出し方がいろいろあるので、どこにあっても違反にする。`Math` は `Math.名前` の形だけを許す。その場で読み込む `import()` と `import.meta` も使わない。
 * うっかりの違反を見つけるためのもので、わざと隠した書き方を、すべて防ぐものではない。
 */
const FORBIDDEN =
  /\b(?:window|document|navigator|localStorage|sessionStorage|fetch|XMLHttpRequest|WebSocket|Worker|requestAnimationFrame|setTimeout|setInterval|queueMicrotask|performance|Date|Intl|random|crypto|globalThis|self|process|require|console|Reflect|eval|Function|constructor)\b|\bMath\b(?!\s*\.\s*\w)|\bimport\s*[(.]/g;

/**
 * コメントを空白にする。文字列は残す。中の `//` をコメントとみなすと、その後ろの違反を見逃す。
 * 正規表現の `\//` と、`[/*]` のような文字の組も残す。構文は調べないので、ほかの変わった書き方までは見分けない。
 */
const stripComments = (source: string): string =>
  source.replace(/(['"`])(?:\\[\s\S]|(?!\1)[^\\])*\1|(\[(?=[^\]\s]*\/[*/])[^\]\s'"`]*\])|(?<!\\)\/\*[\s\S]*?\*\/|(?<!\\)\/\/.*$/gm, (part, quote?: string, characters?: string) =>
    quote === undefined && characters === undefined ? ' ' : part,
  );

/** 文の辞書では、引用符の中は、画面に出す言葉（「In a narrow window」など）なので、空にする。計算を書ける `${ }` のある、バッククォートの中は残す */
const stripWords = (code: string): string => code.replace(/`(?:\\[\s\S]|[^`\\])*`|(['"])(?:\\.|(?!\1)[^\\\n])*\1/g, (part, quote?: string) => (quote === undefined ? part : quote + quote));

const isWithin = (root: string, target: string): boolean => relative(root, target).split(sep)[0] !== '..';

/**
 * ソース 1 つの違反。file は絶対パスで、どの場所の決まりを使うかも、ここから決まる。
 * ほかの場所は、公開 API（`src/engine` など、フォルダーそのもの）か、エンジンと実験のほかなら、中のファイルを読み込んでよい。
 */
function violations(file: string, source: string): string[] {
  const place = PLACES.find(({ root }) => isWithin(root, file));
  if (place === undefined) throw new Error(`場所の決まりが無い: ${file}`);
  const allows = (name: string, roots: readonly string[]): boolean => {
    if (!name.startsWith('.')) return false;
    const target = resolve(dirname(file), name);
    return isWithin(place.root, target) || roots.some((root) => target === root || (root !== ENGINE && root !== SAMPLES && isWithin(root, target)));
  };
  // 型だけの読み込みは、先に調べて取り除く。`import { type A }` は、実行のときに読み込まれるので、型だけとはみなさない
  const code = stripComments(source).replace(/\b(?:import|export)\s+type\b(?!\s*(?:,|from\b))[^;'"]*?\bfrom\s*(['"])([^'"]+)\1/g, (part, _, name: string) => (allows(name, [...place.values, ...place.types]) ? ' ' : part));
  const imported = [...code.matchAll(/(?<!['".])\b(?:from|import)\s*(['"])([^'"]+)\1/g)].map((match) => match[2] ?? '');
  return [...imported.filter((name) => !allows(name, place.values)).map((name) => `import ${name}`), ...((place.root === TEXT ? stripWords(code) : code).match(FORBIDDEN) ?? [])];
}

const sourcesIn = (root: string): string[] =>
  readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.[cm]?[jt]sx?$/.test(name))
    .map((name) => join(root, name));

describe('場所ごとの、読み込んでよいもの（ENG-01、設計書 1 章・5.2）', () => {
  it.each(PLACES.flatMap(({ root }) => sourcesIn(root)).map((file) => [relative(folder(''), file), file]))('%s', (_, file) => {
    const source = readFileSync(file, 'utf8');
    expect(violations(file, source)).toEqual([]);
    expect(source).not.toMatch(/\/\/\/\s*<reference|\bdeclare\b/); // 外した型を足し直さない
  });

  it('どの場所のファイルも見つけていて、DOM と Node.js の型を外して、型を検査している', () => {
    for (const { root } of PLACES) expect(sourcesIn(root).length, root).toBeGreaterThan(0);
    const { compilerOptions, include } = JSON.parse(readFileSync(folder('../tsconfig.json'), 'utf8')) as { compilerOptions: { lib: string[]; types: string[] }; include: string[] };
    expect([compilerOptions.lib, compilerOptions.types]).toEqual([['ES2022'], []]);
    expect(include.map((name) => folder(`../${name}`)).sort()).toEqual(PLACES.map(({ root }) => root).sort());
  });

  /** 場所の中のファイルに書いたときの違反 */
  const wrongIn = (root: string, ...sources: string[]): string[] => sources.flatMap((source) => violations(join(root, 'x.ts'), source));

  it('表のとおりの読み込みを通す', () => {
    expect(wrongIn(SAMPLES, `import type { Conditions } from '../engine';`)).toEqual([]);
    expect(wrongIn(EXPLAIN, `import { type Run, outcomeOf } from '../engine';`, `import { endingOf } from './outcome';`)).toEqual([]);
    expect(wrongIn(SHARE, `import { parseConditions } from '../engine';`, `import { SPANS } from './view';`)).toEqual([]);
    expect(wrongIn(TEXT, `import type { Kind } from '../engine';`, `import type { Span } from '../share/view';`, `import type { ExperimentId } from '../samples';`, `export type { Ending } from '../explain';`, `import { man } from './format';`)).toEqual([]);
    expect(wrongIn(MODEL, `import { step } from '../../engine';`, `import { EXPERIMENTS } from '../../samples';`, `import { SPANS } from '../../share/view';`, `import { man } from '../../text';`, `import { endingOf } from '../../explain';`, `import { a } from './scale';`)).toEqual([]);
  });

  it('下の場所と、外の部品の読み込みを見つける', () => {
    expect(wrongIn(EXPLAIN, `import type { Span } from '../share/view';`, `import type { Text } from '../text';`, `import type { ExperimentId } from '../samples';`)).toEqual(['import ../share/view', 'import ../text', 'import ../samples']); // 型だけでも、依存として数える
    expect(wrongIn(SHARE, `import { ja } from '../text';`, `import type { Player } from '../ui/model/player';`, `import type { Ending } from '../explain';`)).toEqual(['import ../text', 'import ../ui/model/player', 'import ../explain']);
    expect(wrongIn(TEXT, `import { gapOf } from '../engine';`, `import { type Kind } from '../engine';`, `import type, { a } from '../engine';`, `import type from '../engine';`, `export * from '../explain';`)).toEqual(['import ../engine', 'import ../engine', 'import ../engine', 'import ../engine', 'import ../explain']); // 値を読む
    expect(wrongIn(TEXT, `import type { A } from '../engine';\nimport { b } from '../share/view';\nimport type { C } from '../samples';`)).toEqual(['import ../share/view']); // 前の文が型だけでも、後の文は別に見る
    expect(wrongIn(MODEL, `import { useState } from 'react';`, `import type { ReactNode } from 'react';`, `import '../panels/Panel';`, `setInterval(tick, 1000);`)).toEqual(['import react', 'import react', 'import ../panels/Panel', 'setInterval']);
    expect(wrongIn(MODEL, `import { openSession } from '../../engine/session';`, `import type { Range } from '../../engine/conditions';`)).toEqual(['import ../../engine/session', 'import ../../engine/conditions']); // 公開 API だけを使う
    expect(wrongIn(TEXT, `const a = 'In a narrow window';`, `const a = "the document";`)).toEqual([]); // 画面に出す言葉
    expect(wrongIn(TEXT, `const a = { b: 'it\\'s', c: window.name };`, 'const a = `it\'s ${Date.now()}, isn\'t it`;', `const a = 'x' + document.title + 'y';`)).toEqual(['window', 'Date', 'document']);
    expect(wrongIn(MODEL, `const a = 'window';`)).toEqual(['window']); // ほかの場所では、引用符の中も見る
    expect(() => violations(join(folder('ui'), 'App.tsx'), '')).toThrow('場所の決まりが無い');
  });
});

describe('違反の見つけ方（ENG-01）', () => {
  it('エンジンの違反を見つけられる', () => {
    const file = join(ENGINE, 'x.ts');
    expect(violations(file, `import { useState } from 'react';`)).toEqual(['import react']);
    expect(violations(file, `import { EXPERIMENTS } from '../samples';`)).toEqual(['import ../samples']);
    expect(violations(file, `import{a}from'react';import"node:fs";export * from "vue";`)).toEqual(['import react', 'import node:fs', 'import vue']);
    expect(violations(file, `const m = import('node:fs');`)).toEqual(['import(']);
    expect(violations(file, `const t = Date.now() + Math.random() + Math['random']();`)).toEqual(['Date', 'random', 'Math', 'random']);
    expect(violations(file, `const url = "//"; const get = () => Reflect.get(globalThis, 'location'); // window`)).toEqual(['Reflect', 'globalThis']);
    expect(violations(file, `import x/**/from "react"`)).toEqual(['import react']);
    expect(violations(file, String.raw`const slash = /\//; export const x = Math.random();`)).toEqual(['random']);
    expect(violations(file, String.raw`const open = /\/*/; export const x = Date.now(); /* */`)).toEqual(['Date']);
    for (const characters of ['[/*]', '[-+*//]']) expect(violations(file, `const op = /${characters}/; Date.now(); /* window */ // window`)).toEqual(['Date']);
    expect(violations(file, `const a = [1, /* window */ 2]; // window`)).toEqual([]);
    expect(violations(file, `const y = Math.max(1, Math . min(2, 3));`)).toEqual([]);
    expect(violations(file, `/* window */ import { a } from './ledger'; // window は使わない`)).toEqual([]);
  });
});

describe('実験の境界（ENG-01、設計書 1 章）', () => {
  it('違反を見つけられる', () => {
    const file = join(SAMPLES, 'x.ts');
    expect(violations(file, `import type { Conditions } from '../engine';`)).toEqual([]);
    expect(violations(join(SAMPLES, 'group/x.ts'), `import type { Conditions } from '../../engine';`)).toEqual([]);
    expect(violations(join(SAMPLES, 'group/x.ts'), `import type { Conditions } from '../engine';`)).toEqual([]); // 実験の中の、別の場所
    expect(violations(file, `import type { Conditions } from 'engine';`)).toEqual(['import engine']);
    expect(violations(file, `import { STANDARD } from '../engine';`)).toEqual(['import ../engine']);
    expect(violations(file, `import { type Conditions } from '../engine';`)).toEqual(['import ../engine']); // 実行のときに読み込まれる
    expect(violations(file, `import type { Range } from '../engine/conditions';`)).toEqual(['import ../engine/conditions']); // 公開 API だけを使う
    expect(violations(file, `import type { Conditions } from '../engine'; import { STANDARD } from '../engine'; const t = Date.now();`)).toEqual(['import ../engine', 'Date']);
  });
});
