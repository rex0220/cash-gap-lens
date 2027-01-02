import { act, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EXPERIMENTS } from '../../src/samples';
import { man, TEXTS } from '../../src/text';
import { ja } from '../../src/text/ja';
import { button, choiceIn, choose, chosen, clock, comparing, drawn, equation, experiment, experimentMenu, figure, focus, hasButton, hasSlider, hintsIn, where, isOff, leave, linesAhead, openExperiment, part, pass, press, region, show, slide, slider, spoken, table, whyOf } from './page';

// 画面を動かすテスト（UI-01・02・06・08〜10、STP-04〜07、設計書 5.4・5.14）。実装の 2 で作った所まで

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
  it('「伸びる会社」の始まり。結末と伸びの上限は伏せてあり、「結末を見る」を押すと、進める前でも出る（UI-09・19）', () => {
    show();
    expect(part('outcome')).toBe('結末は、まだ伏せてある。進めて確かめるか、結末を見る');
    press('結末を見る');
    expect([experiment(), clock(), where(), hasButton(RUN)]).toEqual(['伸びる会社', '0 / 36 か月目', '始まり', true]);
    expect(part('outcome')).toBe('この条件では（単位: 万円）: 3 か月目の原価の支払いで 12 足りない ／ 伸びの上限は 20。それより上は、50 まで、どれも不足する（36 か月の中で調べた結果）');
    expect(equation()).toEqual({ 現金: '200（+200）', 元手: '200（+200）', 利益の累計: '0', 売掛金: '0', 買掛金: '0', 前受金: '0', 借入金: '0' });
    expect([...document.querySelectorAll('[data-part="unit"]')].map((each) => each.textContent)).toEqual(['万円', '単位: 万円', '単位万円']); // 図、小さい図、式の欄
    expect(table(/^損益計算書/)).toMatchObject({ 万円: 'この月 累計' });
    expect(figure().getAttribute('aria-label')).toBe('すき間の図。元手＋利益 200 万円、現金 200 万円、すき間 0 万円。「前」の 2 本の線を、点線で重ねている');
  });
});

describe('進める・戻す（STP-01〜07、UI-09・10）', () => {
  it('Step で 1 件ずつ進み、不足で止まる。元手に足すと、仮の続きになる', () => {
    show();
    press(STEP);
    expect([where(), clock()]).toEqual(['1 か月目・受注', '1 / 36 か月目']);
    press(STEP, 9);
    expect(where()).toBe('3 か月目・原価の支払いで不足');
    expect([whyOf(STEP), whyOf(RUN)]).toEqual([NEEDS, NEEDS]);
    fireEvent.click(button(STEP)); // 押しても、進まない
    expect(where()).toBe('3 か月目・原価の支払いで不足');
    expect(figure().getAttribute('aria-label')).toBe('すき間の図。元手＋利益 278 万円、現金 116 万円、すき間 162 万円。支払いに 12 万円足りない。「前」の 2 本の線を、点線で重ねている');
    press('12 を元手に足して続ける');
    expect([where(), clock(), part('parts')]).toEqual(['3 か月目・足した元手（原価の支払い）', '仮の続き（12 を足した）3 / 36 か月目', '200＋足した 12']);
    expect(equation()).toMatchObject({ 現金: '128（+12）', 元手: '212（+12）', 利益の累計: '78', 売掛金: '290', 買掛金: '128' });
    // 結末は、初めの条件のまま
    expect(part('outcome')).toContain('3 か月目の原価の支払いで 12 足りない');
  });

  it('足した後に戻ってきた不足では、「足した続きへ」と書き、Step でも進める', () => {
    show();
    toShortage();
    press('12 を元手に足して続ける');
    press(BACK);
    expect([where(), hasButton('12 を元手に足して続ける'), hasButton('12 を足した続きへ'), isOff(STEP)]).toEqual(['3 か月目・原価の支払いで不足', false, true, false]);
    press('12 を足した続きへ');
    expect(where()).toBe('3 か月目・足した元手（原価の支払い）');
  });

  it('1 か月ずつ進める。Step Back・Reset・足りなくなる直前へは、押せないときに、わけが出る', () => {
    show();
    expect([whyOf(BACK), whyOf('Reset'), whyOf(TO_SHORTAGE)]).toEqual(['ここが始まり。', 'まだ 1 つも進めていない。', null]);
    choose('1 回に進むのは', '1 か月');
    press(STEP);
    expect([where(), chosen('1 回に進むのは')]).toEqual(['1 か月目・原価の支払い', '1 か月']);
    press(TO_SHORTAGE);
    expect(where()).toBe('3 か月目・入金');
    press('Reset');
    expect([where(), whyOf('Reset')]).toEqual(['始まり', 'まだ 1 つも進めていない。']);
    openExperiment('flat-1');
    expect(whyOf(TO_SHORTAGE)).toBeNull(); // 伏せている間は、押せないことで、足りると分かってしまわないようにする（UI-19）
    press(STEP, 36);
    expect([clock(), whyOf(STEP), whyOf(RUN)]).toEqual(['36 / 36 か月目', '36 か月の終わり。', '36 か月の終わり。']);
    expect(whyOf(TO_SHORTAGE)).toBe('この条件では、36 か月の中で、足りなくなることは無い。');
  });

  it('履歴のつまみは、着いたことのある所だけを行き来する', () => {
    show();
    toShortage();
    expect([slider('履歴').max, slider('履歴').value, spoken('履歴')]).toEqual(['10', '10', '3 か月目・原価の支払いで不足']);
    slide('履歴', 0);
    expect([where(), spoken('履歴')]).toEqual(['始まり', '始まり']);
    slide('履歴', 2);
    expect([where(), slider('履歴').max, spoken('履歴')]).toEqual(['1 か月目・納品', '10', '1 か月目・納品']);
    expect(drawn('veil')).toHaveLength(1);
  });
});

