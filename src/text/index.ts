// 画面の文と、言語の選び方（UI-06、docs/architecture.md 1 章・5.10）。
import { en } from './en';
import { ja, type Text } from './ja';

/** 選べる言語と、その言語での名前 */
export const LANGUAGES = { ja: '日本語', en: 'English' } as const;
export type Language = keyof typeof LANGUAGES;

export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(LANGUAGES, value);
/** 初めの言語。ブラウザーの言語が日本語なら日本語、ほかは英語 */
export const languageFor = (preferred: string): Language => (/^ja\b/i.test(preferred) ? 'ja' : 'en');

export const TEXTS: Readonly<Record<Language, Text>> = { ja, en };

export { man, signedMan } from './format';
export type { Text } from './ja';
export { tellStory, type ToldStory } from './story';
