import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ENGINE = fileURLToPath(new URL('../src/engine', import.meta.url));
const SAMPLES = fileURLToPath(new URL('../src/samples', import.meta.url));

/**
 * エンジンで使わない書き方（ENG-01: ブラウザーの API、現在時刻、乱数）。
 * `random` は、取り出し方がいろいろあるので、どこにあっても違反にする。`Math` は `Math.名前` の形だけを許す。その場で読み込む `import()` と `import.meta` も使わない。
 * うっかりの違反を見つけるためのもので、わざと隠した書き方を、すべて防ぐものではない。
 */
const FORBIDDEN =
  /\b(?:window|document|navigator|localStorage|sessionStorage|fetch|XMLHttpRequest|WebSocket|Worker|requestAnimationFrame|setTimeout|setInterval|queueMicrotask|performance|Date|Intl|random|crypto|globalThis|self|process|require|console|Reflect|eval|Function|constructor)\b|\bMath\b(?!\s*\.\s*\w)|\bimport\s*[(.]/g;

/** コメントを空白にする。文字列は残す。中の `//` をコメントとみなすと、その後ろの違反を見逃す。 */
const stripComments = (source: string): string =>
  source.replace(/(['"`])(?:\\[\s\S]|(?!\1)[^\\])*\1|\/\*[\s\S]*?\*\/|\/\/.*$/gm, (part, quote: string | undefined) => (quote === undefined ? ' ' : part));

/** ソース 1 つの違反。file は絶対パス。読み込んでよいのは、root の中のファイルだけ。 */
function violations(file: string, source: string, root = ENGINE): string[] {
  const code = stripComments(source);
  const imported = [...code.matchAll(/(?<!['".])\b(?:from|import)\s*(['"])([^'"]+)\1/g)].map((match) => match[2] ?? '');
  const isInside = (name: string): boolean => relative(root, resolve(dirname(file), name)).split(sep)[0] !== '..';
  const outside = imported.filter((name) => !name.startsWith('.') || !isInside(name));
  return [...outside.map((name) => `import ${name}`), ...(code.match(FORBIDDEN) ?? [])];
}

/** 実験のソースの違反。エンジンからは、`import type` で、公開 API の型だけを読み込んでよい（設計書 1 章） */
function sampleViolations(file: string, source: string): string[] {
  const isEngine = (name: string): boolean => name.startsWith('.') && resolve(dirname(file), name) === ENGINE;
  const code = stripComments(source).replace(/\bimport\s+type\b[^;'"]*\bfrom\s*(['"])([^'"]+)\1/g, (part, _, name: string) => (isEngine(name) ? ' ' : part));
  return violations(file, code, SAMPLES);
}

const sourcesIn = (root: string): string[] =>
  readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.[cm]?[jt]sx?$/.test(name))
    .map((name) => join(root, name));

describe('エンジンの境界（ENG-01）', () => {
  const files = sourcesIn(ENGINE);

  it('エンジンのファイルを見つけている', () => {
    expect(files).toContain(join(ENGINE, 'conditions.ts'));
  });

  it.each(files)('%s は、外の部品とブラウザーの API を使わない', (file) => {
    const source = readFileSync(file, 'utf8');
    expect(violations(file, source)).toEqual([]);
    expect(source).not.toMatch(/\/\/\/\s*<reference|\bdeclare\b/); // 外した型を足し直さない
  });

  it('DOM と Node.js の型を外して、型を検査する', () => {
    const { compilerOptions, include } = JSON.parse(readFileSync(join(ENGINE, '../../tsconfig.json'), 'utf8')) as { compilerOptions: { lib: string[]; types: string[] }; include: string[] };
    expect([compilerOptions.lib, compilerOptions.types, include]).toEqual([['ES2022'], [], ['src/engine', 'src/samples']]);
  });

  it('違反を見つけられる', () => {
    const file = join(ENGINE, 'x.ts');
    expect(violations(file, `import { useState } from 'react';`)).toEqual(['import react']);
    expect(violations(file, `import { EXPERIMENTS } from '../samples';`)).toEqual(['import ../samples']);
    expect(violations(file, `import{a}from'react';import"node:fs";export * from "vue";`)).toEqual(['import react', 'import node:fs', 'import vue']);
    expect(violations(file, `const m = import('node:fs');`)).toEqual(['import(']);
    expect(violations(file, `const t = Date.now() + Math.random() + Math['random']();`)).toEqual(['Date', 'random', 'Math', 'random']);
    expect(violations(file, `const url = "//"; const get = () => Reflect.get(globalThis, 'location'); // window`)).toEqual(['Reflect', 'globalThis']);
    expect(violations(file, `import x/**/from "react"`)).toEqual(['import react']);
    expect(violations(file, `const y = Math.max(1, Math . min(2, 3));`)).toEqual([]);
    expect(violations(file, `/* window */ import { a } from './ledger'; // window は使わない`)).toEqual([]);
  });
});

describe('実験の境界（ENG-01、設計書 1 章）', () => {
  const files = sourcesIn(SAMPLES);

  it('実験のファイルを見つけている', () => {
    expect(files).toContain(join(SAMPLES, 'index.ts'));
  });

  it.each(files)('%s は、エンジンの型のほかに、何も使わない', (file) => {
    expect(sampleViolations(file, readFileSync(file, 'utf8'))).toEqual([]);
  });

  it('違反を見つけられる', () => {
    const file = join(SAMPLES, 'x.ts');
    expect(sampleViolations(file, `import type { Conditions } from '../engine';`)).toEqual([]);
    expect(sampleViolations(join(SAMPLES, 'group/x.ts'), `import type { Conditions } from '../../engine';`)).toEqual([]);
    expect(sampleViolations(join(SAMPLES, 'group/x.ts'), `import type { Conditions } from '../engine';`)).toEqual([]); // 実験の中の、別の場所
    expect(sampleViolations(file, `import type { Conditions } from 'engine';`)).toEqual(['import engine']);
    expect(sampleViolations(file, `import { STANDARD } from '../engine';`)).toEqual(['import ../engine']);
    expect(sampleViolations(file, `import { type Conditions } from '../engine';`)).toEqual(['import ../engine']); // 実行のときに読み込まれる
    expect(sampleViolations(file, `import type { Range } from '../engine/conditions';`)).toEqual(['import ../engine/conditions']); // 公開 API だけを使う
    expect(sampleViolations(file, `import type { Conditions } from '../engine'; import { STANDARD } from '../engine'; const t = Date.now();`)).toEqual(['import ../engine', 'Date']);
  });
});
