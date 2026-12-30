import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, vi } from 'vitest';

// 画面を動かすテストの準備（設計書 5.15）。時計は、テストが進める。
// 並び・見た目・本物のフォーカスの動きは、ここでは分からないので、本物のブラウザーで確かめる。

/** 本物のブラウザーは、`<dialog>` の close の出来事を、閉じた後の別の仕事として届ける。ためておき、`deliverClose` で届ける */
const closing: HTMLDialogElement[] = [];
export function deliverClose(): void {
  act(() => {
    for (const element of closing.splice(0)) element.dispatchEvent(new Event('close'));
  });
}

/** 図の欄の大きさ（ピクセル）。happy-dom は並べないので、決めて渡す */
const BOX = { left: 0, top: 0, width: 720, height: 560 };

// happy-dom は、`history.replaceState()` の後にも、遅れて `hashchange` を出す。本物のブラウザーは出さないので、止める。
// テストが出すのは、ふつうの `Event`（page.tsx の `moveTo`）
addEventListener('hashchange', (event) => {
  if (event instanceof HashChangeEvent) event.stopImmediatePropagation();
});

beforeEach(() => {
  history.replaceState(null, '', '/');
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly tell: () => void) {}
    observe(): void {
      this.tell();
    }
    disconnect(): void {}
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(BOX as DOMRect);
  vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.removeAttribute('open');
    closing.push(this);
  });
  vi.spyOn(console, 'error');
  localStorage.clear();
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('ja'); // 名前は、日本語で探す
});

afterEach(() => {
  // 閉じた知らせが後から届いても、もう何も変わらない
  const now = (): readonly unknown[] => [document.querySelector('dialog'), document.activeElement];
  const before = now();
  deliverClose();
  expect(now()).toEqual(before);
  cleanup();
  expect(vi.getTimerCount()).toBe(0); // 画面が消えたら、時計も残らない
  // React の知らせ（鍵の重なりや、誤った入れ子など）が、1 つも無い
  expect(vi.mocked(console.error).mock.calls).toEqual([]);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
