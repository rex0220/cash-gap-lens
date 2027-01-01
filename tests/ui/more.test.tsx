import { act, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { StepUnit } from '../../src/engine';
import { type Language, LANGUAGES, TEXTS } from '../../src/text';
import { HELP_TEXTS } from '../../src/text/help';
import { UNITS } from '../../src/ui/model/player';
import { MAN } from '../helpers';
import { button, choose, clock, focus, heading, help, hasButton, isOff, leave, openExperiment, openHelp, press, pressEscape, region, show, showAt, slide, slider, walk, where, whyIn, whyOf } from './page';

// いつも出す注意の文（UI-20）、続きの印（UI-21）、狭い窓の `Step` と、不足のときの並び（UI-22）。設計書 7.5・7.6。
// 置いた場所と、字とボタンにかからないこと、幅で出し分けることは、本物のブラウザーで確かめる（check-screen.mjs・check-hand.mjs）

const BOTH = Object.keys(LANGUAGES) as Language[];
const STEP = 'Step ▶';
const BACK = '◀ Step Back';

describe('いつも出す注意の文（UI-20、GEN-04）', () => {
  const notice = (): readonly (string | null)[] => [...document.querySelectorAll('header [data-part="made-up"]')].map((each) => each.textContent);

  it('数字が仮のものであることと、自分の会社の予測や診断には使えないことを、2 つの言語で書く', () => {
    expect(BOTH.map((language) => TEXTS[language].madeUp)).toEqual(['数字は仮のもの。自分の会社の予測や診断には使えない。', 'Made-up figures. No forecast or diagnosis of your company.']);
  });

  it.each(BOTH)('%s: 始まり、途中、不足、知らせが出ている間、共有 URL で途中から開いたとき、どこでも出ている', (language) => {
    const said = [TEXTS[language].madeUp];
    showAt('v=9'); // 読めない URL。知らせが出て、始まりになる
    press(LANGUAGES[language]);
    expect([document.querySelectorAll('[role="alert"]').length, notice()]).toEqual([1, said]);
    for (let i = 0; i < 9; i += 1) {
      press(TEXTS[language].controls.step);
      expect(notice()).toEqual(said);
    }
    expect(slider(TEXTS[language].controls.history).getAttribute('aria-valuenow') ?? slider(TEXTS[language].controls.history).value).toBe('9');
  });

  it('条件を変えて、どの実験でもなくなっても出る', () => {
    show();
    slide('伸び（月）', 25 * MAN);
    expect([TEXTS.ja.custom, notice()]).toEqual([document.querySelector<HTMLSelectElement>('header select')!.selectedOptions[0]!.textContent, [TEXTS.ja.madeUp]]);
  });

  it('共有 URL で、途中から開いても出る。始まりの解説の、省いたものの文も残す', () => {
    showAt('v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10');
    expect([where(), notice()]).toEqual(['3 か月目・原価の支払いで不足', [TEXTS.ja.madeUp]]);
    press('Reset');
    expect([notice(), region('解説').textContent.includes('固定費・税・利息・在庫は入れていない')]).toEqual([[TEXTS.ja.madeUp], true]);
  });
});

describe('続きの印（UI-21、AD-30）', () => {
  /** 送る所の高さ、中身の高さ。送る所ごとに決める */
  const heights = new Map<Element, { pane: number; content: number }>();
  const watched: { readonly tell: () => void; readonly seen: Element[] }[] = [];
  /** 大きさが変わったと、見張っている人に知らせる */
  const resize = (element: Element): void => act(() => void watched.filter(({ seen }) => seen.includes(element)).forEach(({ tell }) => tell()));
  /** 大きさのある画面にする。はじめは、どの欄も、中身が収まっている */
  function measure(): void {
    heights.clear();
    watched.length = 0;
    vi.stubGlobal('ResizeObserver', class {
      private readonly mine: { readonly tell: () => void; readonly seen: Element[] };
      constructor(tell: () => void) {
        this.mine = { tell, seen: [] };
        watched.push(this.mine);
      }
      observe(element: Element): void {
        this.mine.seen.push(element);
        this.mine.tell();
      }
      disconnect(): void {
        watched.splice(watched.indexOf(this.mine), 1);
      }
    });
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return heights.get(this)?.pane ?? 100;
    });
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return Math.max(heights.get(this)?.content ?? 0, heights.get(this)?.pane ?? 100);
    });
  }
  const marksIn = (place: Element): string[] => [...place.querySelectorAll('[data-part="more"]')].map((each) => each.textContent);
  const paneIn = (place: Element): Element => place.querySelector('.scroll-pane')!;
  /** 中身だけの高さを変える。送る所の大きさは変わらないので、中身の側にだけ知らせが来る */
  function fill(pane: Element, content: number): void {
    heights.set(pane, { pane: 100, content });
    resize(pane.firstElementChild!);
  }
  function scroll(pane: Element, to: number): void {
    pane.scrollTop = to;
    fireEvent.scroll(pane);
  }
  /** 印の出る 4 つの所 */
  const places: Readonly<Record<string, () => Element>> = {
    解説: () => region('解説'),
    値の欄: () => region('値の欄'),
    図の下の説明: () => region('すき間の図'),
    使い方の案内: () => openHelp(),
  };

  it.each(Object.keys(places))('%s: 送り残しが 2 ピクセルまでなら出ず、3 から出る。終わりまで送ると消え、戻すと出る', (name) => {
    measure();
    show();
    const place = places[name]!();
    const pane = paneIn(place);
    expect([marksIn(place), pane.childElementCount]).toEqual([[], 1]); // 中身は、1 つの要素にまとめてある
    fill(pane, 102);
    expect(marksIn(place)).toEqual([]);
    fill(pane, 103);
    expect(marksIn(place)).toEqual(['▼ 続き']);
    fill(pane, 400);
    scroll(pane, 297);
    expect(marksIn(place)).toEqual(['▼ 続き']);
    scroll(pane, 298);
    expect(marksIn(place)).toEqual([]);
    scroll(pane, 0);
    expect(marksIn(place)).toEqual(['▼ 続き']);
    fill(pane, 90); // 中身が短くなった
    expect(marksIn(place)).toEqual([]);
    // 中身はそのままで、送る所だけが低くなった
    heights.set(pane, { pane: 50, content: 90 });
    resize(pane);
    expect(marksIn(place)).toEqual(['▼ 続き']);
  });

  it('ほかの欄には出ない。押すものではなく、読み上げにも出さない', () => {
    measure();
    show();
    fill(paneIn(region('解説')), 300);
    const marks = [...document.querySelectorAll('[data-part="more"]')];
    expect(marks.map((each) => [each.closest('section')!.getAttribute('aria-label'), each.getAttribute('aria-hidden'), each.tagName, each.closest('button, .scroll-pane')])).toEqual([['解説', 'true', 'SPAN', null]]);
    expect(hasButton(/続き/)).toBe(false);
  });

  it('タブを替えると、新しい中身で決め直す。前の欄は、もう見張らない。言語を替えると、字も替わる', () => {
    measure();
    show();
    const values = region('値の欄');
    const old = paneIn(values);
    fill(old, 300);
    choose('値の欄', '結末と上限');
    expect([paneIn(values) === old, marksIn(values), watched.some(({ seen }) => seen.includes(old))]).toEqual([false, [], false]);
    fill(paneIn(values), 300);
    expect(marksIn(values)).toEqual(['▼ 続き']);
    press('English');
    expect(marksIn(region('Values'))).toEqual(['▼ more']);
    pressHelp('en', 'words');
    press('日本語');
    pressHelp('ja', 'start'); // 閉じたときのタブで開くので、別のタブへ替える
  });
  /** 案内も、タブごとに決め直す */
  function pressHelp(language: Language, next: 'words' | 'start'): void {
    const { open, tabs } = HELP_TEXTS[language];
    const mark = [{ ja: '▼ 続き', en: '▼ more' }[language]];
    const dialog = openHelp(open);
    fill(paneIn(dialog), 300);
    expect(marksIn(dialog)).toEqual(mark);
    fireEvent.click(within(dialog).getByRole('tab', { name: tabs[next] }));
    expect(marksIn(help())).toEqual([]);
    fill(paneIn(help()), 300);
    expect(marksIn(help())).toEqual(mark);
    pressEscape();
  }

  it('取引が替わると、解説は初めに戻るので、終わりまで送って消えた印が、また出る', () => {
    measure();
    show();
    const pane = paneIn(region('解説'));
    fill(pane, 300);
    scroll(pane, 200);
    expect(marksIn(region('解説'))).toEqual([]);
    press(STEP);
    expect([pane.scrollTop, paneIn(region('解説')) === pane]).toEqual([0, true]);
    fireEvent.scroll(pane); // ブラウザーは、送る位置が変わると知らせる
    expect(marksIn(region('解説'))).toEqual(['▼ 続き']);
  });
});

