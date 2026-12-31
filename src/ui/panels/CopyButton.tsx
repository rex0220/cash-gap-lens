import { type Ref, useEffect, useState } from 'react';
import type { Text } from '../../text';
import type { ShareHandle } from '../hooks/use-share';

/** 「コピーしました」を出しておく時間（ミリ秒） */
const NOTICE = 3000;

const LINK = 'M6.7 9.3a2.6 2.6 0 0 0 3.7 0l2.4-2.4a2.6 2.6 0 0 0-3.7-3.7l-1 1M9.3 6.7a2.6 2.6 0 0 0-3.7 0L3.2 9.1a2.6 2.6 0 0 0 3.7 3.7l1-1';
const CHECK = 'M3 8.5l3.3 3.3L13 5';

interface CopyButtonProps extends Pick<ShareHandle, 'copy'> {
  readonly text: Text;
  readonly ref: Ref<HTMLButtonElement>;
}

/** 「URL をコピー」（SHR-01、設計書 5.12・5.14） */
export function CopyButton({ copy, text: { share: t }, ref }: CopyButtonProps) {
  /** 続けてコピーできた回数。知らせていなければ 0 */
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    if (copied === 0) return undefined;
    const timer = setTimeout(() => setCopied(0), NOTICE);
    return () => clearTimeout(timer);
  }, [copied]);

  const press = (): void => copy((isCopied) => setCopied((count) => (isCopied ? count + 1 : 0)));
  const isDone = copied !== 0;
  return (
    <>
      <button ref={ref} type="button" aria-label={t.copy} title={t.copyNote} onClick={press} className={`rounded border border-line px-1.5 leading-5.5 font-semibold whitespace-nowrap hover:bg-raised ${isDone ? 'text-ok' : 'text-ink'}`}>
        {/* 狭い窓では、題名の段を 1 段に収めるため、印だけにする（設計書 6.8） */}
        <span className="flex h-5.5 items-center min-[36rem]:hidden">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.6]" strokeLinecap="round" strokeLinejoin="round">
            <path d={isDone ? CHECK : LINK} />
          </svg>
        </span>
        {/* 2 つの文字を重ねて、長いほうの幅にそろえる。替えても、隣がずれない */}
        <span aria-hidden="true" className="grid text-center max-[36rem]:hidden">
          <span className={`[grid-area:1/1] ${isDone ? 'invisible' : ''}`}>{t.copy}</span>
          <span className={`[grid-area:1/1] ${isDone ? '' : 'invisible'}`}>{t.copied}</span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {isDone ? t.copied : ''}
      </span>
    </>
  );
}