describe('再生（UI-10、設計書 5.4）', () => {
  it('押すとすぐ 1 つ進み、1 秒ごとに進んで、不足で止まる', () => {
    show();
    press(RUN);
    expect([where(), hasButton(PAUSE), hasButton(RUN)]).toEqual(['1 か月目・受注', true, false]);
    pass(999);
    expect(where()).toBe('1 か月目・受注');
    pass(1);
    expect(where()).toBe('1 か月目・納品');
    pass(60_000);
    expect([where(), hasButton(PAUSE), whyOf(RUN)]).toEqual(['3 か月目・原価の支払いで不足', false, NEEDS]);
  });

  it('Pause で止まり、続きから動く', () => {
    show();
    press(RUN);
    press(PAUSE);
    pass(5000);
    expect(where()).toBe('1 か月目・受注');
    press(RUN);
    expect(where()).toBe('1 か月目・納品');
    press(PAUSE);
  });

  it('足した後の不足で時計が止めるのと、Pause が重なっても、動き出さない（5.4）', () => {
    show();
    toShortage();
    press('12 を元手に足して続ける');
    slide('履歴', 8);
    press(RUN);
    expect(where()).toBe('3 か月目・入金');
    // 時計が先に進んで止まり、まだ描き直していない間に、出ている Pause を押す
    act(() => {
      vi.advanceTimersByTime(1000);
      button(PAUSE).click();
    });
    expect([where(), hasButton(RUN)]).toEqual(['3 か月目・原価の支払いで不足', true]);
    pass(5000);
    expect(where()).toBe('3 か月目・原価の支払いで不足');
  });

  it.each([['½', 2000], ['1', 1000], ['2', 500]] as const)('1 秒に %s 回なら、%d ミリ秒ごとに進む', (speed, wait) => {
    show();
    choose(SPEED, speed);
    press(RUN);
    pass(wait - 1);
    expect(where()).toBe('1 か月目・受注');
    pass(1);
    expect(where()).toBe('1 か月目・納品');
    pass(wait);
    expect(where()).toBe('1 か月目・原価の支払い');
  });

  it('動いている間に速さを替えると、待ちを数え直す', () => {
    show();
    press(RUN);
    pass(900);
    choose(SPEED, '½');
    pass(1999);
    expect(where()).toBe('1 か月目・受注');
    pass(1);
    expect(where()).toBe('1 か月目・納品');
  });

  it.each(['visibilitychange', 'pagehide'] as const)('ページが隠れると止まり、戻っても動き出さない（%s）', (by) => {
    show();
    press(RUN);
    leave(by);
    pass(5000);
    expect([where(), hasButton(RUN)]).toEqual(['1 か月目・受注', true]);
  });

  it('動いている間にほかの操作をすると、止まる。見え方を替えても、止まらない', () => {
    show();
    press(RUN);
    press('先も見せる');
    choose('見る範囲（か月）', '12');
    expect(hasButton(PAUSE)).toBe(true);
    press(STEP);
    expect([where(), hasButton(PAUSE)]).toEqual(['1 か月目・納品', false]);
    press(RUN);
    slide('伸び（月）', 200_000);
    expect([where(), hasButton(PAUSE)]).toEqual(['始まり', false]);
  });
});

