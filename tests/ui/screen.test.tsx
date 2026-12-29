import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from '../../src/samples';
import { ja } from '../../src/text/ja';
import { button, choiceIn, choose, chosen, clock, drawn, equation, experiment, figure, focus, hasButton, hasSlider, heading, isOff, leave, linesAhead, openExperiment, part, pass, press, show, slide, slider, spoken, whyOf } from './page';

// 画面を動かすテスト（UI-01・02・06・08〜10、STP-04〜07、設計書 5.4・5.14）。実装の 1 で作った所まで

const NEEDS = '現金が足りず、支払えない。足りない分を元手に足すか、条件を変えると、続けられる。';
const RUN = '▶ Run';
const PAUSE = '⏸ Pause';
const STEP = 'Step ▶';
const BACK = '◀ Step Back';
const TO_SHORTAGE = '足りなくなる直前へ';
const SPEED = '1 秒に進む回数';
/** 「伸びる会社」の、初めての不足まで進める */
const toShortage = (): void => press(STEP, 10);

describe('開いたとき（UI-01、EXP-01）', () => {
  it('「伸びる会社」の始まり。結末と伸びの上限は、進める前から出ている', () => {
    show();
    expect([experiment(), clock(), heading(), hasButton(RUN)]).toEqual(['伸びる会社', '0 / 36 か月目', '始まり', true]);
    expect(part('outcome')).toBe('この条件では（単位: 万円）: 3 か月目の原価の支払いで 12 足りない ／ 伸びの上限は 20。それより上は、50 まで、どれも不足する（36 か月の中で調べた結果）');
    expect(equation()).toEqual({ 現金: '200（+200）', 元手: '200（+200）', 利益の累計: '0', 売掛金: '0', 買掛金: '0', 前受金: '0', 借入金: '0' });
    expect([...document.querySelectorAll('[data-part="unit"]')].map((each) => each.textContent)).toEqual(['万円', '単位万円']); // 図と、式の欄
    expect(figure().getAttribute('aria-label')).toBe('すき間の図。元手＋利益 200 万円、現金 200 万円、すき間 0 万円');
  });
});

describe('進める・戻す（STP-01〜07、UI-09・10）', () => {
  it('Step で 1 件ずつ進み、不足で止まる。元手に足すと、仮の続きになる', () => {
    show();
    press(STEP);
    expect([heading(), clock()]).toEqual(['1 か月目・受注', '1 / 36 か月目']);
    press(STEP, 9);
    expect(heading()).toBe('3 か月目・不足');
    expect([whyOf(STEP), whyOf(RUN)]).toEqual([NEEDS, NEEDS]);
    fireEvent.click(button(STEP)); // 押しても、進まない
    expect(heading()).toBe('3 か月目・不足');
    expect(figure().getAttribute('aria-label')).toBe('すき間の図。元手＋利益 278 万円、現金 116 万円、すき間 162 万円。支払いに 12 万円足りない');
    press('12 を元手に足して続ける');
    expect([heading(), clock(), part('parts')]).toEqual(['3 か月目・足した元手', '仮の続き（12 を足した）3 / 36 か月目', '200＋足した 12']);
    expect(equation()).toMatchObject({ 現金: '128（+12）', 元手: '212（+12）', 利益の累計: '78', 売掛金: '290', 買掛金: '128' });
    // 結末は、初めの条件のまま
    expect(part('outcome')).toContain('3 か月目の原価の支払いで 12 足りない');
  });

  it('足した後に戻ってきた不足では、「足した続きへ」と書き、Step でも進める', () => {
    show();
    toShortage();
    press('12 を元手に足して続ける');
    press(BACK);
    expect([heading(), hasButton('12 を元手に足して続ける'), hasButton('12 を足した続きへ'), isOff(STEP)]).toEqual(['3 か月目・不足', false, true, false]);
    press('12 を足した続きへ');
    expect(heading()).toBe('3 か月目・足した元手');
  });

  it('1 か月ずつ進める。Step Back・Reset・足りなくなる直前へは、押せないときに、わけが出る', () => {
    show();
    expect([whyOf(BACK), whyOf('Reset'), whyOf(TO_SHORTAGE)]).toEqual(['ここが始まり。', 'まだ 1 つも進めていない。', null]);
    choose('1 回に進むのは', '1 か月');
    press(STEP);
    expect([heading(), chosen('1 回に進むのは')]).toEqual(['1 か月目・原価の支払い', '1 か月']);
    press(TO_SHORTAGE);
    expect(heading()).toBe('3 か月目・入金');
    press('Reset');
    expect([heading(), whyOf('Reset')]).toEqual(['始まり', 'まだ 1 つも進めていない。']);
    openExperiment('flat-1');
    expect(whyOf(TO_SHORTAGE)).toBe('この条件では、36 か月の中で、足りなくなることは無い。');
    press(STEP, 36);
    expect([clock(), whyOf(STEP), whyOf(RUN)]).toEqual(['36 / 36 か月目', '36 か月の終わり。', '36 か月の終わり。']);
  });

  it('履歴のつまみは、着いたことのある所だけを行き来する', () => {
    show();
    toShortage();
    expect([slider('履歴').max, slider('履歴').value, spoken('履歴')]).toEqual(['10', '10', '3 か月目・不足']);
    slide('履歴', 2);
    expect([heading(), slider('履歴').max, spoken('履歴')]).toEqual(['1 か月目・納品', '10', '1 か月目・納品']);
    expect(drawn('veil')).toHaveLength(1);
  });
});

