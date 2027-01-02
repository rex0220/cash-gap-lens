import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EXPERIMENTS } from '../../src/samples';
import { ja } from '../../src/text/ja';
import { gazeAt } from '../../src/ui/model/gaze';
import { button, choose, chosen, clock, comparing, experiment, focus, hasButton, where, openExperiment, part, pass, press, show, slide, slider, spoken } from './page';

// 眺める（UI-07・11、設計書 5.11）。奥の操作に移れないことと、消える・出る見た目は、本物のブラウザーで確かめる

const OPEN = '⛶ 眺める';
const SPEED = '1 秒に進む回数';
const dialog = (): HTMLDialogElement => screen.getByRole<HTMLDialogElement>('dialog', { name: '眺める' });
const back = (): HTMLElement => within(dialog()).getByRole('button', { name: '戻る（Esc）' });
const isGone = (): boolean => screen.queryByRole('dialog') === null;
const isFaded = (): boolean => back().classList.contains('opacity-0');
const scene = (): readonly (string | null)[] => ['gaze-name', 'gaze-at', 'gaze-look'].map(part);
/** 不足の所に書く字。要件 7.1 の表から直に書く */
const SHORTS: Readonly<Record<string, string>> = { 'growing-1': '3 か月目の原価の支払いで 12 足りない', 'long-1': '5 か月目の原価の支払いで 80 足りない', 'delay-first-1': '3 か月目の原価の支払いで 40 足りない' };
/** 図の読み上げの名前と、その回の計算が合うか */
const isShowing = (count: number): boolean => {
  const { id, session } = gazeAt(count);
  const { month, shortage } = session.run.records[session.position]!;
  const [name, at, look] = scene();
  return name === ja.experiments[id] && look === ja.gaze.looks[id] && at === (shortage ? SHORTS[id] : month === 0 ? '始まり' : `${month} か月目の終わり`);
};
/** ページが隠れたか、見えたことを伝える */
const turn = (visibility: DocumentVisibilityState): void => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  fireEvent(document, new Event('visibilitychange'));
};

