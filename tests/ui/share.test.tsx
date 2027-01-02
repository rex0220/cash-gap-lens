import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Conditions, StepUnit } from '../../src/engine';
import { openSession } from '../../src/engine';
import { encodeShare } from '../../src/share/url';
import { FIRST_VIEW, type View } from '../../src/share/view';
import { TEXTS } from '../../src/text';
import { openPage } from '../../src/ui/hooks/use-share';
import { company, MAN } from '../helpers';
import { naive } from '../naive';
import { button, choose, chosen, clock, comparing, equation, experiment, focus, goTo, hasButton, hasSlider, isOff, moveTo, openExperiment, part, pass, pick, picked, pickerOrNull, press, region, reopenExperiment, show, showAt, slide, slider, spoken, where } from './page';

// 共有 URL の画面（SHR-01〜05、設計書 5.12・5.14・6.10・8.10）。クリップボードは、ここで作ったものに替える。本物のブラウザーの動きは、Chrome で見る。

const COPY = 'URL をコピー';
const RUN = '▶ Run';
const PAUSE = '⏸ Pause';
const STEP = 'Step ▶';
const BACK = '◀ Step Back';
const GAZE = '⛶ 眺める';
const UNIT = '1 回に進むのは';
const SPEED = '1 秒に進む回数';
const FIGURE = '大きく見る図';
const TAB = '値の欄';
const SPAN = '見る範囲（か月）';
const TURN_ON = '「比べる」を入れる';
const { share: T } = TEXTS.ja;
const STARTED = '代わりに、実験「伸びる会社」を出している。';

/** コピーしたもの。answer で、コピーのでき方を替える */
const copied: string[] = [];
let answer: () => Promise<void>;
const setClipboard = (value: unknown): void => void Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
beforeEach(() => {
  copied.length = 0;
  answer = () => Promise.resolve();
  setClipboard({
    writeText: (text: string): Promise<void> => {
      copied.push(text);
      return answer();
    },
  });
});

interface Place {
  readonly now?: Partial<Conditions>;
  /** 「前」。省くと、無い */
  readonly was?: Partial<Conditions>;
  readonly isComparing?: boolean;
  readonly at?: number;
  readonly to?: number;
  readonly unit?: StepUnit;
}
/** 画面を通さずに作った、`#` の後ろの文字。条件は、標準との違いだけを書く */
const textFor = ({ now, was, isComparing = false, at = 0, to = at, unit = 'transaction' }: Place, view: Partial<View> = {}): string =>
  encodeShare({ session: openSession(company(now), was === undefined ? null : company(was), { position: at, reached: to }), isComparing, view: { ...FIRST_VIEW, ...view }, unit });
const GROWING = { growth: 30 * MAN };
/** 約束の続きを待つ */
const wait = (): Promise<void> => act(async () => {});
const copy = async (): Promise<void> => {
  press(COPY);
  await wait();
};
const last = (): string => copied.at(-1)!.split('#')[1]!;
/** 知らせ。無ければ `null` */
const alert = (): string | null => screen.queryByRole('alert')?.textContent ?? null;
const status = (): string => within(screen.getByRole('banner')).getByRole('status').textContent;
/** 手でコピーする欄。無ければ `null` */
const address = (name = T.address): HTMLInputElement | null => screen.queryByRole<HTMLInputElement>('textbox', { name });
const isGazing = (): boolean => screen.queryByRole('dialog') !== null;
const isPressed = (element: HTMLElement): boolean => element.getAttribute('aria-pressed') === 'true';
const KNOBS = ['初めの元手', '伸び（月）', '原価の割合', '前金', '開発', '借りる額', '借りる月', '返す月'] as const;
/** 画面に出ている、URL に入るもの */
const seen = () => ({
  experiment: experiment(),
  where: where(),
  reached: slider('履歴').max,
  clock: clock(),
  knobs: KNOBS.map((name) => (hasSlider(name) ? spoken(name) : null)),
  lags: [chosen('入金'), chosen('支払い'), chosen('借入')],
  delay: [picked('遅れる代金'), pickerOrNull('遅れの月数') && picked('遅れの月数')],
  isComparing: isPressed(comparing()),
  differences: part('differences'),
  figure: chosen(FIGURE),
  tab: chosen(TAB),
  span: chosen(FIGURE) === 'すき間の図' ? chosen(SPAN) : null,
  isAhead: chosen(FIGURE) === 'すき間の図' ? isPressed(button('先も見せる')) : null,
  unit: chosen(UNIT),
  equation: equation(),
});

