import { cleanup, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EXPERIMENTS } from '../../src/samples';
import { TEXTS } from '../../src/text';
import { button, chosen, choose, focus, hasButton, part, pass, press, reopenExperiment, show, slide, slider, where } from './page';

// 2 つの言語（UI-06、設計書 5.10）

const [ja, en] = [TEXTS.ja, TEXTS.en];
const KEY = 'cash-gap-lens-language';
const isPressed = (name: string): boolean => button(name).getAttribute('aria-pressed') === 'true';
const language = (): readonly [boolean, boolean, string] => [isPressed('日本語'), isPressed('English'), document.documentElement.lang];
/** 画面にある数。式の欄、表、図。単位の「¥10,000」は除く */
const numbers = (): string[] => [...document.querySelectorAll('dd, td, svg text')].map((each) => (each.textContent.replace(en.unit, '').match(/[+−]?\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).join(' '));

describe('言語を替える（UI-06）', () => {
  it('ブラウザーの言語で始まり、替えた言語を覚える', () => {
    show();
    expect([language(), localStorage.length]).toEqual([[true, false, 'ja'], 0]); // 選ぶまでは、何も残さない
    press('English');
    expect([language(), localStorage.getItem(KEY)]).toEqual([[false, true, 'en'], 'en']);
    press('日本語');
    expect([language(), localStorage.getItem(KEY)]).toEqual([[true, false, 'ja'], 'ja']);
    expect(localStorage).toHaveLength(1); // 残すのは、これだけ
  });

  // 始まり（結末を伏せている）と、進めて結末を出した所（早く不足する 2 つは、足した所）で、値の欄の 4 つのタブと、2 つの図のすべての組を見る
  it.each(EXPERIMENTS.flatMap(({ id }) => [false, true].map((isMoved) => ({ id, isMoved }))))('画面のすべての文が替わり、同じ数が出る: $id、進めた後 $isMoved', ({ id, isMoved }) => {
    show();
    reopenExperiment(id);
    const short = { 'growing-1': '12', 'delay-first-1': '40' }[id as string];
    if (isMoved && short !== undefined) {
      press('足りなくなる直前へ');
      press('Step ▶');
      press(`${short} を元手に足して続ける`);
    } else if (isMoved) {
      press('Step ▶', 14);
      press(ja.veil.reveal);
    }
    expect(hasButton(ja.veil.reveal)).toBe(!isMoved);
    for (const tab of ['tables', 'versus', 'history', 'limit'] as const)
      for (const figure of ['gap', 'flow'] as const) {
        choose(ja.values.title, ja.values.tabs[tab]);
        choose(ja.chooseFigure, ja[figure].title);
        const before = numbers();
        press('English');
        expect(language()).toEqual([false, true, 'en']);
        expect([chosen(en.values.title), chosen(en.chooseFigure)]).toEqual([en.values.tabs[tab], en[figure].title]); // 見え方も替わらない
        expect(numbers()).toEqual(before);
        const shown = document.body.cloneNode(true) as HTMLElement;
        shown.querySelector('[lang=ja]')!.remove(); // 言語を選ぶボタンの名前だけは、その言語で書く
        expect(shown.innerHTML).not.toMatch(/[ぁ-んァ-ヶ一-龠、。（）「」]/);
        for (const each of shown.querySelectorAll('br')) each.replaceWith(' ');
        for (const each of shown.querySelectorAll('p')) expect(each.textContent).not.toMatch(/[a-z)”%]\.[A-Z“]|[.:]\d+ short|null|undefined/); // 文と文の間が空いている
        press('日本語');
      }
  });

  it('言語を替えると、「3 つの表」を作り直す。Safari と同じ WebKit では、字だけを替えると、列の幅が前の言語のまま残る（P71、設計書 8.8）。進めても、作り直さない', () => {
    show();
    const sheets = (): Element => document.querySelector('.sheets')!;
    const first = sheets();
    press('Step ▶', 3);
    expect(sheets()).toBe(first);
    press('English');
    expect([first.isConnected, sheets().querySelectorAll('table').length]).toEqual([false, 3]);
    const second = sheets();
    press('日本語');
    expect(second.isConnected).toBe(false);
  });

  it('違う条件が 2 つ以上でも、その言語の区切りで並べる', () => {
    show();
    slide('初めの元手', 190 * 10_000);
    expect(part('differences')).toContain('伸び（月） 0 → 30、初めの元手 200 → 190');
    press('English');
    expect(part('differences')).toContain('Growth / month 0 → 30, Starting capital 200 → 190');
  });

  it('図の左下の単位は、英語では字を小さくして、月の数との間を空ける。「眺める」の図も同じ', () => {
    /** 大きい図の、単位と、その字の大きさ */
    const unitIn = (parent: ParentNode): readonly [string, number] => {
      const unit = parent.querySelector('[data-part="unit"]')!;
      return [unit.textContent, Number(unit.getAttribute('font-size'))];
    };
    show();
    const [inJapanese, size] = unitIn(document);
    expect(size).toBeGreaterThan(8);
    press(ja.gaze.open);
    expect([inJapanese, unitIn(screen.getByRole('dialog'))]).toEqual([ja.unit, [ja.unit, size]]);
    press(ja.gaze.back);
    press('English');
    expect(unitIn(document)).toEqual([en.unit, size * 0.85]);
    press(en.gaze.open);
    expect(unitIn(screen.getByRole('dialog'))).toEqual([en.unit, size * 0.85]);
  });

  it('「眺める」も、選んだ言語で出る', () => {
    show();
    press('English');
    press(en.gaze.open);
    pass(1000);
    const dialog = screen.getByRole('dialog', { name: en.gaze.title });
    expect([dialog.textContent.includes(en.gaze.looks['flat-1']), /[ぁ-んァ-ヶ一-龠、。（）「」]/.test(dialog.innerHTML)]).toEqual([true, false]);
    press(en.gaze.back);
  });

  it('覚えた言語で始まる。知らない言語が残っていたら、ブラウザーの言語にする', () => {
    localStorage.setItem(KEY, 'en');
    show();
    expect(language()).toEqual([false, true, 'en']);
  });
  it.each([['fr', 'fr', 'en'], [null, 'en-US', 'en'], ['toString', 'ja-JP', 'ja']])('覚えているもの %s、ブラウザーの言語 %s なら、%s', (saved, preferred, first) => {
    if (saved !== null) localStorage.setItem(KEY, saved);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(preferred);
    show();
    expect([document.documentElement.lang, localStorage.getItem(KEY)]).toEqual([first, saved]); // 選ぶまでは、書かない
  });

  it('localStorage が使えなくても、替えられる', () => {
    const fail = (): never => {
      throw new Error('使えない');
    };
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail });
    show();
    press('English');
    expect(hasButton(en.controls.toShortage)).toBe(true);
  });

  it('言語のボタンは、その言語の名前で読み上げる。替えた後も、押したボタンにフォーカスが残る', () => {
    show();
    const group = screen.getByRole('group', { name: ja.language });
    expect(within(group).getAllByRole('button').map((each) => [each.textContent, each.getAttribute('aria-label'), each.lang])).toEqual([['JA', '日本語', 'ja'], ['EN', 'English', 'en']]);
    focus(button('English'));
    press('English');
    expect([screen.queryByRole('group', { name: en.language }) !== null, document.activeElement === button('English')]).toEqual([true, true]);
  });

  it('動いている間に替えても、状態と動きが変わらず、進む間合いも変わらない', () => {
    /** 途中で言語を 2 回替えるかどうかだけが違う、同じ操作 */
    const play = (isChanging: boolean): readonly unknown[] => {
      show();
      press('▶ Run');
      pass(700);
      if (isChanging) {
        press('English');
        expect(hasButton('⏸ Pause')).toBe(true);
      }
      pass(299);
      if (isChanging) press('日本語');
      const seen = [where()];
      pass(1); // 押してから、ちょうど 1 秒
      seen.push(where());
      pass(1000);
      press('⏸ Pause');
      const all = [...seen, where(), slider(ja.controls.history).max, numbers()];
      cleanup();
      return all;
    };
    const plain = play(false);
    expect(plain.slice(0, 3)).toEqual(['1 か月目・受注', '1 か月目・納品', '1 か月目・原価の支払い']);
    expect(play(true)).toEqual(plain);
  });

  it('続けて変えている条件を、区切らない（STP-05）。元の値に戻すと、元の位置に戻る', () => {
    show();
    press('Step ▶', 4);
    slide('伸び（月）', 100_000);
    press('English');
    expect(slider('Growth / month').value).toBe('100000');
    slide('Growth / month', 300_000);
    press('日本語');
    expect([where(), slider('履歴').max]).toEqual(['2 か月目・受注', '4']);
  });
});
