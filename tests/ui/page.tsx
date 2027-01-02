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
/** 狭い窓だけに出す、解説の欄の `Step Back` と `Step`（UI-22）。広い窓では、CSS で隠れる。ここでは CSS を読まないので、いつもある。下の部品は、広い窓のつもりで、これを除いて探す */
export const walk = (name = 'Step ▶'): HTMLButtonElement => within(document.querySelector<HTMLElement>('.walk')!).getByRole('button', { name });
const isInWalk = (element: Element): boolean => element.closest('.walk') !== null;
/** その名前のボタン。ほかの欄にも同じ名前のものがあるとき（「結末を見る」）は、欄の名前も書く */
export function button(name: string, panel?: string): HTMLButtonElement {
  const place = panel === undefined ? screen : within(region(panel));
  const [found, ...others] = place.getAllByRole<HTMLButtonElement>('button', { name }).filter((each) => !isInWalk(each));
  if (found === undefined || others.length > 0) throw new Error(`「${name}」のボタンが、${others.length + (found === undefined ? 0 : 1)} 個あります`);
  return found;
}
export const hasButton = (name: string | RegExp): boolean => screen.queryAllByRole('button', { name }).some((each) => !isInWalk(each));
export const isOff = (name: string, panel?: string): boolean => button(name, panel).getAttribute('aria-disabled') === 'true';
/** 押す。押せないボタンなら、間違いとして止める */
export function press(name: string, times = 1, panel?: string): void {
  for (let count = 0; count < times; count += 1) {
    if (isOff(name, panel)) throw new Error(`ボタン「${name}」を押せません`);
    fireEvent.click(button(name, panel));
  }
}
/** 押せないわけ。読み上げでは、ボタンの説明になる。押せるなら `null` */
export const whyOf = (name: string): string | null => whyIn(button(name));
export const whyIn = (element: HTMLElement): string | null => (element.getAttribute('aria-disabled') === 'true' ? document.getElementById(element.getAttribute('aria-describedby')!)!.textContent : null);
/** 「比べる」の入り切り。値の欄にも、同じ名前のタブがある */
export const comparing = (name = '比べる'): HTMLElement => screen.getAllByRole('button', { name }).find((each) => each.closest('[role="group"]') === null)!;

/** 選ぶボタンの組 */
const group = (name: string): HTMLElement => screen.getByRole('group', { name });
export const choiceIn = (name: string, choice: string): HTMLButtonElement => within(group(name)).getByRole('button', { name: choice });
export const choose = (name: string, choice: string): void => void fireEvent.click(choiceIn(name, choice));
export const chosen = (name: string): string => within(group(name)).getByRole('button', { pressed: true }).textContent;

export const slider = (name: string): HTMLInputElement => screen.getByRole<HTMLInputElement>('slider', { name });
export const hasSlider = (name: string): boolean => screen.queryByRole('slider', { name }) !== null;
export const spoken = (name: string): string => slider(name).getAttribute('aria-valuetext')!;
export const slide = (name: string, value: number): void => void fireEvent.change(slider(name), { target: { value: String(value) } });
/** 条件の選ぶ欄（遅れる代金、遅れの月数）。無ければ `null` */
export const pickerOrNull = (name: string): HTMLSelectElement | null => screen.queryByRole<HTMLSelectElement>('combobox', { name });
export function picker(name: string): HTMLSelectElement {
  const found = pickerOrNull(name);
  if (found === null) throw new Error(`「${name}」の選ぶ欄がありません`);
  return found;
}
/** 見えている字で選ぶ。いまと同じ項目なら、間違いとして止める（本物の選ぶ欄は、`change` を出さない） */
export function pick(name: string, choice: string): void {
  const menu = picker(name);
  const option = [...menu.options].find(({ textContent }) => textContent === choice);
  if (option === undefined || option.value === menu.value) throw new Error(`「${name}」で「${choice}」は選べません`);
  fireEvent.change(menu, { target: { value: option.value } });
}
/** 選ぶ欄に出ている字 */
export const picked = (name: string): string => [...picker(name).options].find(({ value }) => value === picker(name).value)!.textContent;
export const focus = (element: HTMLElement): void => act(() => element.focus());

