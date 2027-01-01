import { type RefObject, useLayoutEffect, useRef } from 'react';
import type { Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { reveal } from '../model/player';
import { Button } from './Button';

interface RevealButtonProps {
  /** ボタンが消えたときに、フォーカスがあったか。`useRevealed` の返すもの */
  readonly hadFocus: RefObject<boolean>;
  readonly act: Act;
  readonly text: Text;
}

/** 「結末を見る」の代わりに、結末が出る所。`tabIndex={-1}` を付けておく。ボタンにフォーカスがあれば、結末を書き終えてから、そこへ移す（UI-19、7.3）。書く前に移すと、読み上げが、ボタンの字を読むことがある */
export function useRevealed<Place extends HTMLElement>(isVeiled: boolean) {
  const place = useRef<Place>(null);
  const hadFocus = useRef(false);
  useLayoutEffect(() => {
    if (!isVeiled && hadFocus.current) place.current?.focus({ preventScroll: true });
    hadFocus.current = false;
  }, [isVeiled]);
  return { place, hadFocus };
}

/** 「結末を見る」（UI-19）。押しても、進めて着いても消える */
export function RevealButton({ hadFocus, act, text }: RevealButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  // 消した後では、フォーカスがあったか分からないので、画面から外れる前に見る
  useLayoutEffect(() => {
    const mine = button.current;
    return () => {
      hadFocus.current = document.activeElement === mine;
    };
  }, [hadFocus]);
  return (
    <Button ref={button} tone="fix" className="reveal" onClick={() => act(reveal)}>
      {text.veil.reveal}
    </Button>
  );
}