describe('条件と実験（DEF-01、EXP-01、AD-18・19）', () => {
  it('11 の実験を選べる。値を変えると「自分で決めた条件」になり、戻すと実験の名前に戻る', () => {
    show();
    expect([...experimentMenu().options].map(({ textContent }) => textContent)).toEqual(['横ばいの会社', '伸びる会社', '伸びの上限', '入金を早める', '前金をもらう', '支払いを遅らせる', '借りてつなぐ', '開発が長い会社', '長い開発で前金をもらう', '1 か月目の代金の遅れ', '6 か月目の代金の遅れ']);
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
    expect(where()).toBe('始まり');
    slide('伸び（月）', 300_000);
    expect(where()).toBe('1 か月目・原価の支払い');
    slide('伸び（月）', 310_000);
    choose('支払い', '翌月末');
    slide('伸び（月）', 300_000);
    expect(where()).toBe('始まり');
  });

  it('「開発」のつまみは、前金の次にあり、1〜6 か月を 1 か月ずつ選ぶ。変えると始まりに戻り、続けて元の値に戻すと、元の所に戻る（DEF-01、設計書 6.8）', () => {
    show();
    openExperiment('flat-1');
    const { min, max, step } = slider('開発');
    expect([min, max, step, spoken('開発')]).toEqual(['1', '6', '1', '1 か月']);
    expect([...document.querySelectorAll('.conditions input')].map((each) => each.getAttribute('aria-label'))).toEqual(['伸び（月）', '初めの元手', '原価の割合', '前金', '開発']);
    press(STEP, 3);
    slide('開発', 4);
    expect([experiment(), where(), spoken('開発'), slider('開発').closest('label')!.textContent]).toEqual(['開発が長い会社', '始まり', '4 か月', '開発4 か月']);
    expect(part('outcome')).toContain('5 か月目の原価の支払いで 80 足りない');
    slide('開発', 1);
    expect([experiment(), where()]).toEqual(['横ばいの会社', '1 か月目・原価の支払い']);
    slide('開発', 4);
    slide('前金', 30);
    expect([experiment(), part('outcome')!.includes('36 か月、足りる')]).toEqual(['長い開発で前金をもらう', true]);
    slide('開発', 6);
    expect([experiment(), spoken('開発')]).toEqual(['自分で決めた条件', '6 か月']);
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
    expect(at()).toBeUndefined(); // 結末を伏せている間は、上限があっても付けない（UI-19）
    press('結末を見る');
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
    expect(before).toHaveLength(9); // 履歴、伸び、元手、原価の割合、前金、開発と、借入の 3 つ
    slide('伸び（月）', 310_000);
    expect(all()).toEqual(before);
    openExperiment('loan-1');
    expect([all().length, before.filter((each) => each.isConnected)]).toEqual([9, []]);
  });

  it('フォーカスは、同じつまみに戻す。借入のつまみが消えていれば「無し」へ。ほかの所にあれば、動かさない', () => {
    show();
    for (const [name, id] of [['伸び（月）', 'advance-1'], ['履歴', 'flat-1']] as const) {
      focus(slider(name));
      openExperiment(id);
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

  it('フォーカスを移さない押し方で借入を「無し」にしても、「無し」へ移す。その後は、フォーカスを取らない', () => {
    show();
    for (const name of ['借りる額', '借りる月', '返す月']) {
      openExperiment('loan-1');
      focus(slider(name));
      choose('借入', '無し');
      expect(document.activeElement, name).toBe(choiceIn('借入', '無し'));
      act(() => (document.activeElement as HTMLElement).blur());
      openExperiment('flat-1');
      expect(document.activeElement, name).toBe(document.body);
    }
    // ほかの所へ移っていれば、そのまま
    openExperiment('loan-1');
    focus(slider('返す月'));
    focus(button(STEP));
    choose('借入', '無し');
    expect(document.activeElement).toBe(button(STEP));
    // 消えないつまみは、借入を入り切りしても、そのまま
    focus(slider('伸び（月）'));
    choose('借入', 'あり');
    choose('借入', '無し');
    expect(document.activeElement).toBe(slider('伸び（月）'));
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
    press('結末を見る'); // 伏せている間は、切れている（veil.test.tsx）
    expect([linesAhead(), drawn('shortage').length]).toEqual([2, 1]);
    press('先も見せる');
    expect([linesAhead(), drawn('shortage').length]).toEqual([0, 0]);
    press(STEP);
    openExperiment('limit-1');
    press('結末を見る');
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

  it('36 か月で、いまの取引の帯が細くなると、左へ広げて 2 ピクセルにする。縦の線は、取引の場所のまま（5.6）', () => {
    show();
    toShortage();
    choose('見る範囲（か月）', '36');
    const [band] = drawn('now');
    const [left, width] = [Number(band!.getAttribute('x')), Number(band!.getAttribute('width'))];
    const line = Number(/^M([\d.]+) /.exec(band!.nextElementSibling!.getAttribute('d')!)![1]);
    expect(width).toBeCloseTo(2);
    expect([line > left + 0.1, line < left + width]).toEqual([true, true]);
  });
});

describe('取引の流れと、図の選び方（UI-01、設計書 5.5・5.7）', () => {
  const FIGURE = '大きく見る図';
  const isMini = (name: string): boolean => region(name).classList.contains('mini');

  it('大きく見る図を選ぶと、もう 1 つが小さくなる。Step でも実験を選んでも、選んだまま。範囲と「先も見せる」は、すき間の図だけにある', () => {
    show();
    expect([chosen(FIGURE), isMini('すき間の図'), isMini('取引の流れ'), hasButton('先も見せる')]).toEqual(['すき間の図', false, true, true]);
    choose(FIGURE, '取引の流れ');
    press(STEP);
    openExperiment('flat-1');
    expect([chosen(FIGURE), isMini('すき間の図'), isMini('取引の流れ'), hasButton('先も見せる')]).toEqual(['取引の流れ', true, false, false]);
  });

  it('読み上げの名前に、まだ入っていない売上と、まだ払っていない原価を書く。始まりでは、行がまだ無いと書く', () => {
    show();
    const flow = region('取引の流れ');
    expect(flow.textContent).toContain(ja.flow.none);
    toShortage();
    expect(within(flow).getByRole('img').getAttribute('aria-label')).toBe('取引の流れ。まだ入金されていない売上 2 件、290 万円。まだ払っていない原価 1 件、128 万円');
    expect([flow.textContent.includes(ja.flow.none), flow.querySelectorAll('[data-part="deal"]').length]).toEqual([false, 3]);
  });

  it('行を押すと、その納品の直後へ移る。押した行に、フォーカスが残る（STP-04）', () => {
    show();
    press(RUN);
    pass(60_000);
    const name = '2 か月目の注文 130 万円。納品の直後へ';
    focus(button(name));
    press(name);
    expect([where(), slider('履歴').max, document.activeElement]).toEqual(['2 か月目・納品', '10', button(name)]);
    expect(hasButton(/^3 か月目の注文/)).toBe(false); // まだ受注していない所まで戻った
  });

  it('図の下の説明に、待ってもらう分が取引先へ移ることを、どちらの図でも書く（EXP-01）。前金と借入は、あるときだけ説明する', () => {
    show();
    choose(FIGURE, '取引の流れ');
    const note = (): string => region('取引の流れ').querySelector('.figure-note')!.textContent;
    expect(note()).toBe('「前」と違う条件は、伸び（月） 0 → 30。' + ja.flow.note);
    openExperiment('late-payment-1');
    expect(note()).toBe(ja.gap.moved + '「前」と違う条件は、支払い 当月末 → 翌月末。' + ja.flow.note);
    openExperiment('advance-1');
    expect(note()).toBe('「前」と違う条件は、前金 0% → 30%。' + ja.flow.note + ja.flow.advance);
    openExperiment('loan-1');
    expect(note()).toBe('「前」と違う条件は、借入 無し → 100（3 か月目に借り、12 か月目に返す）。' + ja.flow.note + ja.flow.loan);
  });
});

describe('値の欄（UI-09、設計書 5.8）', () => {
  const TAB = '値の欄';

  it('3 つの表: 不足の所の、この月と累計。貸借の合計が同じ（ACC-03）', () => {
    show();
    toShortage();
    expect(table(/^損益計算書/)).toEqual({ 万円: 'この月 累計', 売上: '160 390', 売上原価: '128 312', 利益: '32 78' });
    expect(table(/^貸借対照表/)).toEqual({ 持っているもの: '万円', 現金: '116', 売掛金: '290', どこから来たか: '', 買掛金: '128', 前受金: '0', 借入金: '0', '資本金（元手）': '200', 利益の累計: '78', 合計: '406' });
    const sums = within(region(TAB)).getAllByRole('rowheader', { name: '合計' }).map((each) => each.nextElementSibling!.textContent);
    expect(sums).toEqual(['406', '406']);
    expect(table(/^現金の動き/)).toEqual({ 万円: 'この月 累計', 始めの現金: '16 0', 前金: '0 0', 入金: '100 100', 原価の支払い: '0 −184', 営業の合計: '100 −84', 元手: '0 200', 借入: '0 0', 返済: '0 0', 財務の合計: '0 200', 終わりの現金: '116 116' });
  });

  it('3 つの表: 借りた額と返した額は、財務の別の行に出る（ACC-03）', () => {
    show();
    openExperiment('loan-1');
    const { amount, borrowMonth, repayMonth } = EXPERIMENTS.find(({ id }) => id === 'loan-1')!.conditions.loan!;
    while (where() !== `${repayMonth} か月目・借入の返済`) press('Step ▶');
    const lent = man(amount);
    expect(borrowMonth).toBeLessThan(repayMonth);
    expect(table(/^現金の動き/)).toMatchObject({ 借入: `0 ${lent}`, 返済: `−${lent} −${lent}` });
    expect(table(/^貸借対照表/)).toMatchObject({ 借入金: '0' });
  });

  it('履歴: 同じ月に、原価の支払いと返済の両方で不足しても、読み上げの名前で分かる（STP-06、5.14）', () => {
    show();
    slide('初めの元手', 0);
    choose('借入', 'あり');
    slide('借りる額', 800_000);
    slide('借りる月', 1);
    slide('返す月', 2);
    press(STEP, 7);
    const names = ['2 か月目・原価の支払いで不足', '2 か月目・足した元手（原価の支払い）', '2 か月目・原価の支払い', '2 か月目・返済で不足', '2 か月目・足した元手（返済）', '2 か月目・借入の返済'];
    slide('原価の割合', 80); // 同じ値。何も変わらない
    const seen = [where()];
    while (seen.length < names.length) {
      const goOn = within(region('解説')).queryAllByRole('button').find((each) => each.textContent.includes('元手に足して続ける'));
      fireEvent.click(goOn ?? button(STEP));
      seen.push(where());
    }
    expect(seen).toEqual(names);
    choose(TAB, '履歴');
    for (const name of names) expect(hasButton(name), name).toBe(true);
  });

  it('履歴: 着いたことのある取引だけを並べ、いまの行を示す。行のどこを押しても移る（STP-06）', () => {
    show();
    toShortage();
    choose(TAB, '履歴');
    const rows = (): readonly HTMLElement[] => within(region(TAB)).getAllByRole('row').slice(1);
    const here = (): readonly string[] => rows().filter((row) => row.getAttribute('aria-current') === 'true').map((row) => [...row.children].map((cell) => cell.textContent).join(' '));
    expect([rows().length, here()]).toEqual([11, ['3 か月目 不足 12 116 78']]);
    press('2 か月目・納品');
    expect([where(), rows().length, here()]).toEqual(['2 か月目・納品', 11, ['2 か月目 納品 130 120 46']]);
    fireEvent.click(rows()[1]!.lastElementChild!); // 額の所
    expect([where(), chosen(TAB)]).toEqual(['1 か月目・受注', '履歴']);
  });

  it('履歴: Tab で入るのは、いまの行だけ。上下の矢印と Home・End で、行を選ぶ（UI-12）', () => {
    show();
    toShortage();
    choose(TAB, '履歴');
    const buttons = within(region(TAB)).getAllByRole('button').filter((each) => each.closest('tbody'));
    expect(buttons.filter(({ tabIndex }) => tabIndex === 0)).toEqual([buttons[10]]);
    focus(buttons[10]!);
    const keys = (...names: readonly string[]): number => {
      for (const key of names) fireEvent.keyDown(document.activeElement!, { key });
      return buttons.indexOf(document.activeElement as HTMLButtonElement);
    };
    expect([keys('ArrowUp'), keys('ArrowUp', 'ArrowDown'), keys('Home'), keys('ArrowUp'), keys('End'), keys('ArrowDown'), keys('a')]).toEqual([9, 9, 0, 0, 10, 10, 10]);
    expect(where()).toBe('3 か月目・原価の支払いで不足'); // 矢印だけでは、移らない
  });

  it('結末と上限: 足りない額、要る初めの元手、伸びの上限。元手を足して進んでも、変わらない（DEF-03・04）', () => {
    show();
    press('結末を見る');
    choose(TAB, '結末と上限');
    const written = (): readonly string[] => [...region(TAB).querySelectorAll('p')].map((each) => each.textContent);
    const growing = ['単位: 万円', '3 か月目の原価の支払いで 12 足りない', '初めの元手が 264 あれば、36 か月、足りる。', '伸びの上限は 20。それより上は、50 まで、どれも不足する（36 か月の中で調べた結果）'];
    expect(written()).toEqual(growing);
    toShortage();
    press('12 を元手に足して続ける');
    expect(written()).toEqual(growing);
    slide('初めの元手', 0);
    slide('原価の割合', 83);
    slide('伸び（月）', 10_000);
    expect(part('needed')).toBe('初めの元手が 167 あれば、36 か月、足りる（ちょうどの額は 166.83）。');
    slide('伸び（月）', 500_000);
    slide('原価の割合', 95);
    expect(part('needed')).toBe('36 か月、足りるには、初めの元手が 1,895 要る。この画面で選べる 1,000 より多い。');
    openExperiment('flat-1');
    expect(written()).toEqual(['結末と上限は、まだ伏せてある。']); // 実験を選ぶと、また伏せる（UI-19）
    press('結末を見る', 1, TAB);
    expect(written().slice(1, 3)).toEqual(['36 か月、足りる。月末の現金の最少は 40（2 か月目）', 'いまの初めの元手で足りる。']);
  });

  it('選んだ欄は、進めても、実験を選んでも、変わらない。欄を替えても、動いているものは止まらない', () => {
    show();
    press(RUN);
    choose(TAB, '履歴');
    expect(hasButton(PAUSE)).toBe(true);
    openExperiment('loan-1');
    press(STEP);
    expect(chosen(TAB)).toBe('履歴');
  });
});

describe('専門の言葉の説明（GEN-05、設計書 5.8・5.10）', () => {
  // 比べていると、式の欄の説明は「前」の額に替わる。途中を飛ばして読むこともある
  it.each((['ja', 'en'] as const).flatMap((language) => [false, true].map((isJumped) => ({ language, isJumped }))))('開いたときと、足りなくなる直前へ移ったときに、表と仕訳と式の言葉の説明がある: $language、移った後 $isJumped', ({ language, isJumped }) => {
    show();
    const t = TEXTS[language];
    if (language === 'en') press('English');
    if (isJumped) press(t.controls.toShortage);
    const { balanceSheet: bs } = t.values;
    const hints = { ja: ['手元のお金', '未入金の売上', '未払いの代金', '納品前の入金', '返すお金', '初めと足した分', '売上 − 原価'], en: ['money on hand', 'unpaid sales', 'unpaid costs', 'paid in advance', 'to be repaid', 'starting + added', 'sales − costs'] }[language];
    const keys = ['cash', 'receivable', 'payable', 'advances', 'loan', 'capital', 'profit'] as const;
    expect(hintsIn(new RegExp(`^${bs.title}`))).toEqual(Object.fromEntries(keys.map((key, index) => [bs[key], hints[index]])));
    // 式の欄。「前」の額を出していても、重ねた字と、読み上げに残る
    for (const [index, key] of keys.entries()) {
      const term = document.querySelector(`[data-term="${key}"]`)!.parentElement!;
      expect([term.title, term.querySelector('.sr-only')!.textContent, term.querySelector('[data-part="hint"]')]).toEqual([hints[index], hints[index], null]);
    }
    const journal = document.querySelector('.entry')!.textContent;
    const words = { ja: isJumped ? ['借方（左）', '貸方（右）'] : ['借方（左）', '貸方（右）', '資本金（元手）'], en: isJumped ? ['Debit (left)', 'Credit (right)'] : ['Debit (left)', 'Credit (right)', 'Capital (money put in)'] }[language];
    for (const word of words) expect(journal).toContain(word);
  });

  it('比べていなければ、式の欄に説明が見えて、読み上げに 2 度は出ない。足した元手の内訳を出すときは、読み上げに残す', () => {
    show();
    fireEvent.click(comparing());
    const said = (): readonly (readonly [string | undefined, string | undefined])[] => [...document.querySelectorAll('.term')].map((term) => [term.querySelector('[data-part="hint"]')?.textContent, term.querySelector('.sr-only')?.textContent] as const);
    expect(said().every(([seen, spokenOnly]) => seen !== undefined && spokenOnly === undefined)).toBe(true);
    toShortage();
    press('12 を元手に足して続ける');
    expect(said()[1]).toEqual([undefined, '初めと足した分']);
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
