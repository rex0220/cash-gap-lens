import { type RefObject, useLayoutEffect, useRef } from 'react';
import type { Text } from '../../text';
import type { Act } from '../hooks/use-player';
import { reveal } from '../model/player';
import { Button } from './Button';

interface RevealButtonProps {
  /** このボタンの代わりに、結末が出る所。`tabIndex={-1}` を付けておく */
  readonly place: RefObject<HTMLElement | null>;
  readonly act: Act;
  readonly text: Text;
}

/** 「結末を見る」（UI-19）。押しても、進めて着いても消える。そのときフォーカスがあれば、結末が出る所へ移す（7.3） */
export function RevealButton({ place, act, text }: RevealButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  // 消した後では、フォーカスがあったか分からないので、画面から外れる前に見る
  useLayoutEffect(() => {
    const mine = button.current;
    return () => {
      if (document.activeElement === mine) place.current?.focus({ preventScroll: true });
    };
  }, [place]);
  return (
    <Button ref={button} tone="fix" className="reveal" onClick={() => act(reveal)}>
      {text.veil.reveal}
    </Button>
  );
}
