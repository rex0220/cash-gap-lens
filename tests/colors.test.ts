import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 画面で使う色の名前（docs/architecture.md 5.6、UI-12）。定めていない名前を書いても、Tailwind CSS は知らせず、色が付かないだけなので、ここで見つける。

const ui = fileURLToPath(new URL('../src/ui', import.meta.url));
const theme = new Set([...readFileSync(`${ui}/theme.css`, 'utf8').matchAll(/--color-([a-z]+):/g)].map(([, name]) => name!));
/** 色ではない、同じ形の指定（大きさ、そろえ方、線の辺など） */
const PLAIN = new Set(['xs', 'sm', 'base', 'lg', 'left', 'right', 'center', 't', 'b', 'l', 'r', 'none', 'current', 'transparent', 'offset', 'inset', 'mono']);
const namesIn = (text: string): readonly string[] => [...text.matchAll(/(?<![\w-])(?:border|text|bg|fill|stroke|outline|decoration|accent|shadow)-([a-z]+)\b/g)].map(([, name]) => name!).filter((name) => !PLAIN.has(name));

describe('色の名前', () => {
  it('画面のどの部品も、配色の表にある名前だけを使う', () => {
    const files = readdirSync(ui, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.tsx'));
    const used = files.flatMap((file) => namesIn(readFileSync(`${ui}/${file}`, 'utf8')).map((name) => ({ file, name })));
    expect([files.length > 5, new Set(used.map(({ name }) => name)).size > 8]).toEqual([true, true]);
    expect(used.filter(({ name }) => !theme.has(name))).toEqual([]);
  });

  it('定めていない名前を見つけられる', () => {
    expect(namesIn('rounded border border-error text-sm hover:bg-raised bg-ok/15')).toEqual(['error', 'raised', 'ok']);
    expect([theme.has('error'), theme.has('raised'), theme.has('ok')]).toEqual([false, true, true]);
  });
});
