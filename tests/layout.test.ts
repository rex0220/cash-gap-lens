import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 並びの切り替えの境（UI-01、設計書 5.5）。窓の幅は、拡大すると小数になる。`max-width: 47.99rem` と `min-width: 48rem` の間では、どちらの並びも効かない。

const css = readFileSync(fileURLToPath(new URL('../src/ui/layout.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const conditions = [...css.matchAll(/@media ([^{]+)\{/g)].map(([, condition]) => condition!.trim());
const boundsIn = (sign: '<' | '>='): ReadonlySet<string> => new Set(conditions.flatMap((each) => [...each.matchAll(/\(width (<=|>=|<) ([\d.]+rem)\)/g)]).filter(([, found]) => found === sign).map(([, , size]) => size!));

describe('並びの切り替えの境', () => {
  it('幅と高さは、`<` と `>=` の形だけで書く。`<` の幅には、同じ数の `>=` がある', () => {
    expect(conditions.length).toBeGreaterThan(10);
    expect(conditions.filter((each) => /(?:min|max)-(?:width|height)/.test(each))).toEqual([]);
    expect(boundsIn('<')).toEqual(new Set(['48rem', '75rem', '30rem']));
    expect([...boundsIn('<')].filter((size) => !boundsIn('>=').has(size))).toEqual([]);
  });
});
