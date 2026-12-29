// 数の書き方（設計書 5.8）。どちらの言語でも同じ。円から万円への換算は、ここだけで行う。

/** 万円。丸めずに書き、3 桁ごとに区切る。マイナスは「−」（例: −1,234.56） */
export function man(yen: number): string {
  const [whole = '', fraction] = String(Math.abs(yen) / 10_000).split('.');
  return `${yen < 0 ? '−' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, ',')}${fraction === undefined ? '' : `.${fraction}`}`;
}

/** 動いた額。増えたら「+」を付ける */
export const signedMan = (yen: number): string => (yen > 0 ? `+${man(yen)}` : man(yen));
