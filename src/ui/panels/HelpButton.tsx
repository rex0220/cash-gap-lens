import { memo, useRef, useState } from 'react';
import type { Language } from '../../text';
import { HELP_TEXTS } from '../../text/help';
import { HelpDialog, type Reading } from './HelpDialog';

/** 使い方の案内を開く `?`（HLP-01）。動いている間に案内を描き直さないように、`memo` で包み、渡すのは言語だけにする（設計書 5.13） */
export const HelpButton = memo(function HelpButton({ language }: { readonly language: Language }) {
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  /** 前に閉じたときに読んでいた所。ページを開いている間だけ覚える */
  const [reading, setReading] = useState<Reading & { readonly language: Language }>({ language, tab: 'start', top: 0 });
  // 言語が替わったら、頭から。案内を開かずに、替えて戻したときも同じ
  if (reading.language !== language) setReading({ ...reading, language, top: 0 });
  const { open } = HELP_TEXTS[language];
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={open}
        aria-haspopup="dialog"
        title={open}
        onClick={() => setIsOpen(true)}
        className="w-7 rounded border border-line leading-5.5 font-bold text-ink hover:bg-raised"
      >
        ?
      </button>
      {isOpen ? (
        <HelpDialog
          language={language}
          start={reading}
          onClose={(now) => {
            setReading({ ...now, language });
            setIsOpen(false);
            button.current?.focus({ preventScroll: true });
          }}
        />
      ) : null}
    </>
  );
});
