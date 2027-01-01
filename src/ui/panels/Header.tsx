import type { ReactNode } from 'react';
import { type ExperimentId, EXPERIMENTS } from '../../samples';
import { type Language, LANGUAGES, type Text } from '../../text';
import { Segments } from './Button';
import { HelpButton } from './HelpButton';

/** 自分で決めた条件のときに、選ぶ欄に出す値 */
const CUSTOM = 'custom';

/** 言語を選ぶボタンに書く字 */
const LANGUAGE_LABELS: Readonly<Record<Language, string>> = { ja: 'JA', en: 'EN' };

interface HeaderProps {
  readonly text: Text;
  readonly language: Language;
  readonly onLanguage: (language: Language) => void;
  /** いまの条件の実験。どれとも同じでなければ `null` */
  readonly experiment: ExperimentId | null;
  readonly onExperiment: (experiment: ExperimentId) => void;
  /** 言語の前に並べるボタン */
  readonly children: ReactNode;
}

/** 題名、実験を選ぶ欄、いつも出す注意の文（UI-20）、言語（UI-06）、使い方の案内を開く `?`。`?` は、いつも右の端（HLP-01、5.13） */
export function Header({ text, language, onLanguage, experiment, onExperiment, children }: HeaderProps) {
  return (
    <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <h1 className="text-lg leading-7 font-bold whitespace-nowrap max-[26rem]:text-base">{text.title}</h1>
      <label className="flex max-w-full min-w-0 items-center gap-1.5 text-muted">
        <span className="max-[38rem]:sr-only">{text.experiment}</span>
        <select value={experiment ?? CUSTOM} onChange={({ target }) => onExperiment(target.value as ExperimentId)} className="max-w-full min-w-0 rounded border border-line bg-raised px-1.5 py-0.5 font-semibold text-ink">
          {EXPERIMENTS.map(({ id }) => (
            <option key={id} value={id}>
              {text.experiments[id]}
            </option>
          ))}
          {/* 選べるのは実験だけ。条件を変えたときに、いまの状態として出す */}
          {experiment === null ? <option value={CUSTOM}>{text.custom}</option> : null}
        </select>
      </label>
      <p data-part="made-up" className="made-up text-muted">
        {text.madeUp}
      </p>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {children}
        <Segments label={text.language} current={language} choices={(Object.keys(LANGUAGES) as Language[]).map((key) => ({ key, label: LANGUAGE_LABELS[key], name: LANGUAGES[key], lang: key }))} onChoose={onLanguage} />
        <HelpButton language={language} />
      </div>
    </header>
  );
}