describe('再生（UI-10、設計書 5.4）', () => {
  it('押すとすぐ 1 つ進み、1 秒ごとに進んで、不足で止まる', () => {
    show();
    press(RUN);
    expect([heading(), hasButton(PAUSE), hasButton(RUN)]).toEqual(['1 か月目・受注', true, false]);
    pass(999);
    expect(heading()).toBe('1 か月目・受注');
    pass(1);
    expect(heading()).toBe('1 か月目・納品');
    pass(60_000);
    expect([heading(), hasButton(PAUSE), whyOf(RUN)]).toEqual(['3 か月目・不足', false, NEEDS]);
  });

  it('Pause で止まり、続きから動く', () => {
    show();
    press(RUN);
    press(PAUSE);
    pass(5000);
    expect(heading()).toBe('1 か月目・受注');
    press(RUN);
    expect(heading()).toBe('1 か月目・納品');
    press(PAUSE);
  });

  it.each([['½', 2000], ['1', 1000], ['2', 500]] as const)('1 秒に %s 回なら、%d ミリ秒ごとに進む', (speed, wait) => {
    show();
    choose(SPEED, speed);
    press(RUN);
    pass(wait - 1);
    expect(heading()).toBe('1 か月目・受注');
    pass(1);
    expect(heading()).toBe('1 か月目・納品');
    pass(wait);
    expect(heading()).toBe('1 か月目・原価の支払い');
  });

  it('動いている間に速さを替えると、待ちを数え直す', () => {
    show();
    press(RUN);
    pass(900);
    choose(SPEED, '½');
    pass(1999);
    expect(heading()).toBe('1 か月目・受注');
    pass(1);
    expect(heading()).toBe('1 か月目・納品');
  });

  it.each(['visibilitychange', 'pagehide'] as const)('ページが隠れると止まり、戻っても動き出さない（%s）', (by) => {
    show();
    press(RUN);
    leave(by);
    pass(5000);
    expect([heading(), hasButton(RUN)]).toEqual(['1 か月目・受注', true]);
  });

  it('動いている間にほかの操作をすると、止まる。見え方を替えても、止まらない', () => {
    show();
    press(RUN);
    press('先も見せる');
    choose('見る範囲（か月）', '12');
    expect(hasButton(PAUSE)).toBe(true);
    press(STEP);
    expect([heading(), hasButton(PAUSE)]).toEqual(['1 か月目・納品', false]);
    press(RUN);
    slide('伸び（月）', 200_000);
    expect([heading(), hasButton(PAUSE)]).toEqual(['始まり', false]);
  });
});

