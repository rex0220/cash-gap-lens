// 画面の文（docs/architecture.md 1 章）。英語は、実装の 4 で足す（5.16）。
import { ja, type Text } from './ja';

export const TEXT: Text = ja;
export { man, signedMan } from './format';
export type { Text } from './ja';