describe('共有 URL を開く（SHR-01〜03）', () => {
  /** 足した後に、不足へ戻った所。比べていて、見え方は、どれも初めのものと違う */
  const BUSY = 'v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10&to=14&tab=history&span=12&ahead=0&unit=month';

  it('条件・「前」・位置・足したかどうか・見え方・単位で、止まって開く。Reset は、その条件の始まりに戻す', () => {
    showAt(BUSY);
    const opened = seen();
    expect(opened).toMatchObject({ experiment: '伸びる会社', where: '3 か月目・原価の支払いで不足', reached: '14', isComparing: true, figure: 'すき間の図', tab: '履歴', span: '12', isAhead: false, unit: '1 か月' });
    expect([alert(), address(), hasButton(RUN)]).toEqual([null, null, true]);
    pass(5000);
    expect(seen()).toEqual(opened);
    press('Reset');
    expect(seen()).toMatchObject({ experiment: '伸びる会社', where: '始まり', reached: '0', isComparing: true, tab: '履歴', unit: '1 か月' });
  });

  it('自分で決めた条件と、借入のある「前」。取引の流れ', () => {
    showAt('v=1&now=350.100.12.77.1.1.20&was=200.100.0.80.2.0.0.150.4.20&cmp=1&at=6&fig=flow&tab=versus');
    expect(seen()).toMatchObject({ experiment: '自分で決めた条件', knobs: ['350 万円', '12 万円', '77%', '20%', '1 か月', null, null, null], lags: ['翌月末', '翌月末', '無し'], figure: '取引の流れ', tab: '比べる' });
    expect(part('differences')).toBe('「前」と違う条件は、伸び（月） 0 → 12、初めの元手 200 → 350、原価の割合 80% → 77%、前金 0% → 20%、入金 翌々月末 → 翌月末、支払い 当月末 → 翌月末、借入 150（4 か月目に借り、20 か月目に返す） → 無し。違いが 2 つ以上あるので、どちらの条件のせいかは、この比べだけでは決められない。');
  });

  it('版 2: 開発が長い会社を、同じ所で開く。Reset は、その条件の始まりに戻す（SHR-04）', () => {
    showAt('v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17&tab=versus');
    expect(seen()).toMatchObject({ experiment: '開発が長い会社', where: '5 か月目・原価の支払いで不足', isComparing: true, knobs: ['200 万円', '0 万円', '80%', '0%', '4 か月', null, null, null], tab: '比べる', equation: { 現金: '0', 作りかけ: '120' } });
    expect([part('differences'), part('crossing'), alert()]).toEqual([expect.stringContaining('「前」と違う条件は、開発 1 か月 → 4 か月。'), '月末の現金は、初めは「後」が多く、4 か月目に逆になる（前 80、後 0）。', null]);
    press('Reset');
    expect(seen()).toMatchObject({ experiment: '開発が長い会社', where: '始まり', isComparing: true });
  });

  it('版 2 のコピー: どちらかの開発が 2 か月以上なら版 2、どちらも 1 か月に戻せば版 1（SHR-04、P36）', async () => {
    const text = 'v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17';
    showAt(text);
    await copy();
    expect(last()).toBe(text);
    slide('開発', 1);
    await copy();
    expect(last()).toBe('v=1&now=200.100.0.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=0');
    openExperiment('long-advance-1');
    slide('開発', 1);
    await copy();
    expect(last()).toBe('v=2&now=200.100.0.80.2.0.30.1&was=200.100.0.80.2.0.0.4&cmp=1&at=0'); // 「前」だけが長い
  });

  /** 月末の記録の番号。受注・納品・（3 か月目から）入金・支払いで、不足のたびに 2 件増える。前金と借入が無く、入金が翌々月末の会社だけ */
  const monthEnd = (month: number, shortages: number): number => 3 * Math.min(month, 2) + 4 * Math.max(month - 2, 0) + 2 * shortages;
  it.each<readonly [name: string, written: string, conditions: Partial<Conditions>, month: number]>([
    ['横ばいの会社', '200.100.0.80.2.0.0', {}, 5],
    ['伸びる会社', '200.100.30.80.2.0.0', GROWING, 12],
    ['伸びる会社', '200.100.30.80.2.0.0', GROWING, 36],
    ['自分で決めた条件', '0.100.50.95.2.0.0', { capital: 0, growth: 50 * MAN, costRate: 95 }, 7],
  ])('手で書いた URL を開いた画面が、別の計算の答えと同じ: %s（%s、%o）の %i か月目の終わり（TST-03）', (name, written, conditions, month) => {
    const { monthEndCash, shortages } = naive(company(conditions));
    const passed = shortages.filter((each) => each.month <= month);
    const added = passed.reduce((sum, { short }) => sum + short, 0);
    const write = (yen: number): string => (yen / MAN).toLocaleString('en-US', { maximumFractionDigits: 4 });
    showAt(`v=1&now=${written}&at=${monthEnd(month, passed.length)}`);
    expect([experiment(), where(), equation()['現金']!.split('（')[0], clock()]).toEqual([name, `${month} か月目・原価の支払い`, write(monthEndCash[month - 1]!), `${added === 0 ? '' : `仮の続き（${write(added)} を足した）`}${month} / 36 か月目`]);
    expect(part('outcome')).toContain(shortages[0] === undefined ? '36 か月、足りる' : `${shortages[0].month} か月目の原価の支払いで ${write(shortages[0].short)} 足りない`);
  });

  it('不足の記録: 初めて着いた所なら、足すまで進めない。足した後に戻った所なら、選び直さずに進める（STP-06、5.4）', () => {
    showAt(textFor({ now: GROWING, at: 10 }));
    expect([where(), isOff(STEP), isOff(RUN), hasButton('12 を元手に足して続ける')]).toEqual(['3 か月目・原価の支払いで不足', true, true, true]);
    goTo(textFor({ now: GROWING, at: 10, to: 11 }));
    expect([where(), isOff(STEP), isOff(RUN), hasButton('12 を足した続きへ')]).toEqual(['3 か月目・原価の支払いで不足', false, false, true]);
    press(STEP);
    expect([where(), slider('履歴').max, clock()]).toEqual(['3 か月目・足した元手（原価の支払い）', '11', '仮の続き（12 を足した）3 / 36 か月目']);
  });

  it('5.9 の 4 つの状態を開く。比べていなければ、「前」の数と分かれ目を出さず、入れると、同じ「前」と比べる（CMP-01）', () => {
    const sentences = (): readonly string[] => [...region(TAB).querySelectorAll('p')].map((each) => each.textContent);
    const isEarlierShown = (): boolean => document.querySelector('[data-part="before"], [data-part="split"], [data-part="differences"]') !== null || hasButton('現金の分かれ目へ') || /前 \d|点線/.test(document.body.textContent);
    const VERSUS = { tab: 'versus' } as const;
    showAt(textFor({ now: GROWING, at: 10 }, VERSUS));
    expect([comparing().getAttribute('aria-disabled') !== 'true' || isPressed(comparing()), sentences(), hasButton(TURN_ON), isEarlierShown()]).toEqual([false, ['「前」がまだ無い。条件を変えると、変える前が「前」になる。'], false, false]);
    goTo(textFor({ now: GROWING, was: {}, at: 10 }, VERSUS));
    expect([isPressed(comparing()), sentences(), hasButton(TURN_ON), isEarlierShown()]).toEqual([false, ['比べていない。「前」は残っている。'], true, false]);
    press(TURN_ON);
    const turnedOn = [sentences(), part('differences'), document.querySelector('.term [data-part="before"]')!.textContent];
    goTo(textFor({ now: GROWING, was: {}, isComparing: true, at: 10 }, VERSUS));
    expect([isPressed(comparing()), isEarlierShown(), [sentences(), part('differences'), document.querySelector('.term [data-part="before"]')!.textContent]]).toEqual([true, true, turnedOn]);
    expect(turnedOn).toEqual([['利益の分かれ目へ2 か月目の納品（前 40、後 46）', '現金の分かれ目へ2 か月目の原価の支払い（前 40、後 16）'], '点線は「前」。「前」と違う条件は、伸び（月） 0 → 30。', '前 140']);
    goTo(textFor({ now: GROWING, was: GROWING, isComparing: true, at: 9 }, VERSUS));
    expect([sentences(), part('differences')]).toEqual([['利益は、どちらかが不足するまで、ずっと同じ。', '現金は、どちらかが不足するまで、ずっと同じ。'], '点線は「前」、丸の付いた ✕ は「前」の不足。「前」と違う条件は、無い（同じ条件）。']);
  });

  it('動いている間に開くと、止まって開く。速さと言語は変えない', () => {
    show();
    choose(SPEED, '2');
    press(RUN);
    pass(600);
    goTo(BUSY);
    const opened = seen();
    expect([hasButton(RUN), chosen(SPEED), opened.where]).toEqual([true, '2', '3 か月目・原価の支払いで不足']);
    pass(5000);
    expect(seen()).toEqual(opened);
    press('English');
    goTo(textFor({}));
    expect([document.documentElement.lang, hasButton('Copy URL'), experiment()]).toEqual(['en', true, 'Flat sales']);
  });

  it('つまみを作り直すので、押さえたままの古いつまみは効かない（AD-21）。続けている変更は、区切る（STP-05）', () => {
    show();
    press(STEP, 4);
    slide('伸び（月）', 31 * MAN);
    const old = slider('伸び（月）');
    const text = textFor({ now: { growth: 31 * MAN }, was: {}, isComparing: true });
    goTo(text); // 中身は、いまと同じ
    expect([old.isConnected, location.hash]).toEqual([false, `#${text}`]);
    fireEvent.change(old, { target: { value: String(40 * MAN) } });
    expect(spoken('伸び（月）')).toBe('31 万円');
    slide('伸び（月）', 30 * MAN);
    expect([where(), experiment()]).toEqual(['始まり', '伸びる会社']); // 区切ったので、元の位置（4 件め）には戻らない
  });

  it('借入の月のつまみにフォーカスがあるまま、借入の無い URL を開くと、「無し」へ移る。あれば、同じつまみに残る（UI-12・13、5.14）', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };
    showAt(textFor({ now: { loan } }));
    focus(slider('返す月'));
    goTo(textFor({ now: { loan: { ...loan, repayMonth: 20 } } }));
    expect([document.activeElement, spoken('返す月')]).toEqual([slider('返す月'), '20 か月目']);
    goTo(textFor({}));
    expect(document.activeElement).toBe(within(screen.getByRole('group', { name: '借入' })).getByRole('button', { name: '無し' }));
  });

  it('遅れのある会社を開く。遅れる代金と月数が、条件の欄に出る。コピーすると、同じ文字になる（SHR-05、UI-23）', async () => {
    const text = 'v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=10';
    showAt(text);
    expect(seen()).toMatchObject({ experiment: '1 か月目の代金の遅れ', where: '3 か月目・原価の支払いで不足', isComparing: true, delay: ['1 か月目', '1 か月'] });
    await copy();
    expect(last()).toBe(text);
    pick('遅れの月数', '3 か月');
    press(STEP, 2);
    await copy();
    expect(last()).toBe('v=3&now=200.100.0.80.2.0.0.1.1.3&was=200.100.0.80.2.0.0.1&cmp=1&at=2');
    pick('遅れる代金', '無し');
    await copy();
    expect(last()).toBe('v=1&now=200.100.0.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=0');
  });

  it('遅れの月数にフォーカスがあるまま、遅れの無い URL を開くと、同じ所の「—」に残る。遅れのある URL なら、選ぶ欄に残る（UI-23、5.14）', () => {
    showAt(textFor({ now: { delay: { deal: 2, months: 3 } } }));
    focus(pickerOrNull('遅れの月数')!);
    goTo(textFor({}));
    expect([document.activeElement === button('遅れの月数'), isOff('遅れの月数'), pickerOrNull('遅れの月数')]).toEqual([true, true, null]);
    goTo(textFor({ now: { delay: { deal: 12, months: 2 } } }));
    expect([document.activeElement === pickerOrNull('遅れの月数'), picked('遅れる代金'), picked('遅れの月数')]).toEqual([true, '12 か月目', '2 か月']);
  });

  it('`#` の後ろが無くなったら、「伸びる会社」の始まりと、初めの見え方・単位に戻る。「前」もある', () => {
    show();
    const first = seen();
    expect(first).toMatchObject({ experiment: '伸びる会社', where: '始まり', isComparing: true, unit: '1 件', tab: '3 つの表' });
    cleanup();
    showAt(textFor({ now: { capital: 0 }, at: 2, unit: 'month' }, { figure: 'flow', tab: 'limit', span: 36, isAhead: false }));
    goTo('');
    expect(seen()).toEqual(first);
  });

  it('初めから読めなければ、「伸びる会社」を出して知らせる。後から読めなければ、画面も動きもそのまま（SHR-02）', () => {
    showAt('v=1&now=2000.100.0.80.2.0.0&at=0');
    expect([experiment(), where(), alert()]).toEqual(['伸びる会社', '始まり', `${T.problems['out-of-range']}${STARTED}`]);
    openExperiment('flat-1');
    expect([alert(), location.hash]).toEqual([null, '']);
    choose(FIGURE, '取引の流れ');
    press(RUN);
    pass(1000);
    const BAD = [['v=4', 'newer'], ['v=3&now=200.100.0.80.2.0.0.1&at=0', 'unreadable'], ['v=3&now=200.100.0.80.2.0.0.1.13.1&at=0', 'out-of-range'], ['v=2&now=200.100.0.80.2.0.0.1&at=0', 'unreadable'], ['v=2&now=200.100.0.80.2.0.0.7&at=0', 'out-of-range'], ['v=1&now=200.100.0.80.2.0.0&at=999', 'out-of-range'], ['v=1&now=200.100.0.80.2.0.0.1.5.5&at=0', 'conflict'], ['v=1&now=x', 'unreadable'], ['%', 'unreadable']] as const;
    for (const [text, problem] of BAD) {
      goTo(text);
      expect([alert(), experiment(), chosen(FIGURE), hasButton(PAUSE), where()]).toEqual([`${T.problems[problem]}${T.same}`, '横ばいの会社', '取引の流れ', true, '1 か月目・納品']);
    }
    pass(1000);
    expect([where(), alert()]).toEqual(['1 か月目・原価の支払い', `${T.problems.unreadable}${T.same}`]); // 知らせの間も、進み続ける
    press(PAUSE);
    press('English');
    expect(alert()).toBe(`${TEXTS.en.share.problems.unreadable} ${TEXTS.en.share.same}`);
    press('Close');
    expect([alert(), document.activeElement]).toEqual([null, button('Copy URL')]);
  });

  it('知らせは、条件・実験・URL を開くことで消える。移る、足す、比べる、見え方では消えない（5.12）', () => {
    showAt('v=9');
    expect(alert()).toBe(`${T.problems.newer}${STARTED}`);
    press(STEP, 10);
    press('12 を元手に足して続ける');
    for (const name of [BACK, '足りなくなる直前へ', 'Reset', RUN, PAUSE, '先も見せる', GAZE, '戻る（Esc）']) press(name);
    fireEvent.click(comparing());
    choose(TAB, '比べる');
    press('いまの条件を「前」にする');
    for (const [group, name] of [[FIGURE, '取引の流れ'], [UNIT, '1 か月'], [SPEED, '2'], ['入金', '翌々月末']] as const) choose(group, name); // 最後は、いまと同じ値
    slide('伸び（月）', 30 * MAN); // いまと同じ値
    expect(alert()).toBe(`${T.problems.newer}${STARTED}`);
    const moves: Readonly<Record<string, () => void>> = {
      つまみ: () => slide('伸び（月）', 29 * MAN),
      元の値に戻す: () => slide('伸び（月）', 30 * MAN),
      入金の時期: () => choose('入金', '翌月末'),
      借入: () => choose('借入', 'あり'),
      借りる月: () => slide('借りる月', 5),
      遅れる代金: () => pick('遅れる代金', '3 か月目'),
      遅れの月数: () => pick('遅れの月数', '2 か月'),
      実験: () => openExperiment('advance-1'),
      'ほかの実験を経て、同じ実験に戻す': () => reopenExperiment('advance-1'),
      '読める URL': () => goTo(textFor({})),
      '同じ条件の、読める URL': () => goTo(textFor({})),
      '`#` の後ろが無くなる': () => goTo(''),
    };
    for (const [name, move] of Object.entries(moves)) {
      goTo('v=9');
      expect([name, alert()]).toEqual([name, `${T.problems.newer}${T.same}`]);
      move();
      expect([name, alert()]).toEqual([name, null]);
    }
  });

  it('「眺める」の間に替わったら、終えてから開く。読めなければ、入る前の状態で知らせる（5.11）', () => {
    show();
    press(STEP, 2);
    press(GAZE);
    pass(3000);
    expect(isGazing()).toBe(true);
    goTo('v=9');
    expect([isGazing(), where(), alert(), document.activeElement]).toEqual([false, '1 か月目・納品', `${T.problems.newer}${T.same}`, button(GAZE)]);
    press(GAZE);
    goTo(BUSY);
    expect([isGazing(), where(), chosen(TAB), alert(), location.hash, document.activeElement]).toEqual([false, '3 か月目・原価の支払いで不足', '履歴', null, `#${BUSY}`, button(GAZE)]);
    pass(5000);
    expect(where()).toBe('3 か月目・原価の支払いで不足');
  });
});

