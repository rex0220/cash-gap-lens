// 見え方の値と、初めの値（設計書 5.2・5.6）。会社の状態には入らず、`Step Back` でも戻らない。

/** すき間の図で、一度に見る月の数（UI-02） */
export const SPANS = [6, 12, 24, 36] as const;
export type Span = (typeof SPANS)[number];

export interface View {
  /** 選んだ範囲。いまの月が入らなければ、図は、入るいちばん小さい範囲で描く（AD-17） */
  readonly span: Span;
  /** 「先も見せる」（UI-08） */
  readonly isAhead: boolean;
}

export const FIRST_VIEW: View = { span: 6, isAhead: true };
