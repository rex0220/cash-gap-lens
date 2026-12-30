import { useEffect, useEffectEvent } from 'react';

// アドレスの `#` の後ろ（設計書 5.12）。アドレスを読み書きするのは、このファイルだけ。

const textOf = ({ hash }: { readonly hash: string }): string => hash.replace(/^#/, '');
/** `#` の後ろの文字。何も書かれていなければ空 */
export const addressText = (): string => textOf(location);

/** この画面を開いて、text の状態にする URL。`?` の後ろは、画面が読まないので、人に渡す URL に付けない */
export const addressWith = (text: string): string => `${location.origin}${location.pathname}#${text}`;

/** `#` の後ろが text なら、消す。読み直したときに、前に開いた状態へ戻らないようにする。違えば、替わったばかりで、これから `useAddressChange` に届くものなので、残す */
export function clearAddress(text: string): void {
  if (location.hash !== '' && addressText() === text) history.replaceState(history.state, '', location.pathname + location.search);
}

/** 開いた後に `#` の後ろが変わったら、替わった先を知らせる。知らせは少し遅れて届くので、そのときのアドレスは、もう次のものかもしれない。`clearAddress()` では呼ばれない */
export function useAddressChange(onChange: (text: string) => void): void {
  const tell = useEffectEvent(onChange);
  useEffect(() => {
    const listen = ({ newURL }: HashChangeEvent): void => tell(textOf(new URL(newURL)));
    addEventListener('hashchange', listen);
    return () => removeEventListener('hashchange', listen);
  }, []);
}