describe('アドレスの `#` の後ろ（5.12）', () => {
  const TEXT = textFor({ now: { growth: 20 * MAN }, was: {}, isComparing: true, at: 6, to: 8 }, { tab: 'versus', span: 12 });

  it('見え方・速さ・単位・言語・眺める・コピーでは消さない。いまと同じ値にしても、押せない操作を試しても消さない', async () => {
    showAt(TEXT);
    for (const [group, name] of [[FIGURE, '取引の流れ'], [FIGURE, 'すき間の図'], [TAB, '履歴'], [SPAN, '24'], [SPEED, '2'], [UNIT, '1 か月'], ['入金', '翌々月末'], ['借入', '無し']] as const) choose(group, name);
    press('先も見せる');
    press('English');
    press('日本語');
    slide('伸び（月）', 20 * MAN);
    slide('履歴', 6);
    fireEvent.click(button('足りなくなる直前へ')); // 不足が無いので、押せない
    await copy();
    press(GAZE);
    press('戻る（Esc）');
    expect(location.hash).toBe(`#${TEXT}`);
  });

  it.each<[string, () => void]>([
    ['Step', () => press(STEP)],
    ['Step Back', () => press(BACK)],
    ['Run', () => press(RUN)],
    ['Reset', () => press('Reset')],
    ['履歴のつまみ', () => slide('履歴', 7)],
    ['分かれ目へ', () => press('利益の分かれ目へ')],
    ['条件のつまみ', () => slide('伸び（月）', 21 * MAN)],
    ['「比べる」を切る', () => void fireEvent.click(comparing())],
    ['いまの条件を「前」にする', () => press('いまの条件を「前」にする')],
    ['実験を選ぶ', () => openExperiment('flat-1')],
    ['ほかの実験を経て、同じ実験に戻す', () => reopenExperiment('limit-1')],
  ])('%s と消す。`?` の後ろと、履歴の数は変えない。見え方は残る', (_, move) => {
    history.replaceState(null, '', `/cash-gap-lens/?from=note#${TEXT}`);
    show();
    expect(experiment()).toBe('伸びの上限');
    const { length } = history;
    move();
    expect([location.href, history.length, chosen(TAB), chosen(SPAN)]).toEqual([`${location.origin}/cash-gap-lens/?from=note`, length, '比べる', '12']);
  });

  it('開いて消した後に、もう一度開いても、また消える。読めないものも、その後に操作したら消す', () => {
    showAt(TEXT);
    press(STEP);
    goTo(TEXT);
    expect(location.hash).toBe(`#${TEXT}`);
    press(STEP);
    expect(location.hash).toBe('');
    goTo('v=9');
    expect(location.hash).toBe('#v=9');
    press(STEP);
    expect(location.hash).toBe('');
  });

  it('続けて 2 回替わったら、知らせごとに、替わった先を順に開く。先のものを取りこぼさない', () => {
    show();
    const [first, second] = [moveTo(textFor({})), moveTo('v=9')];
    first();
    expect([experiment(), alert()]).toEqual(['横ばいの会社', null]);
    second();
    expect([experiment(), alert(), location.hash]).toEqual(['横ばいの会社', `${T.problems.newer}${T.same}`, '#v=9']);
    const [third, fourth] = [moveTo('v=9'), moveTo(TEXT)];
    third();
    fourth();
    expect([experiment(), alert(), location.hash]).toEqual(['伸びの上限', null, `#${TEXT}`]);
  });

  it.each<[string, () => void, () => void]>([
    ['止まっている', () => {}, () => press(STEP)],
    ['前の URL を開いた後', () => goTo(textFor({})), () => press(STEP)],
    ['動いている', () => press(RUN), () => pass(2000)],
  ])('%s: 替わってから知らせが届くまでに、記録が変わっても、消さずに開く', (_, before, move) => {
    show();
    before();
    const tell = moveTo(TEXT);
    move();
    expect(location.hash).toBe(`#${TEXT}`);
    tell();
    expect([experiment(), where(), location.hash, hasButton(RUN)]).toEqual(['伸びの上限', '2 か月目・原価の支払い', `#${TEXT}`, true]);
    pass(5000);
    expect(location.hash).toBe(`#${TEXT}`);
    press(STEP);
    expect(location.hash).toBe('');
  });

  it('時計が進めたのと同じ時に知らせが届いても、開いたものを消さない', () => {
    show();
    press(RUN);
    const tell = moveTo(TEXT);
    act(() => {
      vi.advanceTimersByTime(1000); // まだ描いていない
      tell();
    });
    expect([where(), location.hash, hasButton(RUN)]).toEqual(['2 か月目・原価の支払い', `#${TEXT}`, true]);
  });

  it('画面を消したら、見張るのをやめる', () => {
    const [added, removed] = [vi.spyOn(window, 'addEventListener'), vi.spyOn(window, 'removeEventListener')];
    show();
    press(GAZE);
    cleanup();
    const listeners = (spy: typeof added | typeof removed): unknown[] => spy.mock.calls.filter(([type]) => type === 'hashchange').map(([, listener]) => listener);
    expect(new Set(listeners(added)).size).toBeGreaterThan(1);
    expect(new Set(listeners(removed))).toEqual(new Set(listeners(added)));
  });
});