describe('眺める（UI-07・11）', () => {
  it('窓いっぱいのダイアログで開き、実験の名前・月・見る所を書いて、1 か月ずつ進む。11 の後は、初めに戻る（UI-17・28）', () => {
    show();
    expect(button(OPEN).getAttribute('aria-haspopup')).toBe('dialog');
    press(OPEN);
    expect([dialog().open, document.activeElement === dialog(), scene(), dialog().textContent.includes('12 か月目までの紹介')]).toEqual([true, true, ['横ばいの会社', '始まり', ja.gaze.looks['flat-1']], true]);
    const names: string[] = [];
    let count = 0;
    for (; count < 155; count += 1) {
      expect(isShowing(count), String(count)).toBe(true);
      if (names.at(-1) !== part('gaze-name')) names.push(part('gaze-name')!);
      pass(1000);
    }
    expect(names).toEqual([...EXPERIMENTS.map(({ id }) => ja.experiments[id]), '横ばいの会社']);
    fireEvent.click(back());
  });

  it('不足では、足りない額を書いて止まり、「前」の点線を重ねる。塗りと線の見本が付く（UI-02・05）', () => {
    show();
    press(OPEN);
    while (part('gaze-name') !== '伸びる会社') pass(1000);
    pass(3000);
    expect(part('gaze-at')).toBe('3 か月目の原価の支払いで 12 足りない');
    const inside = (name: string): number => dialog().querySelectorAll(`[data-part="${name}"]`).length;
    expect([inside('before'), inside('cross'), inside('veil'), inside('ahead') > 0 && dialog().querySelectorAll('[data-part="ahead"] path:not([d=""])').length]).toEqual([1, 1, 0, 0]);
    expect(within(dialog()).getByRole('img').getAttribute('aria-label')).toContain('現金 116 万円');
    expect(dialog().querySelector('[data-part="legend"]')!.textContent).toBe('売掛金借入金前受金買掛金点線は「前」。' + ja.gap.note);
    fireEvent.click(back());
  });

  it('開発が長い会社では、作りかけの塗りと見本と、重ねて塗ることの説明も出る（UI-14・17、P39）', () => {
    show();
    press(OPEN);
    while (part('gaze-name') !== '開発が長い会社') pass(1000);
    pass(5000);
    expect(part('gaze-at')).toBe('5 か月目の原価の支払いで 80 足りない');
    expect(dialog().querySelector('[data-part="workInProgress"] path')?.getAttribute('d')).toBeTruthy();
    expect(dialog().querySelector('[data-part="legend"]')!.textContent).toBe('売掛金作りかけ借入金前受金買掛金点線は「前」。' + ja.gap.note + ja.gap.covered);
    while (part('gaze-name') !== '長い開発で前金をもらう') pass(1000);
    pass(12_000);
    expect([part('gaze-at'), part('gaze-look')]).toEqual(['12 か月目の終わり', ja.gaze.looks['long-advance-1']]);
    fireEvent.click(back());
  });

  it('速さは、入る前に選んでいたもの。入るたびに、初めから', () => {
    show();
    choose(SPEED, '2');
    press(OPEN);
    pass(2000);
    expect(isShowing(4)).toBe(true);
    fireEvent.click(back());
    choose(SPEED, '½');
    press(OPEN);
    expect(isShowing(0)).toBe(true);
    pass(3900);
    expect(isShowing(1)).toBe(true);
    fireEvent.click(back());
  });

  const WAYS: readonly (readonly [string, () => void])[] = [
    ['「戻る」', () => void fireEvent.click(back())],
    ['Esc', () => void fireEvent(dialog(), new Event('cancel', { cancelable: true }))],
  ];
  it.each(WAYS)('%sで終えると、入る前の状態と見え方に戻り、止まっている。続けている変更は区切らない。フォーカスは「眺める」へ', (_, leave) => {
    show();
    openExperiment('loan-1');
    choose('値の欄', '比べる');
    press('Step ▶', 5);
    slide('伸び（月）', 310_000);
    press('▶ Run');
    pass(2000);
    const state = (): unknown[] => [experiment(), clock(), where(), slider('履歴').max, spoken('伸び（月）'), chosen('値の欄'), comparing().getAttribute('aria-pressed')];
    const before = state();
    focus(button(OPEN));
    press(OPEN);
    expect(hasButton('⏸ Pause')).toBe(false); // 奥は止まっている
    pass(30_000);
    leave();
    expect([isGone(), document.activeElement === button(OPEN), hasButton('▶ Run'), state()]).toEqual([true, true, true, before]);
    pass(10_000);
    expect(state()).toEqual(before);
  });

  it('変え始めたつまみを、眺めた後に元の値へ戻すと、元の位置に戻る（STP-05、設計書 5.4）', () => {
    show();
    press('Step ▶', 5);
    const before = [where(), clock()];
    slide('伸び（月）', 310_000);
    const knob = slider('伸び（月）');
    press(OPEN);
    expect(knob.isConnected).toBe(false); // つまみは作り直す（AD-21）
    fireEvent.click(back());
    slide('伸び（月）', 300_000);
    expect([where(), clock()]).toEqual(before);
  });

  it('ページが隠れると止まり、また見えたら続きから動く', () => {
    show();
    press(OPEN);
    pass(3000);
    turn('hidden');
    pass(60_000);
    expect(isShowing(3)).toBe(true);
    turn('visible');
    expect(isShowing(3)).toBe(true);
    pass(2000);
    expect(isShowing(5)).toBe(true);
    fireEvent.click(back());
  });

  it('3 秒さわらなければ、「戻る」が消える。動かすか、押すか、キーを押すと出る。フォーカスがある間は消えない。文は、いつも出ている（EXP-01）', () => {
    show();
    press(OPEN);
    pass(2900);
    expect(isFaded()).toBe(false);
    pass(200);
    expect(isFaded()).toBe(true);
    for (const touch of [() => fireEvent.pointerMove(dialog()), () => fireEvent.pointerDown(dialog()), () => fireEvent.keyDown(dialog(), { key: 'Shift' })]) {
      touch();
      expect(isFaded()).toBe(false);
      pass(2900);
      touch(); // そこから、また 3 秒
      pass(2900);
      expect(isFaded()).toBe(false);
      pass(200);
      expect(isFaded()).toBe(true);
    }
    expect(dialog().querySelector('[data-part="gaze-look"]')!.closest('.opacity-0')).toBeNull();
    act(() => back().focus());
    pass(60_000);
    expect(isFaded()).toBe(false);
    act(() => back().blur());
    expect(isFaded()).toBe(true);
    // 指では、押してすぐに出した「戻る」に、クリックが届く。初めの 1 回は、出すだけにする
    for (const isLeft of [false, true]) {
      fireEvent.pointerDown(back());
      fireEvent.click(back(), { detail: 1 });
      expect(isGone()).toBe(isLeft);
    }
  });

  it('消えている間に、指やマウスで背景を押した後でも、キーボードの「戻る」は 1 回で効く', () => {
    show();
    press(OPEN);
    pass(3100);
    fireEvent.pointerDown(dialog());
    fireEvent.click(dialog(), { detail: 1 });
    act(() => back().focus());
    fireEvent.click(back(), { detail: 0 }); // キーと読み上げソフトから押すと、detail は 0
    expect(isGone()).toBe(true);
  });
});