describe('条件と実験（DEF-01、EXP-01、AD-18・19）', () => {
  it('7 つの実験を選べる。値を変えると「自分で決めた条件」になり、戻すと実験の名前に戻る', () => {
    show();
    for (const { id } of EXPERIMENTS) {
      openExperiment(id);
      expect(experiment()).toBe(ja.experiments[id]);
    }
    openExperiment('growing-1');
    slide('伸び（月）', 190_000);
    expect([experiment(), spoken('伸び（月）'), part('outcome')!.includes('36 か月、足りる')]).toEqual(['自分で決めた条件', '19 万円', true]);
    slide('伸び（月）', 200_000);
    expect(experiment()).toBe('伸びの上限');
    slide('伸び（月）', 300_000);
    expect(experiment()).toBe('伸びる会社');
  });

  it('続けて変えて元の値に戻すと、元の所に戻る。別の条件に移ると、そこからやり直す', () => {
    show();
    press(STEP, 3);
    slide('伸び（月）', 310_000);
    expect(heading()).toBe('始まり');
    slide('伸び（月）', 300_000);
    expect(heading()).toBe('1 か月目・原価の支払い');
    slide('伸び（月）', 310_000);
    choose('支払い', '翌月末');
    slide('伸び（月）', 300_000);
    expect(heading()).toBe('始まり');
  });

  it('入金は 3 つ、支払いは 2 つから選ぶ。支払いを待ってもらうと、取引先への影響を書く', () => {
    show();
    const note = '取引先の入金は 1 か月遅くなる。';
    expect([chosen('入金'), chosen('支払い'), document.body.textContent.includes(note)]).toEqual(['翌々月末', '当月末', false]);
    choose('支払い', '翌月末');
    expect([chosen('支払い'), document.body.textContent.includes(ja.gap.moved), experiment()]).toEqual(['翌月末', true, '支払いを遅らせる']);
    choose('入金', '当月末');
    expect([document.body.textContent.includes(ja.gap.moved), document.body.textContent.includes(ja.gap.later)]).toEqual([false, true]);
  });

  it('借入を「あり」にすると、3 つのつまみが出る。返す月は、借りる月より後になるようにずれる', () => {
    show();
    expect([chosen('借入'), hasSlider('借りる額')]).toEqual(['無し', false]);
    choose('借入', 'あり');
    expect(['借りる額', '借りる月', '返す月'].map(spoken)).toEqual(['100 万円', '3 か月目', '12 か月目']);
    slide('借りる月', 20);
    expect(spoken('返す月')).toBe('21 か月目');
    slide('借りる月', 3);
    expect(spoken('返す月')).toBe('12 か月目');
    choose('借入', '無し');
    expect([hasSlider('借りる額'), experiment()]).toEqual([false, '伸びる会社']);
  });

  it('伸びの上限の ▼ は、上限があるときだけ付く', () => {
    show();
    const at = (): string | undefined => document.querySelector<HTMLElement>('[data-part="limit"]')?.style.getPropertyValue('--at');
    expect(at()).toBe('0.4');
    slide('初めの元手', 0);
    expect([at(), part('outcome')!.includes('伸び 0 でも不足する')]).toEqual([undefined, true]);
  });
});

