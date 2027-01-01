import { type RefObject, useCallback, useState } from 'react';

/** 送り残しが、これ以下なら、続きとみなさない（ピクセル）。字の下の、何も描かれない所だけが残る（設計書 付録 F.2） */
const SLACK = 2;

/**
 * 欄の中に、送らないと見えない続きがあるか（UI-21、設計書 7.5）。`watch` を、送る所の `ref` に渡す。
 * 送る所は、中身を 1 つの要素にまとめておく。見直すのは、送ったときと、送る所か、その中身の大きさが変わったとき。
 * `pane` を渡すと、そこに、送る所を入れておく。
 */
export function useMore(pane?: RefObject<HTMLElement | null>): readonly [hasMore: boolean, watch: (element: HTMLElement | null) => (() => void) | undefined] {
  const [hasMore, setHasMore] = useState(false);
  const watch = useCallback(
    (element: HTMLElement | null) => {
      if (element === null) return undefined;
      if (pane !== undefined) pane.current = element;
      const look = (): void => setHasMore(element.scrollHeight - element.clientHeight - element.scrollTop > SLACK);
      const sizes = new ResizeObserver(look);
      for (const each of [element, element.firstElementChild!]) sizes.observe(each);
      element.addEventListener('scroll', look, { passive: true });
      return () => {
        sizes.disconnect();
        element.removeEventListener('scroll', look);
        if (pane !== undefined) pane.current = null;
      };
    },
    [pane],
  );
  return [hasMore, watch];
}
