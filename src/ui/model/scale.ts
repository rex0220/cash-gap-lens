// 図の目盛りと、文字の幅（設計書 5.6）。

/** きりのよい間隔。range を count 個ほどに分ける */
export function niceStep(range: number, count: number): number {
  const rough = range / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  return [1, 2, 5, 10].map((times) => times * power).find((step) => step >= rough) ?? 10 * power;
}

/** low から high までの、step の倍数 */
export function ticksIn(low: number, high: number, step: number): readonly number[] {
  const first = Math.ceil(low / step);
  return Array.from({ length: Math.max(0, Math.floor(high / step) - first + 1) }, (_, index) => (first + index) * step + 0); // -0 を 0 にそろえる
}

/** 文字の幅の見積もり。測らずに、置き場所を決める。かなと漢字は 1 文字分、ほかは 0.6 文字分 */
export const widthOf = (text: string, fontSize: number): number => [...text].reduce((sum, letter) => sum + (letter > '\u2fff' ? 1.02 : 0.6), 0) * fontSize;