/** 実験を選ぶ。ブラウザーの選ぶ欄は、いまと同じ項目を選んでも `change` を出さないので、選ぼうとしたら、間違いとして止める（設計書 7.9） */
export function openExperiment(id: ExperimentId): void {
  const menu = experimentMenu();
  if (menu.value === id) throw new Error(`いまと同じ実験「${id}」は、選んでも何も起きません`);
  fireEvent.change(menu, { target: { value: id } });
}
/** 実験を選ぶ欄。どちらの言語でも探せる */
export const experimentMenu = (): HTMLSelectElement => screen.getByRole<HTMLSelectElement>('combobox', { name: /^(実験|Experiment)$/ });
/** 実験を、始まりから、伏せて開く。いま選んであるものなら、ほかの実験を一度選ぶ（P48） */
export function reopenExperiment(id: ExperimentId): void {
  if (experimentMenu().value === id) openExperiment(id === 'flat-1' ? 'growing-1' : 'flat-1');
  openExperiment(id);
}
/** 選ぶ欄に出ている名前。happy-dom の `selectedOptions` は、選び直しても替わらないので使わない */
export function experiment(): string {
  const { options, selectedIndex } = experimentMenu();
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
export const where = (history = '履歴'): string => spoken(history);
/** 解説の題 */
export const heading = (): string => within(region('解説')).getByRole('heading', { level: 3 }).textContent;
export const figure = (name = 'すき間の図'): HTMLElement => within(region(name)).getByRole('img');
/** 図の中の、名前を付けた部分 */
export const drawn = (name: string): Element[] => [...figure().querySelectorAll(`[data-part="${name}"]`)];
/** 着いていない所の、2 本の線。描いていなければ、長さが無い */
export const linesAhead = (): number => figure().querySelectorAll('[data-part="ahead"] path:not([d=""])').length;
/** 表の中身。行の見出しと、書いてある数。見出しに添えた短い説明は、除く（`hintsIn` で読む） */
export const table = (name: RegExp | string): Readonly<Record<string, string>> => Object.fromEntries(within(screen.getByRole('table', { name })).getAllByRole('row').map((row) => [...row.children].map((cell, index) => (index === 0 ? cell.firstChild! : cell).textContent!)).map(([first, ...rest]) => [first!, rest.join(' ')]));
/** 表の見出しに添えた、短い説明 */
export const hintsIn = (name: RegExp | string): Readonly<Record<string, string>> => Object.fromEntries(within(screen.getByRole('table', { name })).getAllByRole('rowheader').flatMap((cell) => (cell.children.length === 0 ? [] : [[cell.firstChild!.textContent!, cell.children[0]!.textContent!]])));

/** 式の欄の額。動いた額があれば、後ろに付ける */
export const equation = (panel = '式の欄'): Readonly<Record<string, string>> =>
  Object.fromEntries(
    [...region(panel).querySelectorAll('.term')].map((term) => {
      const [name, change] = [...term.querySelector('dt')!.children].map((each) => each.textContent.trim());
      const amount = term.querySelector('dd')!.lastChild!.textContent!;
      return [name!, change === undefined ? amount : `${amount}（${change}）`];
    }),
  );

/** 使い方の案内。開いていなければ `null`。「眺める」も `<dialog>` なので、タブのあるほうを探す */
export const helpOrNull = (): HTMLDialogElement | null => document.querySelector('dialog:has([role="tablist"])');
export function help(): HTMLDialogElement {
  const found = helpOrNull();
  if (found === null) throw new Error('案内が開いていません');
  return found;
}
/** `?` を押す。クリックではボタンにフォーカスが移らないブラウザーと同じに、フォーカスは動かさない */
export function openHelp(name = '使い方'): HTMLDialogElement {
  press(name);
  return help();
}
/** 案内で Esc を押す。ブラウザーは cancel を出し、止められなければ閉じる */
export function pressEscape(): void {
  const element = help();
  act(() => {
    if (element.dispatchEvent(new Event('cancel', { cancelable: true }))) element.close();
  });
}
/** 案内のほかの画面。自動で付く ID は、案内を開くと番号がずれるので、除く。選ぶ欄の値は、HTML に出ないので添える */
export function background(): string {
  const page = document.body.cloneNode(true) as HTMLElement;
  page.querySelector('dialog:has([role="tablist"])')?.remove();
  return `${experiment()} ${page.innerHTML.replace(/_r_[0-9a-z]+_/g, 'id')}`;
}
