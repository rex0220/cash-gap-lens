import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// 並びの切り替えの境（UI-01、設計書 5.5）。窓の幅は、拡大すると小数になる。`max-width: 47.99rem` と `min-width: 48rem` の間では、どちらの並びも効かない。

const css = readFileSync(fileURLToPath(new URL('../src/ui/layout.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/@media ([^{]+)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)].map(([, condition, body]) => ({ condition: condition!.trim(), body: body! }));
const conditions = rules.map(({ condition }) => condition);
/** 条件の中の、かっこ 1 つ。幅と高さは、rem の数で書く */
const SIZE = /^(width|height) (<|<=|>=) (\d+(?:\.\d+)?)rem$/;
const OTHERS = ['orientation: landscape', 'pointer: coarse'];
const termsOf = (condition: string): string[] => [...condition.matchAll(/\(([^()]*)\)/g)].map(([, term]) => term!);
const boundsIn = (sign: '<' | '>='): ReadonlySet<string> =>
  new Set(
    conditions
      .flatMap(termsOf)
      .map((term) => SIZE.exec(term))
      .filter((found) => found?.[1] === 'width' && found[2] === sign)
      .map((found) => found![3]!),
  );
/** 幅だけの条件が、その幅（rem）で効くか */
function isOn(condition: string, width: number): boolean {
  const [, what, sign, size] = SIZE.exec(condition.slice(1, -1)) ?? [];
  if (what !== 'width') throw new Error(`幅だけの条件でない: ${condition}`);
  return sign === '<' ? width < Number(size) : sign === '<=' ? width <= Number(size) : width >= Number(size);
}
/** 解説と大きい図（`.lead`）を、その並べ方にする規則の条件 */
const conditionsWith = (display: string): string[] => rules.filter(({ body }) => new RegExp(`\\.lead \\{[^}]*display: ${display};`).test(body)).map(({ condition }) => condition);

describe('並びの切り替えの境', () => {
  it('幅と高さは、rem の `<`・`<=`・`>=` だけで書く。`<` の幅には、同じ数の `>=` がある', () => {
    expect(conditions).toHaveLength(css.split('@media').length - 1); // すべての規則を読めている
    expect(conditions.length).toBeGreaterThan(10);
    expect(conditions.flatMap(termsOf).filter((term) => !SIZE.test(term) && !OTHERS.includes(term))).toEqual([]);
    expect(conditions.filter((each) => each.replace(/\([^()]*\)/g, '').replace(/and|,|\s/g, '') !== '')).toEqual([]); // かっこの外は、`and` と `,` だけ
    expect(boundsIn('<')).toEqual(new Set(['48', '75', '64', '30', '52', '50']));
    // 52 と 50 は、48 以上の並びに、狭い側だけで足す直し（設計書 8.8・8.9）。広い側は、元の並びのままなので、対が要らない
    expect([...boundsIn('<')].filter((size) => !boundsIn('>=').has(size)).sort()).toEqual(['50', '52']);
  });

  it('狭い窓の並びと、広い窓の並びの、ちょうど片方が、どの幅でも効く。境は 48rem', () => {
    const [narrow, wide] = [conditionsWith('flex'), conditionsWith('contents')];
    expect([narrow, wide]).toEqual([[expect.any(String)], [expect.any(String)]]);
    const seen = [10, 20, 30, 40, 47, 47.9, 47.99, 47.992, 47.9999, 48, 48.0001, 48.01, 49, 75, 120].map((width) => [width, isOn(narrow[0]!, width), isOn(wide[0]!, width)]);
    expect(seen).toEqual(seen.map(([width]) => [width, Number(width) < 48, Number(width) >= 48]));
  });
});
