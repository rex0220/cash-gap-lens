import { useLayoutEffect, useRef, useState } from 'react';
import { decodeShare, encodeShare, type ShareProblem } from '../../share/url';
import type { View } from '../../share/view';
import { type Opening, openShared, type Player, START } from '../model/player';
import { addressText, addressWith, clearAddress, useAddressChange } from './use-address';
import type { Act } from './use-player';

// 共有 URL を開く・コピーする（SHR-01〜03、設計書 5.12）。

/** 題名の下に出す知らせ。言語を替えられるように、文ではなく種類で持つ */
export type Notice =
  /** 開けなかった。isStart は、代わりに「伸びる会社」の始まりを出したか。偽なら、画面はそのまま */
  | { readonly kind: 'problem'; readonly problem: ShareProblem; readonly isStart: boolean }
  /** 自動でコピーできなかった */
  | { readonly kind: 'manual'; readonly address: string };

/** `#` の後ろの文字を開く。だめなら、そのわけ。共有 URL なら、始まりでも、結末を伏せない（UI-19） */
function openingIn(text: string): Opening | ShareProblem {
  if (text === '') return START;
  const result = decodeShare(text);
  return result.ok ? { ...result.shared, isVeiled: false } : result.problem;
}
/** ページを開いたときの画面 */
export function openPage(): { readonly opened: Opening; readonly notice: Notice | null } {
  const opened = openingIn(addressText());
  return typeof opened === 'string' ? { opened: START, notice: { kind: 'problem', problem: opened, isStart: true } } : { opened, notice: null };
}

export interface ShareHandle {
  readonly notice: Notice | null;
  readonly closeNotice: () => void;
  /**
   * いま見ているものの URL をコピーし、できたかを tell で知らせる。できなければ、知らせを出す。
   * 待つ間に、もう一度コピーするか、別のものを開くか、条件を変えたら、何も出さず、tell も呼ばない
   */
  readonly copy: (tell: (isCopied: boolean) => void) => void;
}
interface ShareOptions {
  readonly player: Player;
  readonly act: Act;
  readonly view: View;
  /** ページを開いたときの知らせ */
  readonly first: Notice | null;
  /** 開いた後に、アドレスが変わって、別のものを開いた */
  readonly onOpen: (view: View) => void;
}

export function useShare({ player, act, view, first, onOpen }: ShareOptions): ShareHandle {
  const { session, isComparing, unit, changes } = player;
  /** changes は、知らせを出したときの `player.changes`。条件を変えるか、実験か URL を開くと、合わなくなる */
  const [told, setTold] = useState<{ readonly notice: Notice | null; readonly changes: number }>({ notice: first, changes });
  const tell = (notice: Notice | null): void => setTold({ notice, changes });
  // 別のものに替わったら、描く前に消す
  if (told.notice !== null && told.changes !== changes) tell(null);

  /** アドレスに書いてある会社の状態と、その文字。状態が変わったら、アドレスから消す。動いているかは見ない。動き始めると、必ず記録が変わる（5.4） */
  const written = useRef({ session, isComparing, text: addressText() });
  // 時計が 1 つ進めた後に、消すのを遅らせると、その間に届いた知らせの、開いたばかりの文字を消す。だから、描いてすぐに行う
  useLayoutEffect(() => {
    const { text } = written.current;
    if (written.current.session === session && written.current.isComparing === isComparing) return;
    written.current = { session, isComparing, text };
    clearAddress(text);
  }, [session, isComparing]);

  /** コピーの番号。替わっていたら、前のコピーの結果は出さない */
  const turn = useRef(0);
  useLayoutEffect(() => {
    turn.current += 1;
  }, [changes]);
  useAddressChange((text) => {
    turn.current += 1;
    const opened = openingIn(text);
    if (typeof opened === 'string') {
      written.current = { session, isComparing, text };
      tell({ kind: 'problem', problem: opened, isStart: false });
      return;
    }
    written.current = { session: opened.session, isComparing: opened.isComparing, text };
    act((p) => openShared(p, opened));
    onOpen(opened.view);
  });

  const copy: ShareHandle['copy'] = (done) => {
    const mine = (turn.current += 1);
    const address = addressWith(encodeShare({ session, isComparing, view, unit }));
    const send = async (): Promise<void> => {
      let isCopied = true;
      try {
        await navigator.clipboard.writeText(address);
      } catch {
        isCopied = false; // 許されていないか、https でない
      }
      if (mine !== turn.current) return;
      tell(isCopied ? null : { kind: 'manual', address });
      done(isCopied);
    };
    void send();
  };
  return { notice: told.notice, closeNotice: () => tell(null), copy };
}
