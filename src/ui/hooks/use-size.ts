import { useCallback, useState } from 'react';

export interface Size {
  readonly width: number;
  readonly height: number;
  /** ページの文字の大きさ（ピクセル）。ブラウザーの設定で大きくしていると、図の文字も大きくする */
  readonly rootText: number;
}

/** 図の文字の大きさ（ピクセル）。ページの文字を大きくしていれば、図が埋まらない所まで大きくする */
export const chartTextOf = ({ rootText }: Size, isSmall: boolean): number => (isSmall ? 10.5 * Math.min(rootText / 16, 1.15) : 12 * Math.min(rootText / 16, 1.4));

/** 「眺める」の図の文字の大きさ。窓が広いほど、大きくする */
export const gazeTextOf = ({ width, height, rootText }: Size): number => Math.max(12, Math.min(20, width / 70, height / 32)) * Math.min(rootText / 16, 1.4);

/** 置いた場所の大きさ（ピクセル）。まだ分からなければ null */
export function useSize(): readonly [size: Size | null, measure: (element: Element | null) => (() => void) | undefined] {
  const [size, setSize] = useState<Size | null>(null);
  const measure = useCallback((element: Element | null) => {
    if (element === null) return undefined;
    const observer = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      const rootText = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setSize((before) => (before?.width === width && before.height === height && before.rootText === rootText ? before : { width, height, rootText }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [size, measure];
}
