import { useEffect, useId, useRef } from 'react';
import type { Text } from '../../text';
import type { Notice, ShareHandle } from '../hooks/use-share';
import { FIRST_EXPERIMENT } from '../model/player';
import { Button } from './Button';

type Manual = Extract<Notice, { kind: 'manual' }>;
/** 手でコピーする URL。知らせが出るたびに、すぐコピーできるように、フォーカスを移して選んでおく */
function AddressField({ notice, text: { share: t } }: { readonly notice: Manual; readonly text: Text }) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const { current } = field;
    if (current === null) return;
    current.focus();
    current.select(); // Chrome は、focus() の中で onFocus が選んだものを外す
    current.scrollLeft = 0; // 選ぶと終わりまで送られるので、URL の初めを見せる
  }, [notice]);
  return (
    <>
      {/* フォーカスを移すので、欄の説明として読まれる。割り込ませない */}
      <p id={id} className="min-w-0 flex-[1_1_12rem] text-changed">
        {t.manual}
      </p>
      <input
        ref={field}
        readOnly
        aria-label={t.address}
        aria-describedby={id}
        value={notice.address}
        onFocus={({ target }) => target.select()}
        className="min-w-0 flex-[1_1_16rem] rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-xs text-ink"
      />
    </>
  );
}

interface NoticeBarProps extends Pick<ShareHandle, 'notice'> {
  readonly onClose: () => void;
  readonly text: Text;
}

/** 共有 URL の知らせ（設計書 5.14）。無ければ、何も出さない */
export function NoticeBar({ notice, onClose, text }: NoticeBarProps) {
  if (notice === null) return null;
  const { share: t, space, experiments } = text;
  return (
    <div className="notice flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-changed bg-panel px-2.5 py-1">
      {notice.kind === 'manual' ? (
        <AddressField notice={notice} text={text} />
      ) : (
        <p role="alert" className="min-w-0 flex-[1_1_12rem] text-changed">
          {[t.problems[notice.problem], notice.isStart ? t.start(experiments[FIRST_EXPERIMENT]) : t.same].join(space)}
        </p>
      )}
      <Button onClick={onClose}>{t.close}</Button>
    </div>
  );
}
