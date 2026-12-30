// 見え方の値と、初めの値（設計書 5.2・5.5・5.6）。会社の状態には入らず、`Step Back` でも戻らない。

/** 図。大きく見るものを 1 つ選び、もう 1 つを小さく出す */
export const FIGURES = ['gap', 'flow'] as const;
export type FigureKey = (typeof FIGURES)[number];

/** 値の欄（5.8）。`versus` は「比べる」 */
export const TABS = ['tables', 'versus', 'history', 'limit'] as const;
export type Tab = (typeof TABS)[number];

/** すき間の図で、一度に見る月の数（UI-02） */
export const SPANS = [6, 12, 24, 36] as const;
export type Span = (typeof SPANS)[number];

export interface View {
  /** 大きく見る図 */
  readonly figure: FigureKey;
  readonly tab: Tab;
  /** 選んだ範囲。いまの月が入らなければ、図は、入るいちばん小さい範囲で描く（AD-17） */
  readonly span: Span;
  /** 「先も見せる」（UI-08） */
  readonly isAhead: boolean;
}

export const FIRST_VIEW: View = { figure: 'gap', tab: 'tables', span: 6, isAhead: true };