describe('狭い窓の、解説の欄の Step（UI-22）', () => {
  const both = (): readonly (readonly [boolean, string | null])[] => [
    [isOff(BACK), whyOf(BACK)],
    [isOff(STEP), whyOf(STEP)],
  ];
  const walks = (): readonly (readonly [boolean, string | null])[] => [walk(BACK), walk()].map((each) => [each.getAttribute('aria-disabled') === 'true', whyIn(each)] as const);

  it('操作の欄のものと、同じ名前で 1 つずつある。「◀」は、読み上げでは「◀ Step Back」', () => {
    show();
    expect(within(region('解説')).getAllByRole('button').map((each) => [each.firstChild!.textContent, each.getAttribute('aria-label')])).toEqual([['◀', BACK], [STEP, null]]);
    press('English');
    expect(within(region('What happened')).getAllByRole('button').map((each) => each.firstChild!.textContent)).toEqual(['◀', STEP]);
  });

  it.each(UNITS)('どちらで進めて・戻しても、同じ所へ着く。単位は、操作の欄で選んだもの（%s）', (unit: StepUnit) => {
    const walkThrough = (isInStory: boolean): readonly string[] => {
      const seen = [where()];
      for (const name of [STEP, STEP, STEP, BACK, STEP, BACK, BACK]) {
        if (isInStory) fireEvent.click(walk(name));
        else press(name);
        seen.push(`${where()} ${clock()} ${heading()}`);
      }
      return seen;
    };
    show();
    openExperiment('flat-1');
    choose('1 回に進むのは', TEXTS.ja.controls.units[unit]);
    const above = walkThrough(false);
    press('Reset');
    expect(walkThrough(true)).toEqual(above);
    expect(new Set(above).size).toBeGreaterThan(3);
  });

  it('押せないときと、そのわけも同じ。始まり、途中、不足、36 か月の終わり', () => {
    show();
    const scenes: string[] = [];
    const look = (): void => {
      expect(walks()).toEqual(both());
      scenes.push(JSON.stringify(both().map(([off]) => off)));
    };
    look();
    press(STEP);
    look();
    press('足りなくなる直前へ');
    press(STEP);
    look();
    const position = Number(slider('履歴').value);
    fireEvent.click(walk()); // 押せない
    expect(Number(slider('履歴').value)).toBe(position);
    openExperiment('flat-1');
    choose('1 回に進むのは', '1 か月');
    press(STEP, 36);
    look();
    expect(scenes).toEqual(['[true,false]', '[false,false]', '[false,true]', '[false,true]']);
  });

  it('動いている間に押すと、止めて 1 つ進む', () => {
    show();
    press('▶ Run');
    const before = Number(slider('履歴').value);
    fireEvent.click(walk());
    expect([Number(slider('履歴').value), hasButton('▶ Run')]).toEqual([before + 1, true]);
    leave('pagehide');
  });

  it.each(['12 を元手に足して続ける', '2 か月目の納品（130）へ'])('不足の「%s」を押した後のフォーカスは、見えているほうの Step へ', (name) => {
    for (const isNarrow of [true, false]) {
      show();
      const shown = walk();
      // 隠れているボタンには、`offsetParent` が無い
      Object.defineProperty(shown, 'offsetParent', { configurable: true, get: () => (isNarrow ? document.body : null) });
      press('足りなくなる直前へ');
      press(STEP);
      focus(button(name));
      press(name);
      expect([isNarrow, document.activeElement === (isNarrow ? shown : button(STEP))]).toEqual([isNarrow, true]);
      document.body.replaceChildren();
    }
  });
});

describe('不足のときの並び（UI-22、設計書 7.6）', () => {
  it('足りない理由の 1 文（払う額と、いまの現金）が、どの不足でも、ボタンと分けて置いてある', () => {
    show();
    // 原価の支払いと、返済（1 か月早く返すと、返せない。EXP-04）
    for (const [id, knob, value, payment] of [['flat-1', '伸び（月）', 40 * MAN, '仕入れ先に払う 144 万円に対し、現金は 108。'], ['long-1', '伸び（月）', 0, '仕入れ先に払う 80 万円に対し、現金は 0。'], ['loan-1', '返す月', 11, '貸し手に返す 100 万円に対し、現金は 80。']] as const) {
      openExperiment(id);
      slide(knob, value);
      press('足りなくなる直前へ');
      press(STEP);
      const told = region('解説').querySelector('.told')!;
      const reason = told.querySelector('.told-first')!.textContent;
      expect([...told.children].map(({ className }) => className)).toEqual(['told-head', 'told-first', 'told-body', 'entry']);
      expect([told.classList.contains('is-short'), reason, told.querySelectorAll('.told-first > p').length]).toEqual([true, payment, 1]);
    }
  });
});
