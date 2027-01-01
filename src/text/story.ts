// 解説の文（UI-03・04、設計書 5.10）。explain/story.ts がまとめた値から、題と段落を作る。言語ごとの文は、story-ja.ts と story-en.ts。
import type { Kind } from '../engine';
import type { Managed, Scene, Split, Story, Turn } from '../explain';
import { signedMan } from './format';
import type { Text } from './ja';

/** 場面の文。`first` のすぐ次に、代金が遅れた月を支払えたことと、分かれ目の段落が、この順に入る */
export interface Told {
  readonly title: string;
  readonly first: string;
  readonly rest: readonly string[];
}

/** 言語ごとの、解説の文 */
export interface StoryText {
  readonly scene: (scene: Scene) => Told;
  readonly split: (split: Split, kinds: Readonly<Record<Kind, string>>) => string;
  /** 月を付けた題 */
  readonly heading: (month: number, title: string) => string;
  /** 違う条件が 2 つ以上のとき（CMP-06） */
  readonly unsure: string;
  /** 代金の入る予定だった月を、支払えたこと（P62・P64） */
  readonly managed: (managed: Managed) => string;
  readonly monthTotal: (month: number, profit: string, cash: string) => string;
  /** 月末の現金の多いほうが、「前」と逆になったこと（EXP-05）。`unsure` は、理由が決められないとき、後に続ける */
  readonly turn: (turn: Turn) => string;
  readonly end: string;
}

export interface ToldStory {
  readonly title: string;
  readonly paragraphs: readonly string[];
}

export function tellStory({ month, scene, splits, hasManyDifferences, monthTotal, managed, turn, isEnd }: Story, { story: t, kinds, space }: Pick<Text, 'story' | 'kinds' | 'space'>): ToldStory {
  const { title, first, rest } = t.scene(scene);
  // 始まりで分かれるのは、初めの元手が違うときだけ。どの条件のせいかが決まるので、断りは要らない
  const isUnsure = hasManyDifferences && scene.kind !== 'start';
  return {
    title: t.heading(month, title),
    paragraphs: [
      first,
      ...(managed === null ? [] : [t.managed(managed)]),
      ...splits.map((split, index) => t.split(split, kinds) + (isUnsure && index === splits.length - 1 ? space + t.unsure : '')),
      ...rest,
      ...(monthTotal === null ? [] : [t.monthTotal(month, signedMan(monthTotal.profit), signedMan(monthTotal.cash))]),
      ...(turn === null ? [] : [t.turn(turn) + (turn.reason.kind === 'unsure' ? space + t.unsure : '')]),
      ...(isEnd ? [t.end] : []),
    ],
  };
}
