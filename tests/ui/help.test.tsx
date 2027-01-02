import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type ExperimentId, EXPERIMENTS } from '../../src/samples';
import { LANGUAGES, type Language, TEXTS } from '../../src/text';
import type * as helpTexts from '../../src/text/help';
import { HELP_TABS, HELP_TEXTS, helpParts, type HelpSection, type HelpTab, README_URLS } from '../../src/text/help';
import { HelpDialog } from '../../src/ui/panels/HelpDialog';
import { MAN } from '../helpers';
import { background, button, choiceIn, choose, chosen, clock, comparing, equation, experiment, figure, focus, goTo, help, helpOrNull, isOff, openExperiment, openHelp, part, pass, press, pressEscape, region, show, slide, slider, spoken, where } from './page';
import { deliverClose } from './setup';

// 使い方の案内のボタンとダイアログ（HLP-01〜04、設計書 5.13）。文は tests/help.test.ts。並び・本物のフォーカス・Esc は、Chrome で見る。

// 描き直した回数を数えるために、印を読む関数に見張りを付ける
vi.mock('../../src/text/help', async (original) => {
  const actual = await original<typeof helpTexts>();
  return { ...actual, helpParts: vi.fn(actual.helpParts) };
});

const BOTH = Object.keys(LANGUAGES) as Language[];
const plain = (text: string): string => text.replace(/[[\]]/g, '');
/** `[ ]` の中の名前。helpParts は、見張りを付けてあるので使わない */
const namesIn = (text: string): readonly string[] => [...text.matchAll(/\[([^\]]+)\]/g)].map(([, name]) => name!);
const content = (): HTMLElement => within(help()).getByRole('tabpanel');
const tab = (id: HelpTab, language: Language = 'ja'): HTMLElement => within(help()).getByRole('tab', { name: HELP_TEXTS[language].tabs[id] });
const chosenTab = (): string => within(help()).getByRole('tab', { selected: true }).textContent;
function scrollTo(top: number): void {
  content().scrollTop = top;
  fireEvent.scroll(content());
}
/** 選んだタブと、送った量 */
const reading = (): readonly [string, number] => [chosenTab(), content().scrollTop];
/** 案内の「閉じる」のボタン。× と、下の「閉じる」 */
const closers = (): readonly HTMLElement[] => within(help()).getAllByRole('button', { name: '閉じる' });
const J = HELP_TEXTS.ja.tabs;

const RECT = new DOMRect(100, 50, 400, 300);
beforeEach(() => {
  vi.spyOn(HTMLDialogElement.prototype, 'getBoundingClientRect').mockReturnValue(RECT);
  vi.spyOn(HTMLDialogElement.prototype, 'showModal');
});

/** 英語に替える。言語のボタンの名前は、その言語で書いてある */
const speak = (language: Language): void => {
  if (language === 'en') press('English');
};
/** 名前で実験を選ぶ。もう選んであれば、本物の選ぶ欄と同じに、何も起きない */
function pick(id: ExperimentId, language: Language): void {
  if (experiment() !== TEXTS[language].experiments[id]) openExperiment(id);
}
const leaveGaze = (language: Language): void => void fireEvent.click(button(TEXTS[language].gaze.back));

