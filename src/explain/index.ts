// 記録から、画面の文に書く値をまとめる（docs/architecture.md 1 章・5.2）。文は持たない。
export { type Difference, differencesOf } from './differences';
export { type GuideFacts, guideFactsOf } from './guide';
export { type Ending, endingOf, limitOf, type Needed, neededOf } from './outcome';
export { explain, type Managed, type Moved, type Pair, type Payment, paymentAt, type Scene, type Split, type Story, type Turn } from './story';
