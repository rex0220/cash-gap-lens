import type { Text } from '../../text';

/** 続きの印（UI-21）。欄の下の枠線の上に重ねる札。押すものではなく、読み上げにも出さない。欄の中身は、終わりまで読まれるので */
export function MoreMark({ className = '', text }: { readonly className?: string; readonly text: Text }) {
  return (
    <span aria-hidden="true" data-part="more" className={`more-mark ${className}`}>
      {text.more}
    </span>
  );
}