describe('つまみの作り直し（AD-21、設計書 5.14）', () => {
  it('実験を選ぶと、つまみを作り直す。条件を変えただけでは、作り直さない', () => {
    show();
    choose('借入', 'あり');
    const all = (): readonly Element[] => [...document.querySelectorAll('input[type="range"]')];
    const before = all();
    expect(before).toHaveLength(8); // 履歴、伸び、元手、原価の割合、前金と、借入の 3 つ
    slide('伸び（月）', 310_000);
    expect(all()).toEqual(before);
    openExperiment('loan-1');
    expect([all().length, before.filter((each) => each.isConnected)]).toEqual([8, []]);
  });

  it('フォーカスは、同じつまみに戻す。借入のつまみが消えていれば「無し」へ。ほかの所にあれば、動かさない', () => {
    show();
    for (const name of ['伸び（月）', '履歴']) {
      focus(slider(name));
      openExperiment('loan-1');
      expect(document.activeElement).toBe(slider(name));
    }
    fireEvent.blur(slider('履歴')); // 窓から外れただけ。ページの中の位置は変わらない
    openExperiment('loan-1');
    expect(document.activeElement).toBe(slider('履歴'));
    focus(slider('返す月'));
    openExperiment('flat-1');
    expect(document.activeElement).toBe(choiceIn('借入', '無し'));
    focus(button(STEP));
    openExperiment('growing-1');
    expect(document.activeElement).toBe(button(STEP));
    focus(slider('伸び（月）'));
    focus(button(STEP)); // つまみから、ほかへ移った後
    openExperiment('flat-1');
    expect(document.activeElement).toBe(button(STEP));
  });

  it('「足して続ける」を押すとボタンが消えるので、フォーカスを Step へ移す。フォーカスが無ければ、動かさない', () => {
    show();
    toShortage();
    press('12 を元手に足して続ける');
    expect(document.activeElement).toBe(document.body);
    press(BACK);
    focus(button('12 を足した続きへ'));
    press('12 を足した続きへ');
    expect(document.activeElement).toBe(button(STEP));
  });
});

describe('すき間の図（UI-02・08）', () => {
  it('「先も見せる」を切ると、先の線と ✕ が消える。Step でも実験を選んでも、切ったまま', () => {
    show();
    expect([linesAhead(), drawn('shortage').length]).toEqual([2, 1]);
    press('先も見せる');
    expect([linesAhead(), drawn('shortage').length]).toEqual([0, 0]);
    press(STEP);
    openExperiment('limit-1');
    expect([linesAhead(), button('先も見せる').getAttribute('aria-pressed')]).toEqual([0, 'false']);
  });

  it('範囲は、いまの月が入るものだけを選べる。入らなくなったら広がり、戻ると、選んだ範囲に戻る', () => {
    show();
    openExperiment('flat-1');
    choose('1 回に進むのは', '1 か月');
    const span = '見る範囲（か月）';
    press(STEP, 6);
    expect(chosen(span)).toBe('6');
    press(STEP);
    expect([chosen(span), choiceIn(span, '6').getAttribute('aria-disabled')]).toEqual(['12', 'true']);
    choose(span, '6'); // 押しても、変わらない
    expect([chosen(span), document.getElementById(choiceIn(span, '6').getAttribute('aria-describedby')!)!.textContent]).toEqual(['12', 'いまの 7 か月目が、入らない。']);
    press(BACK);
    expect([clock(), chosen(span)]).toEqual(['6 / 36 か月目', '6']);
  });

  it('不足で止まると、✕ と足りない額を書く。足すと、足した元手の印が付く', () => {
    show();
    toShortage();
    expect([drawn('label-short').map((each) => each.textContent), drawn('top-up').length, linesAhead()]).toEqual([['✕ 12 足りない'], 0, 0]);
    press('12 を元手に足して続ける');
    expect([drawn('label-short').length, drawn('top-up').length, linesAhead()]).toEqual([0, 1, 2]);
  });
});

describe('ほかの操作（UI-07）', () => {
  it('開いているかを、ボタンが伝える', () => {
    show();
    const isOpen = (): string | null => button('ほかの操作').getAttribute('aria-expanded');
    expect(isOpen()).toBe('false');
    press('ほかの操作');
    expect(isOpen()).toBe('true');
  });
});
