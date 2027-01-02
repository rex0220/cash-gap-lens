// 製品の画面を、happy-dom の上で動かす。時計は pass(ミリ秒) で進める。並びと見た目は分からない。レビューで使う（docs/codex-review-prompt.md）。
// HASH_OF_PAGE に共有 URL の `#` の後ろを書くと、それを開いて始める。LANGUAGE_OF_PAGE=en で、英語
// 使い方: node --import ./prototypes/phase1/hooks.mjs --input-type=module -e 'const { press, slide, see } = await import("./prototypes/phase1/stage.mjs"); …'
import { mock } from 'node:test';
import { Window } from 'happy-dom';
const window = new Window({ url: 'http://localhost/', width: 1440, height: 900 });
for (const name of ['document', 'navigator', 'localStorage', 'location', 'history', 'HTMLElement', 'HTMLIFrameElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver']) Object.defineProperty(globalThis, name, { value: window[name], configurable: true, writable: true });
Object.assign(globalThis, {
  window, IS_REACT_ACT_ENVIRONMENT: true, addEventListener: window.addEventListener.bind(window), removeEventListener: window.removeEventListener.bind(window), getComputedStyle: window.getComputedStyle.bind(window),
  ResizeObserver: class { constructor(tell) { this.tell = tell; } observe() { this.tell(); } disconnect() {} },
});
// happy-dom は、アドレスを替えた後に、遅れて hashchange を出す（replaceState の後にも。本物のブラウザーは出さない）。止めて、visit から出す
window.addEventListener('hashchange', (event) => { if (event instanceof window.HashChangeEvent) event.stopImmediatePropagation(); });
/** 「URL をコピー」が書いた文字。古い順。機械のクリップボードには書かない */
export const copied = [];
Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async (text) => void copied.push(text) }, configurable: true });
if (process.env.HASH_OF_PAGE) location.hash = process.env.HASH_OF_PAGE; // 共有 URL で、ページを開く
window.Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 720, height: 560 });
localStorage.setItem('cash-gap-lens-language', process.env.LANGUAGE_OF_PAGE ?? 'ja');
mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
const { act, createElement } = await import('react');
const { createRoot } = await import('react-dom/client');
const { App } = await import('../../src/ui/App.tsx');
document.body.innerHTML = '<div id="root"></div>';
await act(() => createRoot(document.getElementById('root')).render(createElement(App)));
const all = (query, from = document) => [...from.querySelectorAll(query)];
/** 読み上げの名前。押せないわけなど、読み上げから外したものは除く */
const nameOf = (element) => { const copy = element.cloneNode(true); for (const each of all('[aria-hidden=true]', copy)) each.remove(); return element.getAttribute('aria-label') ?? copy.textContent.trim(); };
/** 名前のボタン。同じ名前が 2 つあれば（「比べる」）、組の名前（「値の欄」など）を group に書く。省くと、組の外のもの */
export const button = (name, group) => {
  const found = all('button').filter((each) => nameOf(each) === name && (group === undefined || each.closest('[role=group]')?.getAttribute('aria-label') === group));
  const one = found.length > 1 ? found.find((each) => each.closest('[role=group]') === null) : found[0];
  if (one === undefined) throw new Error(`ボタンが無い: ${name}`);
  return one;
};
/** 押す。押せないボタンなら、わけを返す */
export const press = async (name, group) => {
  const one = button(name, group), why = one.getAttribute('aria-disabled') === 'true' ? document.getElementById(one.getAttribute('aria-describedby')).textContent : undefined;
  await act(async () => one.click()); // コピーのように、遅れて終わるものも待つ
  return why;
};
const put = (element, value, type) => act(() => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, String(value)); element.dispatchEvent(new window.Event(type, { bubbles: true })); });
export const slider = (name) => all('input[type=range]').find((each) => (each.getAttribute('aria-label') ?? each.closest('label')?.firstElementChild.textContent) === name);
/** つまみを動かす。金額は円（伸び 30 万円は 300000） */
export const slide = (name, value) => put(slider(name), value, 'input');
/** 実験を選ぶ。ブラウザーは、いまと同じ項目を選んでも何も知らせないので、選ぼうとしたら止める。また伏せるには、ほかの実験を先に選ぶ（P48） */
export const choose = (experiment) => { const menu = document.querySelector('select'); if (menu.value === experiment) throw new Error(`いまと同じ実験: ${experiment}`); put(menu, experiment, 'change'); };
/** 条件の選ぶ欄（`delay-deal`・`delay-months`）で選ぶ。「無し」は空の文字 */
export const select = (knob, value) => put(document.querySelector(`[data-knob=${knob}]`), value, 'change');
/** 開いたまま、アドレスの `#` の後ろを替える。空の文字なら、消す */
export const visit = (text) => act(() => { location.hash = text; window.dispatchEvent(Object.assign(new window.Event('hashchange'), { newURL: location.href })); });
/** 時計を進める */
export const pass = (milliseconds) => act(() => mock.timers.tick(milliseconds));
/** 欄ごとの文字 */
export const see = () => Object.fromEntries(all('section, dialog[open]').map((each) => [each.getAttribute('aria-label') ?? document.getElementById(each.getAttribute('aria-labelledby'))?.textContent, all('h3, p, dt, dd, th, td, svg text', each).map((part) => part.textContent).filter(Boolean).join(' | ')]));
export { act, window };
