import { useCallback, useEffect, useState } from 'react';
import { isLanguage, type Language, languageFor } from '../../text';

/** 選んだ言語を覚えておく鍵。このページが端末に残すのは、これだけ */
const KEY = 'cash-gap-lens-language';

// 端末に残すことを止めているブラウザーでは、`localStorage` を読むだけで例外になる
function recall(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
function remember(language: Language): void {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // 覚えられなくても、画面は動く
  }
}

/** 画面の言語（UI-06）。前に選んだ言語、無ければブラウザーの言語で始める。会社の状態とは別に持ち、替えても、動きは変わらない */
export function useLanguage(): readonly [language: Language, choose: (language: Language) => void] {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = recall();
    return isLanguage(saved) ? saved : languageFor(navigator.language);
  });
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const choose = useCallback((next: Language): void => {
    remember(next);
    setLanguage(next);
  }, []);
  return [language, choose];
}
