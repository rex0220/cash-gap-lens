import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { vi } from 'vitest';
import type { ExperimentId } from '../../src/samples';
import { App } from '../../src/ui/App';

// 画面全体を描いて、利用者と同じように動かす。名前は、読み上げの名前で探す。

export function show(): void {
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
export const button = (name: string): HTMLButtonElement => screen.getByRole('button', { name });
export const hasButton = (name: string | RegExp): boolean => screen.queryByRole('button', { name }) !== null;
export const isOff = (name: string): boolean => button(name).getAttribute('aria-disabled') === 'true';
/** 押す。押せないボタンなら、間違いとして止める */
export function press(name: string, times = 1): void {
  for (let count = 0; count < times; count += 1) {
    if (isOff(name)) throw new Error(`ボタン「${name}」を押せません`);
    fireEvent.click(button(name));
  }
}
/** 押せないわけ。読み上げでは、ボタンの説明になる。押せるなら `null` */
export const whyOf = (name: string): string | null => whyIn(button(name));
export const whyIn = (element: HTMLElement): string | null => (element.getAttribute('aria-disabled') === 'true' ? document.getElementById(element.getAttribute('aria-describedby')!)!.textContent : null);
/** 「比べる」の入り切り。値の欄にも、同じ名前のタブがある */
export const comparing = (): HTMLElement => screen.getAllByRole('button', { name: '比べる' }).find((each) => each.closest('[role="group"]') === null)!;

/** 選ぶボタンの組 */
const group = (name: string): HTMLElement => screen.getByRole('group', { name });
export const choiceIn = (name: string, choice: string): HTMLButtonElement => within(group(name)).getByRole('button', { name: choice });
export const choose = (name: string, choice: string): void => void fireEvent.click(choiceIn(name, choice));
export const chosen = (name: string): string => within(group(name)).getByRole('button', { pressed: true }).textContent;

export const slider = (name: string): HTMLInputElement => screen.getByRole<HTMLInputElement>('slider', { name });
export const hasSlider = (name: string): boolean => screen.queryByRole('slider', { name }) !== null;
export const spoken = (name: string): string => slider(name).getAttribute('aria-valuetext')!;
export const slide = (name: string, value: number): void => void fireEvent.change(slider(name), { target: { value: String(value) } });
export const focus = (element: HTMLElement): void => act(() => element.focus());

export const openExperiment = (id: ExperimentId): void => void fireEvent.change(screen.getByRole('combobox'), { target: { value: id } });
/** 選ぶ欄に出ている名前。happy-dom の `selectedOptions` は、選び直しても替わらないので使わない */
export function experiment(): string {
  const { options, selectedIndex } = screen.getByRole<HTMLSelectElement>('combobox');
  return options[selectedIndex]!.textContent;
}

/** アドレスの `#` の後ろを替える。知らせはまだ届かない。返すものを呼ぶと届く。happy-dom の `HashChangeEvent` は止めてあるので（setup.ts）、ふつうの `Event` に、替わった先を付ける */
export function moveTo(text: string): () => void {
  history.replaceState(null, '', text === '' ? '/' : `/#${text}`);
  const newURL = location.href;
  return () => void fireEvent(window, Object.assign(new Event('hashchange'), { newURL }));
}
/** 開いた後に、`#` の後ろを替える */
export const goTo = (text: string): void => moveTo(text)();
/** `#` の後ろに書いて、ページを開く */
export function showAt(text: string): void {
  history.replaceState(null, '', `/#${text}`);
  show();
}

/** 時計を進める */
export const pass = (milliseconds: number): void => act(() => void vi.advanceTimersByTime(milliseconds));
/** ページが隠れる */
export function leave(by: 'pagehide' | 'visibilitychange'): void {
  if (by === 'pagehide') return void fireEvent(window, new Event(by));
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  fireEvent(document, new Event(by));
}

export const region = (name: string): HTMLElement => screen.getByRole('region', { name });
/** 名前を付けた部分の文字 */
export const part = (name: string): string | null => document.querySelector(`[data-part="${name}"]`)?.textContent ?? null;
export const clock = (): string => part('clock')!;
/** いまの記録の名前。履歴のつまみの、読み上げの値 */
export const where = (): string => spoken('履歴');
/** 解説の題 */
export const heading = (): string => within(region('解説')).getByRole('heading', { level: 3 }).textContent;
export const figure = (): HTMLElement => within(region('すき間の図')).getByRole('img');
/** 図の中の、名前を付けた部分 */
export const drawn = (name: string): Element[] => [...figure().querySelectorAll(`[data-part="${name}"]`)];
/** 着いていない所の、2 本の線。描いていなければ、長さが無い */
export const linesAhead = (): number => figure().querySelectorAll('[data-part="ahead"] path:not([d=""])').length;
/** 表の中身。行の見出しと、書いてある数。見出しに添えた短い説明は、除く（`hintsIn` で読む） */
export const table = (name: RegExp | string): Readonly<Record<string, string>> => Object.fromEntries(within(screen.getByRole('table', { name })).getAllByRole('row').map((row) => [...row.children].map((cell, index) => (index === 0 ? cell.firstChild! : cell).textContent!)).map(([first, ...rest]) => [first!, rest.join(' ')]));
/** 表の見出しに添えた、短い説明 */
export const hintsIn = (name: RegExp | string): Readonly<Record<string, string>> => Object.fromEntries(within(screen.getByRole('table', { name })).getAllByRole('rowheader').flatMap((cell) => (cell.children.length === 0 ? [] : [[cell.firstChild!.textContent!, cell.children[0]!.textContent!]])));

/** 式の欄の額。動いた額があれば、後ろに付ける */
export const equation = (): Readonly<Record<string, string>> =>
  Object.fromEntries(
    [...region('式の欄').querySelectorAll('.term')].map((term) => {
      const [name, change] = [...term.querySelector('dt')!.children].map((each) => each.textContent.trim());
      const amount = term.querySelector('dd')!.lastChild!.textContent!;
      return [name!, change === undefined ? amount : `${amount}（${change}）`];
    }),
  );
