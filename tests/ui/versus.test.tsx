import { fireEvent, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ja } from '../../src/text/ja';
import { button, choose, chosen, clock, comparing, drawn, equation, focus, hasButton, where, openExperiment, pass, press, region, show, slide, table, whyIn } from './page';

// 「比べる」を画面で動かすテスト（UI-02・05・08、CMP-01〜06、設計書 5.6・5.8・5.9・5.14）

const TAB = '値の欄';
const STEP = 'Step ▶';
const TURN_ON = '「比べる」を入れる';
const KEEP = 'いまの条件を「前」にする';
const TO_PROFIT = '利益の分かれ目へ';
const TO_CASH = '現金の分かれ目へ';
const NAME = /^「前」と「後」の/;
const sentences = (): readonly string[] => [...region(TAB).querySelectorAll('p')].map((each) => each.textContent);
const note = (): string => document.querySelector('.figure-note')!.textContent;
const hints = (): readonly string[] => [...region('式の欄').querySelectorAll('[data-part="before"]')].map((each) => each.textContent);
/** 画面のどこかに、「前」の数・線・印・分かれ目が出ているか */
const isEarlierShown = (): boolean =>
  hints().length > 0 || ['before', 'before-ahead', 'before-shortage', 'split-cash', 'split-profit', 'label-stopped'].some((name) => document.querySelector(`[data-part="${name}"]`) !== null) || document.querySelector('[data-part="split"], [data-part="differences"]') !== null || hasButton(TO_CASH) || hasButton(TO_PROFIT) || /前 \d|点線/.test(document.body.textContent) || [...document.querySelectorAll('[aria-label]')].some((each) => /前 \d|点線/.test(each.getAttribute('aria-label')!));
const isPressed = (): string | null => comparing().getAttribute('aria-pressed');

describe('4 つの状態（CMP-01・02、設計書 5.9）', () => {
  it('比べている: 同じ所の額と差、36 か月の結果。「伸びる会社」の不足の所', () => {
    show();
    choose(TAB, '比べる');
    expect(isPressed()).toBe('true');
    press(STEP, 10);
    expect(table(NAME)).toEqual({ 万円: '前 後 差', 現金: '140 116 −24', 利益の累計: '60 78 +18', 売掛金: '200 290 +90', 最少の現金: '40 12 足りない ', 伸びの上限: '20 20 ' });
    expect(hints()).toEqual(['前 140', '前 200', '前 60', '前 200', '前 80', '前 0', '前 0']);
    expect(note()).toContain('点線は「前」。「前」と違う条件は、伸び（月） 0 → 30。0 より下は');
    expect(drawn('before').map((each) => [each.getAttribute('fill'), each.getAttribute('stroke-dasharray')])).toEqual([['none', '5 3.5']]); // 点線で、塗らない（UI-05）
    expect([sentences(), drawn('before').length, drawn('before-shortage').length]).toEqual([['利益の分かれ目へ2 か月目の納品（前 40、後 46）', '現金の分かれ目へ2 か月目の原価の支払い（前 40、後 16）'], 1, 0]);
  });

  it('切ると、画面のどこにも「前」の数・線・分かれ目が無い。「後」は変わらず、動いているものも止まらない。入れ直すと、同じ「前」と比べる', () => {
    show();
    choose(TAB, '比べる');
    press('▶ Run');
    pass(8000);
    const before = [clock(), where(), JSON.stringify(equation())];
    expect(isEarlierShown()).toBe(true);
    fireEvent.click(comparing());
    expect([isPressed(), isEarlierShown(), sentences(), [clock(), where(), JSON.stringify(equation())], hasButton('⏸ Pause')]).toEqual(['false', false, ['比べていない。「前」は残っている。'], before, true]);
    expect(region('式の欄').querySelectorAll('[data-part="hint"]')).toHaveLength(7); // 短い説明に替わる
    choose('大きく見る図', '取引の流れ');
    expect([isEarlierShown(), note()]).toEqual([false, ja.flow.note]);
    choose('大きく見る図', 'すき間の図');
    for (const tab of ['3 つの表', '履歴', '結末と上限']) {
      choose(TAB, tab);
      expect(isEarlierShown()).toBe(false);
    }
    fireEvent.click(comparing());
    expect([isPressed(), isEarlierShown(), hints()[0]]).toEqual(['true', true, '前 140']);
    pass(60_000);
  });

  it('「前」が無い: 押せないわけを出す。条件を変えると、変える前が「前」になるが、まだ比べない', () => {
    show();
    openExperiment('flat-1');
    choose(TAB, '比べる');
    expect([whyIn(comparing()), sentences(), hasButton(TURN_ON), isEarlierShown()]).toEqual([ja.versus.noBefore, ['「前」がまだ無い。条件を変えると、変える前が「前」になる。'], false, false]);
    slide('伸び（月）', 100_000);
    expect([whyIn(comparing()), isPressed(), sentences(), isEarlierShown()]).toEqual([null, 'false', ['比べていない。「前」は残っている。'], false]);
    focus(button(TURN_ON));
    press(TURN_ON);
    expect([isPressed(), hasButton(TURN_ON), document.activeElement]).toEqual(['true', false, button(KEEP)]); // 消えたボタンのフォーカスは、隣へ
    expect(note()).toContain('伸び（月） 0 → 10');
  });

  it('比べていて、同じ条件: 「無い（同じ条件）」と「ずっと同じ」。比べている間は、条件を変えても「前」は同じ（CMP-02）', () => {
    show();
    openExperiment('flat-1');
    choose(TAB, '比べる');
    press(KEEP);
    expect([isPressed(), note().includes('「前」と違う条件は、無い（同じ条件）。'), sentences()]).toEqual(['true', true, ['利益は、36 か月、ずっと同じ。', '現金は、36 か月、ずっと同じ。']]);
    slide('伸び（月）', 300_000);
    slide('原価の割合', 81);
    expect(note()).toContain('「前」と違う条件は、伸び（月） 0 → 30、原価の割合 80% → 81%。違いが 2 つ以上あるので、どちらの条件のせいかは、この比べだけでは決められない。');
    press(KEEP);
    expect([note().includes('無い（同じ条件）'), sentences()]).toEqual([true, ['利益は、どちらかが不足するまで、ずっと同じ。', '現金は、どちらかが不足するまで、ずっと同じ。']]);
  });
});