describe('「URL をコピー」（SHR-01・03）', () => {
  it('いま見ているものの URL をコピーする。同じページで開くと、同じになる。アドレスは変えない', async () => {
    show();
    openExperiment('loan-1');
    choose(UNIT, '1 か月');
    press(STEP, 4);
    press(BACK);
    slide('伸び（月）', 33 * MAN);
    slide('返す月', 20);
    press(STEP, 3);
    press('先も見せる');
    choose(SPAN, '24');
    choose(TAB, '結末と上限');
    const before = seen();
    await copy();
    const now = 'v=1&now=200.100.33.80.2.0.0.100.3.20&was=200.100.30.80.2.0.0&cmp=1';
    expect(copied).toEqual([`${location.origin}/#${now}&at=11&tab=limit&span=24&ahead=0&unit=month`]);
    expect([status(), alert(), address(), location.hash]).toEqual([T.copied, null, null, '']);
    goTo('');
    expect(seen()).not.toEqual(before);
    goTo(last());
    expect(seen()).toEqual(before);
  });

  it('開いたページの `?` の後ろは付けない。開いた URL と、同じ文字になる', async () => {
    const text = textFor({ now: { capital: 0 }, was: GROWING, at: 1, to: 2 }, { figure: 'flow' });
    history.replaceState(null, '', `/cash-gap-lens/?from=note#${text}`);
    show();
    await copy();
    expect(copied).toEqual([`${location.origin}/cash-gap-lens/#${text}`]);
    expect([location.search, location.hash]).toEqual(['?from=note', `#${text}`]);
  });

  it('動いている間は、動かしたまま、押したときの記録を書く。続けている変更も、区切らない（5.4）', async () => {
    show();
    press(STEP, 4);
    slide('伸び（月）', 31 * MAN);
    await copy();
    expect(last()).toBe(textFor({ now: { growth: 31 * MAN }, was: {}, isComparing: true }));
    slide('伸び（月）', 30 * MAN);
    expect(slider('履歴').value).toBe('4'); // 元の値に戻したので、元の位置
    press(RUN);
    pass(1000);
    await copy();
    expect([last(), hasButton(PAUSE)]).toEqual([textFor({ now: GROWING, was: {}, isComparing: true, at: 6 }), true]);
    pass(1000);
    expect(slider('履歴').value).toBe('7');
  });

  it('「コピーしました」は 3 秒で消える。もう一度押すと、そこから 3 秒。ボタンの名前は、いつも同じ', async () => {
    show();
    expect(status()).toBe('');
    await copy();
    pass(2900);
    expect([status(), button(COPY).textContent]).toEqual([T.copied, `${COPY}${T.copied}`]);
    await copy();
    pass(2900);
    expect(status()).toBe(T.copied);
    pass(200);
    expect([status(), button(COPY).textContent]).toEqual(['', `${COPY}${T.copied}`]);
  });

  it('自動でコピーできなければ、URL の欄を出し、フォーカスを移して、選んでおく。次にコピーできたら消える', async () => {
    show();
    answer = () => Promise.reject(new Error('許されていない'));
    await copy();
    const its = address()!;
    expect([its.value, its.readOnly, status(), alert()]).toEqual([copied[0], true, '', null]);
    expect(document.getElementById(its.getAttribute('aria-describedby')!)!.textContent).toBe(T.manual);
    expect([document.activeElement, its.selectionStart, its.selectionEnd]).toEqual([its, 0, its.value.length]);
    // 欄に戻ったときも、全部を選ぶ
    focus(button(COPY));
    its.setSelectionRange(3, 3);
    focus(its);
    expect([its.selectionStart, its.selectionEnd]).toEqual([0, its.value.length]);
    focus(button(COPY));
    await copy();
    expect(document.activeElement).toBe(its); // 同じ URL でも、もう一度フォーカスを移す
    its.setSelectionRange(3, 3);
    await copy(); // 欄にフォーカスがあるままでも、もう一度選ぶ
    expect([its.selectionStart, its.selectionEnd]).toEqual([0, its.value.length]);
    press(STEP);
    expect(address()!.value).toBe(copied[0]); // 移っても消えず、押したときの URL のまま
    press('English');
    expect(address(TEXTS.en.share.address)!.value).toBe(copied[0]);
    press('日本語');
    answer = () => Promise.resolve();
    await copy();
    expect([address(), status()]).toEqual([null, T.copied]);
    // https でないページには、クリップボードが無い
    setClipboard(undefined);
    await copy();
    expect([address() === null, status()]).toEqual([false, '']);
    press('閉じる');
    expect([address(), document.activeElement]).toEqual([null, button(COPY)]);
  });

  describe('コピーの許しを待つ間に', () => {
    const waiting: { readonly done: () => void; readonly fail: () => void }[] = [];
    beforeEach(() => {
      waiting.length = 0;
      answer = () => new Promise((done, fail) => waiting.push({ done, fail: () => fail(new Error()) }));
    });
    const shown = (): readonly unknown[] => [alert(), status(), address()];
    const TEXT = textFor({ now: GROWING, was: {}, isComparing: true, at: 3 });
    const moves: Readonly<Record<string, () => void>> = {
      実験を選ぶ: () => openExperiment('flat-1'),
      'ほかの実験を経て、同じ実験に戻す': () => reopenExperiment('growing-1'),
      条件を変える: () => slide('原価の割合', 70),
      '条件を変えて、元に戻す': () => void (slide('原価の割合', 70), slide('原価の割合', 80)),
      '借入を「あり」にして、「無し」に戻す': () => void (choose('借入', 'あり'), choose('借入', '無し')),
      'URL を開く': () => goTo(textFor({})),
      '同じ URL を開く': () => goTo(TEXT),
      '開けない URL にする': () => goTo('v=9'),
      '`#` の後ろを消す': () => goTo(''),
    };
    it.each(Object.keys(moves).flatMap((name) => (['done', 'fail'] as const).map((end) => [name, end] as const)))('%sと、前のコピーの結果（%s）は、どこにも出ない', async (name, end) => {
      showAt(TEXT);
      press(COPY);
      moves[name]!();
      const before = shown();
      expect(before).toEqual([name === '開けない URL にする' ? `${T.problems.newer}${T.same}` : null, '', null]);
      await act(async () => waiting[0]![end]());
      expect(shown()).toEqual(before);
      // 次のコピーは、ふつうに働く
      press(COPY);
      await act(async () => waiting[1]!.done());
      expect(shown()).toEqual([null, T.copied, null]);
    });

    it('続けて押したときは、最後に押したものの結果だけを出す', async () => {
      show();
      press(COPY);
      press(COPY);
      await act(async () => waiting[0]!.fail());
      expect(shown()).toEqual([null, '', null]);
      await act(async () => waiting[1]!.done());
      expect(shown()).toEqual([null, T.copied, null]);
    });

    it('移る・足す・比べる・見え方だけなら、押したときの URL の結果を出す', async () => {
      showAt(textFor({ now: GROWING, was: {}, isComparing: true, at: 10 }));
      press(COPY);
      press('12 を元手に足して続ける');
      fireEvent.click(comparing());
      choose(FIGURE, '取引の流れ');
      await act(async () => waiting[0]!.fail());
      expect([address()!.value, last()]).toEqual([copied[0], textFor({ now: GROWING, was: {}, isComparing: true, at: 10 })]);
    });
  });
});