describe('`?` のボタンと中身（HLP-01・02）', () => {
  it.each(BOTH)('%s: 題名の段の最後にあり、初めは閉じている。押すと、辞書の文が、漏れなく順に出る', (language) => {
    show();
    speak(language);
    const texts = HELP_TEXTS[language];
    const mark = button(texts.open);
    expect([mark.textContent, mark.title, mark.getAttribute('aria-haspopup'), mark.closest('header') !== null, mark.nextElementSibling, mark.parentElement?.nextElementSibling]).toEqual(['?', texts.open, 'dialog', true, null, null]);
    pass(60_000);
    expect(helpOrNull()).toBeNull(); // 待っても、自動では開かない

    openHelp(texts.open);
    // 後ろを操作できない開き方で、1 回だけ（StrictMode が、処理を 2 回行っても）
    expect(vi.mocked(HTMLDialogElement.prototype.showModal).mock.contexts).toEqual([help()]);
    expect(within(help()).getByRole('heading', { level: 2 }).id).toBe(help().getAttribute('aria-labelledby'));
    expect(within(help()).getAllByRole('tab').map(({ textContent }) => textContent)).toEqual(HELP_TABS.map((id) => texts.tabs[id]));
    expect(document.activeElement).toBe(tab('start', language));
    expect(within(help()).getByRole('tablist').getAttribute('aria-label')).toBe(texts.tabList);
    // 手順は、印を消しても並びとして読まれるように役割を書き、番号は二重に読ませない
    const steps = content().querySelector('ol')!;
    expect([steps.getAttribute('role'), [...steps.querySelectorAll('li > span')].map((each) => each.getAttribute('aria-hidden'))]).toEqual(['list', texts.start.steps.map(() => 'true')]);

    const told = (sections: readonly HelpSection[]): readonly string[] => sections.flatMap(({ heading, lead = '', rows, note = '' }) => [heading, lead, ...rows.flatMap(([name, text, more = '']) => [name, text, more]), note]);
    const { start } = texts;
    for (const id of HELP_TABS) {
      fireEvent.click(tab(id, language));
      const text = id === 'start' ? [start.intro, start.before, ...start.steps.flatMap(([action, result], i) => [`${i + 1}`, action, result]), ...start.notes, ...told([start.experiments])] : told(texts[id]);
      expect(content().textContent).toBe(text.map(plain).join(''));
    }
    // 印の付いた名前だけが、目立つ
    fireEvent.click(tab('screen', language));
    const names = JSON.stringify(texts.screen).match(/\[[^[\]"{}]+\]/g)!.map(plain);
    expect([...content().querySelectorAll('strong')].map(({ textContent }) => textContent)).toEqual(names);
    const link = within(help()).getByRole('link');
    expect(link).toMatchObject({ href: README_URLS[language], target: '_blank', rel: 'noopener noreferrer', textContent: `${texts.readme} ${texts.newTab}` });
  });

  it.each(BOTH)('%s: 案内に書いた名前が、どれも、目で見える文字として画面に出る（HLP-04）', (language) => {
    const t = TEXTS[language];
    const seen = new Set<string>();
    /** 読み上げだけの文字（`.sr-only`、`aria-label`）は、数えない。幅によって読み上げだけになるもの（`max-[38rem]:sr-only` など）も、見えない窓があるので、数えない */
    const look = (): void => {
      for (const each of document.querySelectorAll('body *')) {
        if (each.closest('[class*="sr-only"]') !== null) continue;
        for (const text of [each.textContent, ...[...each.childNodes].map(({ textContent }) => textContent ?? '')]) seen.add(text.replaceAll('\u00a0', ' ').trim());
      }
    };
    show();
    speak(language);
    press(t.controls.run);
    look();
    press(t.controls.pause);
    for (const { id } of EXPERIMENTS) {
      openExperiment(id);
      press(t.controls.step, 3);
      for (const [group, names] of [[t.chooseFigure, [t.flow.title, t.gap.title]], [t.values.title, Object.values(t.values.tabs)]] as const) {
        for (const name of names) {
          choose(group, name);
          look();
        }
      }
    }
    // 足りなくなった所と、足して続けた後
    openExperiment('growing-1');
    choose(t.controls.unit, t.controls.units.month);
    press(t.controls.step, 3);
    look();
    press(t.story.topUp('12'));
    look();
    // 開発が長い会社の、足りなくなった所
    openExperiment('long-1');
    press(t.controls.step, 5);
    look();
    press(t.gaze.open);
    look();
    leaveGaze(language);
    const names = new Set(JSON.stringify(HELP_TEXTS[language]).match(/\[[^[\]"{}]+\]/g)!.map(plain));
    expect(names.size).toBeGreaterThan(65);
    expect([...names].filter((name) => !seen.has(name))).toEqual([]);
  });

  it.each(BOTH)('%s: [1 件] と [1 か月] の場所は、上の [Step ▶] の右、と書く。狭い窓の解説の欄にも [Step ▶] があり、その右には何も無い（UI-22、HLP-05）', (language) => {
    const [near, place] = { ja: [/(.{0,3})\[Step ▶\] の右の/g, '上の '], en: [/To the right of \[Step ▶\](.{0,11})/g, ' at the top'] }[language] as [RegExp, string];
    const said = HELP_TEXTS[language].start.steps.flatMap(([action], i) => [...action.matchAll(near)].map(([, words]) => [i + 1, words!.endsWith(place)]));
    expect(said).toEqual([1, 3, 10].map((step) => [step, true]));
  });

  it.each(BOTH)('%s: 「ほかの操作」に入ると書いたものが、狭い窓で畳むものと、過不足なく同じ', (language) => {
    show();
    speak(language);
    const t = TEXTS[language];
    const inside = [...region(t.controls.title).querySelectorAll('.is-more')].map(({ textContent }) => textContent.replaceAll('\u00a0', ' '));
    const outside = [...region(t.controls.title).querySelectorAll('button, label, span')].filter((each) => each.closest('.is-more') === null).map(({ textContent }) => textContent);
    const named = namesIn(HELP_TEXTS[language].start.notes[1]!).filter((name) => name !== t.controls.more);
    expect(named.filter((name) => !inside.some((text) => text.startsWith(name)) || outside.includes(name))).toEqual([]);
    expect(inside.filter((text) => !named.some((name) => text.startsWith(name)))).toEqual([]);
  });
});

describe('閉じる（HLP-01・03）', () => {
  type Point = readonly [x: number, y: number];
  const OUTSIDE: Point = [RECT.left - 10, 200];
  const INSIDE: Point = [300, 200];
  const at = ([x]: Point): Element => (x < RECT.left ? help() : content());
  /** 押して、離す。クリックは、押した所と離した所の、両方を含む要素に届く。captured は、指とペン: 離した出来事が、押した所の要素に届く */
  const drag = (from: Point, to: Point, captured = false, isPrimary = true): void => {
    const [down, up] = [at(from), at(to)];
    fireEvent.pointerDown(down, { isPrimary, clientX: from[0], clientY: from[1] });
    fireEvent.pointerUp(captured ? down : up, { isPrimary, clientX: to[0], clientY: to[1] });
    fireEvent.click(down === up ? down : help(), { clientX: to[0], clientY: to[1] });
  };
  const ways: readonly (readonly [string, () => void])[] = [
    ['×', () => fireEvent.click(closers()[0]!)],
    ['「閉じる」', () => fireEvent.click(closers()[1]!)],
    ['案内の外を押すこと', () => drag(OUTSIDE, OUTSIDE)],
    ['Esc', pressEscape],
    [
      'cancel の無い閉じ方',
      () => {
        help().close();
        deliverClose();
      },
    ],
  ];

  it.each(ways)('%s で閉じ、`?` にフォーカスが戻る。もう一度開ける', (_, close) => {
    show();
    openHelp();
    expect(closers().map(({ textContent }) => textContent)).toEqual(['×', '閉じる']);
    // 開いている間、後ろにはフォーカスを移せない。閉じてから、画面を送らずに戻す
    const mark = button('使い方');
    const seen: boolean[] = [];
    mark.addEventListener('focus', () => seen.push(helpOrNull()?.open === true));
    const moved = vi.spyOn(mark, 'focus');
    for (let count = 0; count < 2; count += 1) {
      close();
      expect(helpOrNull()).toBeNull();
      expect(document.activeElement).toBe(button('使い方'));
      expect(openHelp().open).toBe(true);
      deliverClose(); // 前のダイアログの close が後から届いても、いまの案内は開いたまま
      expect(helpOrNull()).not.toBeNull();
    }
    expect([seen, moved.mock.calls]).toEqual([[false, false], [[{ preventScroll: true }], [{ preventScroll: true }]]]);
  });

  it('中で押して外で離しても、外で押して中で離しても、中のクリックでも、閉じない（指でも）', () => {
    show();
    const element = openHelp();
    for (const captured of [false, true]) {
      for (const [from, to] of [[INSIDE, OUTSIDE], [OUTSIDE, INSIDE], [INSIDE, INSIDE]] as const) drag(from, to, captured);
      expect([captured, element.open, helpOrNull()]).toEqual([captured, true, element]);
    }
    // 中を押している間に、2 本目の指が外に触れても、初めの指だけで決める
    fireEvent.pointerDown(content(), { isPrimary: true, clientX: INSIDE[0], clientY: INSIDE[1] });
    drag(OUTSIDE, OUTSIDE, false, false);
    expect(helpOrNull()).toBe(element);
    // クリックにならない押し方（右のボタンなど）を外でした後に、キーでタブを選んでも、閉じない
    fireEvent.pointerDown(element, { isPrimary: true, button: 2, clientX: OUTSIDE[0], clientY: OUTSIDE[1] });
    fireEvent.pointerUp(element, { isPrimary: true, button: 2, clientX: OUTSIDE[0], clientY: OUTSIDE[1] });
    fireEvent.click(tab('about'), { detail: 0 });
    expect([helpOrNull(), chosenTab()]).toEqual([element, J.about]);
    // 外を押している間に、2 本目の指が中に触れても、初めの指だけで決める
    fireEvent.pointerDown(element, { isPrimary: true, clientX: OUTSIDE[0], clientY: OUTSIDE[1] });
    fireEvent.pointerDown(content(), { isPrimary: false, clientX: INSIDE[0], clientY: INSIDE[1] });
    fireEvent.pointerUp(content(), { isPrimary: false, clientX: INSIDE[0], clientY: INSIDE[1] });
    fireEvent.pointerUp(element, { isPrimary: true, clientX: OUTSIDE[0], clientY: OUTSIDE[1] });
    fireEvent.click(element);
    expect(helpOrNull()).toBeNull();
    openHelp();
    drag(OUTSIDE, OUTSIDE, true);
    expect(helpOrNull()).toBeNull();
  });

  it('上・下・左・右のどの外側でも閉じる。四角の端の中では閉じない', () => {
    show();
    openHelp();
    const click = (x: number, y: number): void => {
      fireEvent.pointerDown(help(), { isPrimary: true, clientX: x, clientY: y });
      fireEvent.pointerUp(help(), { isPrimary: true, clientX: x, clientY: y });
      fireEvent.click(help());
    };
    for (const [x, y] of [[100, 50], [499, 349]] as const) click(x, y);
    expect(helpOrNull()).not.toBeNull();
    for (const [x, y] of [[99, 200], [500, 200], [300, 49], [300, 350]] as const) {
      click(x, y);
      expect([x, y, helpOrNull()]).toEqual([x, y, null]);
      openHelp();
    }
  });

  it('閉じた知らせは 1 回だけ。送った直後で、scroll がまだ届いていなくても、いまの位置を渡す', () => {
    const onClose = vi.fn();
    render(<StrictMode><HelpDialog language="ja" start={{ tab: 'about', top: 30 }} onClose={onClose} /></StrictMode>);
    expect(reading()).toEqual([J.about, 30]);
    content().scrollTop = 194;
    pressEscape();
    deliverClose();
    expect(onClose.mock.calls).toEqual([[{ tab: 'about', top: 194 }]]);
  });
});

describe('タブと、読んでいた位置（HLP-03）', () => {
  it('← → Home End で替わり、フォーカスも移る。ほかのキーと一緒なら、何もしない', () => {
    show();
    openHelp();
    const names = HELP_TABS.map((id) => J[id]);
    for (const [key, index] of [['ArrowLeft', 4], ['ArrowRight', 0], ['ArrowRight', 1], ['End', 4], ['ArrowLeft', 3], ['Home', 0]] as const) {
      expect([key, fireEvent.keyDown(document.activeElement!, { key })]).toEqual([key, false]);
      expect([key, chosenTab(), document.activeElement?.textContent]).toEqual([key, names[index], names[index]]);
      expect(within(help()).getAllByRole('tab').map(({ tabIndex }) => tabIndex)).toEqual(names.map((_, i) => (i === index ? 0 : -1)));
      const current = tab(HELP_TABS[index]!);
      expect([content().getAttribute('aria-labelledby'), current.getAttribute('aria-controls'), content().tabIndex]).toEqual([current.id, content().id, 0]);
    }
    for (const more of [{ ctrlKey: true }, { altKey: true }, { shiftKey: true }, { metaKey: true }, { key: 'ArrowDown' }]) expect(fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight', ...more })).toBe(true);
    expect(chosenTab()).toBe(names[0]);
    // クリックではフォーカスが移らないブラウザーでも、続けてキーで替えられる
    fireEvent.click(tab('moving'));
    expect(document.activeElement).toBe(tab('moving'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(chosenTab()).toBe(J.words);
  });

  it('閉じて開くと、同じタブの同じ位置。タブか言語を替えると頭から', () => {
    show();
    openHelp();
    fireEvent.click(tab('words'));
    scrollTo(120);
    for (let count = 0; count < 2; count += 1) {
      pressEscape();
      openHelp();
      expect(reading()).toEqual([J.words, 120]);
      expect(document.activeElement).toBe(tab('words'));
    }
    fireEvent.click(tab('words')); // 同じタブを押しても、動かない
    expect(reading()).toEqual([J.words, 120]);
    fireEvent.click(tab('about'));
    expect(reading()).toEqual([J.about, 0]);
    // 替えたすぐ後に、cancel の無い閉じ方をしても、前のタブの位置を覚えない
    help().close();
    deliverClose();
    openHelp();
    expect(reading()).toEqual([J.about, 0]);
    scrollTo(90);
    pressEscape();
    press('English');
    openHelp(HELP_TEXTS.en.open);
    expect(reading()).toEqual([HELP_TEXTS.en.tabs.about, 0]);
    pressEscape();
    press('日本語');
    openHelp();
    expect(reading()).toEqual([J.about, 0]);
    // 案内を開かずに、言語を替えて戻したとき
    scrollTo(70);
    pressEscape();
    press('English');
    press('日本語');
    openHelp();
    expect(reading()).toEqual([J.about, 0]);
  });

  it('cancel の無い閉じ方でも、送っていた位置を覚える', () => {
    show();
    openHelp();
    scrollTo(90);
    fireEvent.click(tab('start')); // 同じタブを押しても、忘れない
    const panel = content();
    help().close();
    panel.scrollTop = 0; // 閉じた後は 0 と読める。送ったことの知らせが、その後に届いても、忘れない
    fireEvent.scroll(panel);
    deliverClose();
    openHelp();
    expect(reading()).toEqual([J.start, 90]);
  });
});

describe('状態・記録・動きを変えない（HLP-03）', () => {
  /** 案内を開き、読み、閉じ、また開いて閉じる。何回目の拍の前にするか */
  const using: Readonly<Record<number, () => void>> = {
    3: () => void openHelp(),
    5: () => fireEvent.click(tab('moving')),
    7: () => scrollTo(70),
    9: () => void fireEvent.keyDown(document.activeElement!, { key: 'End' }),
    14: pressEscape,
    15: deliverClose,
    18: () => void openHelp(),
    24: () => fireEvent.click(closers()[1]!),
  };
  interface Scene {
    /** 案内を使う前の操作 */
    readonly before: () => void;
    /** 使った後の操作。1 つごとに、画面を比べる */
    readonly after: readonly (() => void)[];
    /** 案内を使い終わっても、まだ動いているか */
    readonly moving?: boolean;
    /** 少なくともいくつの違う画面が出るか */
    readonly least: number;
  }
  const { controls: c, conditions: d } = TEXTS.ja;
  const pushed = (name: string) => (): void => press(name);
  const grow = (growth: number) => (): void => slide(d.growth, growth * MAN);
  const scenes: Readonly<Record<string, Scene>> = {
    '止まって、進めた所にいる': {
      least: 5,
      before: () => {
        openExperiment('loan-1');
        choose(TEXTS.ja.chooseFigure, TEXTS.ja.flow.title);
        choose(TEXTS.ja.values.title, TEXTS.ja.values.tabs.history);
        press(c.step, 9);
      },
      after: [c.stepBack, c.step, c.step, c.reset].map(pushed),
    },
    動いている間: {
      moving: true,
      least: 15,
      before: () => {
        openExperiment('flat-1');
        choose(c.speedIs, '2');
        press(c.run);
      },
      after: [pushed(c.pause), pushed(c.stepBack)],
    },
    '動いているうちに、足りなくなって止まる': {
      least: 4,
      before: () => {
        choose(c.unit, c.units.month);
        choose(c.speedIs, '½');
        press(c.run);
      },
      after: [pushed('12 を元手に足して続ける'), pushed(c.step)],
    },
    'つまみを、動かした途中（続けて元の値に戻すと、元の所に戻る。STP-05）': {
      least: 4,
      before: () => {
        press(c.step, 5);
        focus(slider(d.growth));
        grow(31)();
      },
      after: [grow(32), grow(30), pushed(c.step)],
    },
  };
  /** どの拍でも、案内のほかの画面を書き留める */
  const play = ({ before, after, moving = false }: Scene, helped: boolean): readonly string[] => {
    show();
    before();
    const seen = [background()];
    for (let count = 0; count < 30; count += 1) {
      if (helped) using[count]?.();
      pass(250);
      seen.push(background());
    }
    expect([helpOrNull(), vi.getTimerCount() > 0]).toEqual([null, moving]);
    for (const operate of after) {
      operate();
      seen.push(background());
    }
    cleanup();
    return seen;
  };

  it.each(Object.entries(scenes))('%s: 案内を使っても、使わないときと、どの拍でも同じ画面になる', (_, scene) => {
    const without = play(scene, false);
    const withHelp = play(scene, true);
    expect(new Set(without).size).toBeGreaterThanOrEqual(scene.least);
    // 画面は長いので、違った所の番号だけを出す
    expect(withHelp.flatMap((each, i) => (each === without[i] ? [] : [i]))).toEqual([]);
    expect(withHelp).toHaveLength(without.length);
  });

  it('動いている間、後ろは描き直され、案内は描き直されない', () => {
    show();
    openExperiment('flat-1');
    press(c.run);
    openHelp();
    const drawn = vi.mocked(helpParts);
    drawn.mockClear();
    const places = new Set<string>();
    for (let count = 0; count < 5; count += 1) {
      pass(1000);
      places.add(where());
    }
    expect([places.size, drawn.mock.calls.length]).toEqual([5, 0]);
    fireEvent.click(tab('about'));
    expect(drawn).toHaveBeenCalled();
    pressEscape();
    press(c.pause);
  });

  it('開いたまま、アドレスの `#` の後ろが替わると、後ろの画面だけが替わる。読めない URL の知らせも、後ろに出る', () => {
    show();
    openHelp();
    fireEvent.click(tab('screen'));
    scrollTo(80);
    goTo('v=1&now=200.100.0.80.2.0.0&at=4');
    expect(screen.queryByRole('alert')).toBeNull();
    const opened = [experiment(), where()];
    expect([opened[0], help().open, ...reading()]).toEqual(['横ばいの会社', true, J.screen, 80]);
    goTo('v=1&now=1');
    expect([screen.queryByRole('alert') !== null, experiment(), where(), help().open, ...reading()]).toEqual([true, ...opened, true, J.screen, 80]);
  });
});

describe('手順（HLP-04）', () => {
  /** 手順を始める前の画面 */
  const starts: Readonly<Record<string, (language: Language) => void>> = {
    開いたばかり: () => {},
    '別の実験で、図・タブ・範囲・単位・速さを変え、比べるのをやめて、動かしている': (language) => {
      const t = TEXTS[language];
      openExperiment('advance-1');
      choose(t.chooseFigure, t.flow.title);
      choose(t.values.title, t.values.tabs.limit);
      choose(t.controls.unit, t.controls.units.month);
      choose(t.controls.speedIs, t.controls.speeds[2]);
      fireEvent.click(comparing(t.versus.title));
      expect(comparing(t.versus.title).getAttribute('aria-pressed')).toBe('false');
      press(t.controls.run);
      pass(2000);
    },
    '「横ばいの会社」を選んで、終わりまで進めた後': (language) => {
      const t = TEXTS[language];
      openExperiment('flat-1');
      choose(t.controls.unit, t.controls.units.month);
      press(t.controls.step, 36);
      expect(isOff(t.controls.step)).toBe(true);
    },
    '「伸びる会社」で、条件を変え、元手を足して続けた後': (language) => {
      const t = TEXTS[language];
      slide(t.conditions.growth, 31 * MAN);
      choose(t.controls.unit, t.controls.units.month);
      press(t.controls.step, 3);
      fireEvent.click(within(region(t.story.title)).getAllByRole('button')[0]!);
      press(t.controls.step);
    },
    '共有 URL から開いた（自分で決めた条件、取引の流れ、1 か月、比べていない）': (language) => {
      goTo('v=1&now=350.100.12.77.1.1.20&was=200.100.0.80.2.0.0.150.4.20&at=6&fig=flow&tab=limit&unit=month');
      expect([experiment(), screen.queryByRole('alert')]).toEqual([TEXTS[language].custom, null]);
    },
  };
  const cases = BOTH.flatMap((language) => Object.entries(starts).map(([name, reach]) => [language, name, reach] as const));

  it.each(cases)('%s、%s: 書いたとおりに押すと、書いたとおりになる', (language, _, reach) => {
    const T = TEXTS[language];
    const { controls: c, versus: v, conditions: d, experiments: x, equation: { terms } } = T;
    const { steps } = HELP_TEXTS[language].start;
    show();
    speak(language);
    reach(language);

    /** この手順で、本当に押したもの（押した順） */
    let pushed: string[] = [];
    const push = (name: string, operate: () => void): void => {
      pushed.push(name);
      operate();
    };
    const pushButton = (name: string): void => push(name, () => press(name));
    const pushChoice = (group: string, name: string): void =>
      push(name, () => {
        expect(choiceIn(group, name).getAttribute('aria-disabled')).not.toBe('true');
        choose(group, name);
      });
    const pushExperiment = (id: ExperimentId): void => push(x[id], () => pick(id, language));
    const pushGrowth = (growth: number): void => push(d.growth, () => slide(d.growth, growth * MAN));
    /** 手順 n の文の回数だけ、`Step` を押す */
    const pushSteps = (n: number): void => {
      const count = Number(/(\d+) (?:回|times|more time)/.exec(steps[n - 1]![0])![1]);
      push(c.step, () => press(c.step, count));
    };
    /** 手順 n の文に、押したものだけが、押した順に書いてある。`~` は、押さずに、場所を示すための名前 */
    const tells = (n: number, ...named: readonly string[]): void => {
      expect(namesIn(steps[n - 1]![0]), `手順 ${n}`).toEqual(named.map((name) => name.replace('~', '')));
      expect(pushed, `手順 ${n}`).toEqual(named.filter((name) => !name.startsWith('~')));
      pushed = [];
    };
    const at = (month: number, kind: Parameters<typeof T.at>[1], payment: Parameters<typeof T.at>[2] = null): string => T.at(month, kind, payment);
    const here = (): string => where(c.history);
    const moved = (): string => part('moved')!.replaceAll('\u00a0', ' ');
    const money = (name: string): string => equation(T.equation.title)[name]!.replace(/（.*/, '');
    /** 式の欄の、現金の「前」の額 */
    const earlier = (): string | undefined => /[\d,]+$/.exec(document.querySelector('.equation .term [data-part=before]')?.textContent ?? '')?.[0];
    const outcome = (): string => region(c.title).textContent.replaceAll('\u00a0', ' ');

    // 1〜2。利益が先に増え、現金が後から減る
    pushChoice(T.chooseFigure, T.gap.title);
    pushChoice(c.unit, c.units.transaction);
    pushExperiment('flat-1');
    pushExperiment('growing-1');
    expect([here(), spoken(d.growth)]).toEqual([at(0, 'start'), d.money('30')]);
    pushSteps(1);
    expect([chosen(T.chooseFigure), here()]).toEqual([T.gap.title, at(1, 'deliver')]);
    expect(moved()).toContain(`${T.story.profit} +20`);
    expect(moved()).toContain(`${T.story.cash} ${T.story.still}`);
    tells(1, T.gap.title, `~${c.step}`, c.units.transaction, x['flat-1'], x['growing-1'], c.step);
    pushSteps(2);
    expect(here()).toBe(at(1, 'pay-cost'));
    expect(moved()).toContain(`${T.story.profit} ${T.story.still}`);
    expect(moved()).toContain(`${T.story.cash} −80`);
    expect(figure(T.gap.title).getAttribute('aria-label')).toBe(T.gap.name('220', '120', '100', null, true));
    tells(2, c.step);

    // 3〜5。足りなくなった所から、原因へ戻り、直前へ
    pushChoice(c.unit, c.units.month);
    pushSteps(3);
    expect([here(), isOff(c.step), money(terms.cash), money(terms.profit)]).toEqual([at(3, 'shortage', 'pay-cost'), true, '116', '78']);
    expect(region(T.story.title).textContent).toContain('128');
    tells(3, `~${c.step}`, c.units.month, c.step);
    pushButton(T.story.toDelivery(2, '130', false));
    expect(here()).toBe(at(2, 'deliver'));
    expect(region(T.story.title).textContent).toMatch(language === 'ja' ? /4 か月目の月末/ : /end of month 4/);
    tells(4, `~${T.story.title}`, T.story.toDelivery(2, '130', false));
    pushButton(c.toShortage);
    expect([here(), money(terms.cash)]).toEqual([at(3, 'receive'), '116']);
    tells(5, c.toShortage);

    // 6。「前」と分かれた所へ
    pushChoice(T.values.title, T.values.tabs.versus);
    pushButton(v.toSplit.cash);
    expect([here(), money(terms.cash), money(terms.profit)]).toEqual([at(2, 'pay-cost'), '16', '46']);
    expect(region(T.values.title).textContent).toContain(v.splitAt(T.in(2, 'pay-cost'), '40', '16'));
    tells(6, `~${T.values.tabs.tables}`, T.values.tabs.versus, v.toSplit.cash);

    // 7。伸びの上限まで下げる
    pushGrowth(20);
    expect([here(), outcome().includes(T.outcome.enough('0', [5, 6])), outcome().includes(T.outcome.limit.limit('20', true))]).toEqual([at(0, 'start'), true, true]);
    tells(7, d.growth);
    slide(d.growth, 21 * MAN);
    for (const words of T.outcome.short(5, 'pay-cost', '#').split('#')) expect(outcome()).toContain(words);
    slide(d.growth, 20 * MAN);

    // 8〜9。ほかの会社
    pushExperiment('early-receipt-1');
    pushGrowth(50);
    expect([outcome().includes(T.outcome.limit['none-in-range']()), experiment()]).toEqual([true, T.custom]);
    pushExperiment('loan-1');
    expect(outcome()).not.toContain(T.outcome.lead); // 選んだばかりでは、伏せてある（UI-19）
    pushButton(T.veil.reveal);
    expect(outcome()).toContain(T.outcome.limit.limit('30', true));
    tells(8, x['early-receipt-1'], d.growth, x['loan-1'], T.veil.reveal);
    pushExperiment('late-payment-1');
    pushButton(T.veil.reveal);
    expect(outcome()).toContain(T.outcome.enough('116', [3]));
    expect(document.body.textContent).toContain(T.gap.moved);
    tells(9, x['late-payment-1'], T.veil.reveal);
    // 実験を選ぶ欄は、名前（「実験」）が狭い窓では見えないので、場所と役目で言う。題名の右か、すぐ下にあることは、Chrome で見る（check-screen.mjs。1J-04）
    const menu = screen.getByRole('combobox', { name: T.experiment });
    expect(screen.getByRole('heading', { level: 1 }).compareDocumentPosition(menu) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    const MENU = { ja: ['題名のそばの、実験を選ぶ欄で', '題名のそばの、実験を選ぶ欄で', '同じ欄で', '題名のそばの、実験を選ぶ欄で', '題名のそばの、実験を選ぶ欄で', '題名のそばの、実験を選ぶ欄で'], en: ['the Experiment menu next to the title', 'the Experiment menu next to the title', 'the same menu', 'the Experiment menu next to the title', 'the Experiment menu next to the title', 'the Experiment menu next to the title'] }[language];
    expect([1, 8, 9, 10, 11].flatMap((n) => steps[n - 1]![0].match(language === 'ja' ? /(?:題名のそばの、実験を選ぶ|同じ)欄で/g : /the (?:Experiment menu next to the title|same menu)/g) ?? [])).toEqual(MENU);

    // 10。開発が長い会社
    pushExperiment('long-1');
    pushChoice(c.unit, c.units.month);
    const ends: unknown[] = [];
    pushed.push(c.step);
    const times = Number(/(\d+) (?:回|times)/.exec(steps[9]![0])![1]);
    for (let i = 0; i < times; i += 1) {
      press(c.step);
      ends.push([here(), money(terms.cash), earlier()]);
    }
    expect(ends.slice(2)).toEqual([[at(3, 'pay-cost'), '80', '60'], [at(4, 'pay-cost'), '0', '80'], [at(5, 'shortage', 'pay-cost'), '0', '180']]);
    expect([isOff(c.step), money(terms.profit)]).toEqual([true, '40']);
    expect(region(T.values.title).textContent).toContain(v.crossing(4, 1, 'after', '80', '0'));
    expect(region(T.story.title).textContent).toContain(T.story.works);
    tells(10, x['long-1'], `~${c.step}`, c.units.month, c.step);

    // 11〜12。代金が 1 件だけ遅れる会社と、「前」と分かれた所（HLP-06、P59）。単位は、10 の「1 か月」のまま
    pushExperiment('delay-first-1');
    pushSteps(11);
    expect([here(), isOff(c.step), money(terms.cash), money(terms.profit)]).toEqual([at(3, 'shortage', 'pay-cost'), true, '40', '60']);
    for (const name of [T.story.topUp('40'), T.story.toDelivery(1, '100', true)]) expect(within(region(T.story.title)).getByRole('button', { name: new RegExp(`^${name.replace(/[()+]/g, '\\$&')}`) })).toBeTruthy();
    tells(11, x['delay-first-1'], c.step);
    pushChoice(T.values.title, T.values.tabs.versus);
    pushButton(v.toSplit.cash);
    expect([here(), money(terms.cash), earlier(), money(terms.profit)]).toEqual([at(3, 'late'), '40', '140', '60']);
    expect(region(T.values.title).textContent).toContain(v.splitAt(T.in(3, 'late'), '140', '40'));
    expect(region(T.story.title).textContent).toMatch(language === 'ja' ? /4 か月目の月末に入る/ : /end of month 4/);
    tells(12, `~${T.values.tabs.tables}`, T.values.tabs.versus, v.toSplit.cash);

    // 13。眺めて、戻る
    const left = background();
    const time = clock();
    pushButton(T.gaze.open);
    pass(5000);
    expect(part('gaze-name')).toBe(x['flat-1']);
    leaveGaze(language);
    expect([background() === left, clock() === time]).toEqual([true, true]);
    tells(13, T.gaze.open);
    expect(steps[12]![1]).toContain(`[${T.gaze.back}]`);
  });
});