describe('分かれ目へ移る（CMP-04、設計書 5.6・5.14）', () => {
  it('ボタンで移ると、図に ◇ が出る。◇ を押しても、同じ所へ移る。フォーカスは、押したボタンに残る', () => {
    show();
    choose(TAB, '比べる');
    expect(drawn('split-cash')).toHaveLength(0);
    focus(button(TO_CASH));
    press(TO_CASH);
    expect([where(), document.activeElement === button(TO_CASH)]).toEqual(['2 か月目・原価の支払い', true]);
    expect([drawn('split-cash').length, drawn('split-profit').length]).toEqual([1, 1]);
    expect(hints()[0]).toBe('前 40');
    const profit = '利益の分かれ目へ。2 か月目の納品（前 40、後 46）';
    focus(button(profit));
    press(profit);
    expect([where(), document.activeElement === button(profit)]).toEqual(['2 か月目・納品', true]);
    press('現金の分かれ目へ。2 か月目の原価の支払い（前 40、後 16）'); // 戻っても残る
    expect(where()).toBe('2 か月目・原価の支払い');
    expect(within(region('すき間の図')).getAllByRole('button', { name: /分かれ目へ。/ })).toHaveLength(2);
  });

  it('動いている間に移ると、止まる', () => {
    show();
    choose(TAB, '比べる');
    press('▶ Run');
    press(TO_PROFIT);
    expect([hasButton('▶ Run'), where()]).toEqual([true, '2 か月目・納品']);
  });
});

describe('「前」が不足して止まった後（CMP-05）', () => {
  it('止まった月と支払いを書き、「前」の数は、その手前の額のまま。図には、丸で囲んだ ✕ が付く', () => {
    show();
    openExperiment('early-receipt-1');
    press('結末を見る');
    choose(TAB, '比べる');
    expect([drawn('before-shortage').length, sentences().length]).toEqual([1, 2]); // 「先も見せる」なので、着く前から
    press('先も見せる');
    expect(drawn('before-shortage')).toHaveLength(0);
    expect(note()).toContain('点線は「前」、丸の付いた ✕ は「前」の不足。');
    while (where() !== '4 か月目・納品') press(STEP);
    expect([drawn('before-shortage').length, drawn('label-stopped').map((each) => each.textContent)]).toEqual([1, ['前: ここで不足']]);
    expect(sentences()[0]).toBe('「前」は、3 か月目の原価の支払いで不足して止まった。上の「前」は、その手前の額。');
    expect(table(NAME)).toMatchObject({ 現金: expect.stringMatching(/^116 /), 最少の現金: expect.stringMatching(/^12 足りない /) });
    expect(hints()[0]).toBe('前 116');
  });

  it('「後」が元手を足していたら、そう書く。式の欄では、足した元手の内訳を「前」の額より優先する（UI-09）', () => {
    show();
    choose(TAB, '比べる');
    press(STEP, 10);
    expect(sentences().some((each) => each.includes('足した元手'))).toBe(false);
    press('12 を元手に足して続ける');
    expect(sentences()[0]).toBe('「後」は、足した元手 12 を含む。');
    expect([hints().length, document.querySelector('[data-part="parts"]')!.textContent]).toEqual([6, '200＋足した 12']);
  });

  it('選んだ欄と比べていることは、進めても変わらない。実験を選ぶと、「前」のある実験だけ比べる（EXP-02・03）', () => {
    show();
    choose(TAB, '比べる');
    openExperiment('limit-1');
    expect([isPressed(), chosen(TAB), isEarlierShown()]).toEqual(['false', '比べる', false]);
    openExperiment('loan-1');
    expect([isPressed(), chosen(TAB), isEarlierShown()]).toEqual(['true', '比べる', true]);
  });
});