it('知らせは、題名のすぐ下に 1 つだけ出る（5.14）', async () => {
  showAt('v=9');
  answer = () => Promise.reject(new Error());
  await copy();
  expect([alert(), address() === null, document.querySelectorAll('.notice').length]).toEqual([null, false, 1]);
  goTo('v=8');
  expect([alert() === null, address(), document.querySelectorAll('.notice').length]).toEqual([false, null, 1]);
  expect(document.querySelector('.notice')!.previousElementSibling).toBe(screen.getByRole('banner'));
});

describe('結末を伏せているか（UI-19、SHR-01・03、設計書 7.3）', () => {
  const PUBLISHED = ['v1.0.0', 'v1.1.0'].flatMap((version) => readFileSync(join(import.meta.dirname, `../urls/${version}.txt`), 'utf8').trimEnd().split('\n').slice(1).map((row) => row.split('\t')[0]!));
  it('公開した URL の 413 件は、どれも、伏せずに開く。始まりのものも同じ', () => {
    const starts = PUBLISHED.filter((text) => {
      history.replaceState(null, '', `/#${text}`);
      const { opened, notice } = openPage();
      expect([text, opened.isVeiled, notice]).toEqual([text, false, null]);
      return opened.session.position === 0;
    });
    expect([PUBLISHED.length, starts.length > 0]).toEqual([413, true]);
  });
  it('伏せているかどうかは、URL に入れない。伏せている間も、「先も見せる」は、選んであるほうを書く', async () => {
    show();
    await copy();
    const text = last();
    expect([document.querySelector('.is-veiled') !== null, isPressed(button('先も見せる'))]).toEqual([true, false]);
    expect(text).toBe(textFor({ now: GROWING, was: {}, isComparing: true })); // 入れてあるので、何も書かない
    press('結末を見る');
    await copy();
    expect(last()).toBe(text);
    press('先も見せる');
    openExperiment('flat-1');
    expect(document.querySelector('.is-veiled')).not.toBeNull();
    await copy();
    expect(last()).toBe(textFor({}, { isAhead: false }));
  });
});
