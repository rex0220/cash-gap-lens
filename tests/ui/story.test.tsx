import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createRun } from '../../src/engine';
import { explain } from '../../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../../src/samples';
import { tellStory, TEXTS } from '../../src/text';
import { button, chosen, choose, comparing, focus, hasButton, heading, openExperiment, pass, press, region, show, slide, slider, where } from './page';

// 解説の欄（UI-03・04、STP-04、設計書 5.5・5.10・5.14）。文の中身は tests/story.test.ts

const STEP = 'Step ▶';
const story = (): HTMLElement => region('解説');
const parts = (name: string): string[] => [...story().querySelectorAll(`[data-part="${name}"]`)].map((each) => each.textContent.trim());
/** 不足のときのボタン */
const goOn = (): string[] => within(story().querySelector<HTMLElement>('.entry')!).getAllByRole('button').map((each) => each.textContent);
const status = (): string => within(story()).getByRole('status').textContent;
const journal = (): string[] => within(story()).queryAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent).join(' '));
const paragraphs = (id: ExperimentId, position: number, isComparing: boolean): readonly string[] => {
  const find = (each: ExperimentId) => createRun(EXPERIMENTS.find((experiment) => experiment.id === each)!.conditions);
  const { before } = EXPERIMENTS.find((experiment) => experiment.id === id)!;
  return tellStory(explain(find(id), position, isComparing && before ? find(before) : null), TEXTS.ja).paragraphs;
};

describe('解説の欄（UI-03）', () => {
  it('進めると、題、動いた額、本文、仕訳が替わる。戻すと元に戻る', () => {
    show();
    expect([heading(), parts('moved'), journal()]).toEqual(['始まり・会社を始めた', ['利益 動かない現金 +200'], ['借方（左） 現金 200', '貸方（右） 資本金（元手） 200']]);
    press(STEP);
    expect([heading(), parts('moved'), journal(), story().textContent.includes('帳簿は動かないので、仕訳は無い。')]).toEqual(['1 か月目・注文を受けた', ['利益 動かない現金 動かない'], [], true]);
    press(STEP);
    expect([heading(), parts('moved'), journal()]).toEqual(['1 か月目・納品した。利益だけが増えた', ['利益 +20現金 動かない'], ['借方（左） 売掛金 100', '借方（左） 売上原価 80', '貸方（右） 売上 100', '貸方（右） 買掛金 80']]);
    press(STEP);
    expect([heading(), parts('moved'), journal()]).toEqual(['1 か月目・原価を払った。現金だけが減った', ['利益 動かない現金 −80'], ['借方（左） 買掛金 80', '貸方（右） 現金 80']]);
    press('◀ Step Back', 3);
    expect(heading()).toBe('始まり・会社を始めた');
    expect(parts('paragraph')).toEqual(paragraphs('growing-1', 0, true));
  });

  it('分かれ目の段落は、比べているときだけ、1 段落目のすぐ次に出る（CMP-01・04）', () => {
    show();
    choose('1 回に進むのは', '1 か月');
    press(STEP, 2);
    const run = createRun(EXPERIMENTS.find(({ id }) => id === 'growing-1')!.conditions);
    const position = run.records.findIndex(({ month, kind }) => month === 2 && kind === 'pay-cost');
    expect(parts('paragraph')).toEqual(paragraphs('growing-1', position, true));
    expect(parts('paragraph')[1]).toContain('現金が「前」と分かれた（前 40、後 16）');
    fireEvent.click(comparing());
    expect(parts('paragraph')).toEqual(paragraphs('growing-1', position, false));
  });
});

describe('不足のとき（UI-04、STP-04、BIZ-06）', () => {
  /** 「伸びる会社」の、初めの不足 */
  const toShortage = (): void => {
    show();
    press('足りなくなる直前へ');
    press(STEP);
  };

  it('題に足りない額を書き、まだ入金されていない売上を、月と額で並べる。押すと、その納品の直後へ移る', () => {
    toShortage();
    expect([heading(), parts('moved')]).toEqual(['3 か月目・現金が 12 足りず、支払えない', ['利益 動かない現金 動かない']]);
    expect(goOn()).toEqual(['12 を元手に足して続ける', '2 か月目の納品（130）へ', '3 か月目の納品（160）へ']);
    expect(story().querySelector('.told')!.classList.contains('is-short')).toBe(true); // 狭い窓では、ボタンを、理由の 1 文のすぐ下に置く（UI-22、7.6）
    press('2 か月目の納品（130）へ');
    expect([where(), hasButton('12 を元手に足して続ける')]).toEqual(['2 か月目・納品', false]);
    expect(story().querySelector('.told')!.classList.contains('is-short')).toBe(false);
    slide('履歴', Number(slider('履歴').max)); // 選び直さずに、不足へ戻る
    expect([where(), hasButton('12 を元手に足して続ける')]).toEqual(['3 か月目・原価の支払いで不足', true]);
  });

  it.each(['12 を元手に足して続ける', '2 か月目の納品（130）へ'])('「%s」は、押すと消えるので、フォーカスを Step へ移す（5.14）', (name) => {
    toShortage();
    focus(button(name));
    press(name);
    expect(document.activeElement).toBe(button(STEP));
  });

  it('前金をもらう会社では、前金を除いた額を並べる', () => {
    show();
    openExperiment('advance-1');
    slide('伸び（月）', 500_000);
    slide('初めの元手', 1_000_000);
    press('足りなくなる直前へ');
    press(STEP);
    const [month] = /\d+/.exec(where())!;
    const sales = (deal: number): number => (100 + 50 * (deal - 1)) * 0.7;
    expect(goOn().slice(1)).toEqual([Number(month) - 1, Number(month)].map((deal) => `${deal} か月目の納品（${sales(deal)}）へ`));
  });
});

describe('読み上げの知らせ（5.14）', () => {
  it('進めるたびに、解説の題を知らせる。割り込まない。動いている間は知らせず、止まったら知らせる', () => {
    show();
    press(STEP);
    expect([status(), within(story()).getByRole('status').getAttribute('aria-live')]).toEqual(['1 か月目・注文を受けた', null]); // `status` は、割り込まない知らせ
    press('▶ Run');
    pass(1000);
    expect([where(), status()]).toEqual(['1 か月目・原価の支払い', '']);
    press('⏸ Pause');
    expect(status()).toBe('1 か月目・原価を払った。現金だけが減った');
    press('▶ Run');
    pass(60_000);
    expect(status()).toBe('3 か月目・現金が 12 足りず、支払えない'); // 不足で、ひとりでに止まったときも
  });
});

describe('欄の送り方（5.5）', () => {
  it('取引が替わったら、初めから見せる。言語を替えただけ、比べるを切っただけなら、送った所のまま', () => {
    show();
    const pane = story().querySelector<HTMLElement>('.scroll-pane')!;
    press(STEP);
    pane.scrollTop = 30;
    press('English');
    press('日本語');
    fireEvent.click(comparing());
    expect([pane.scrollTop, chosen('1 回に進むのは')]).toEqual([30, '1 件']);
    press(STEP);
    expect(pane.scrollTop).toBe(0);
    pane.scrollTop = 30;
    slide('伸び（月）', 100_000);
    expect(pane.scrollTop).toBe(0);
  });
});
