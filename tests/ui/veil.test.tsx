import { act, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONDITION_RANGES, type Conditions, createRun } from '../../src/engine';
import { limitOf } from '../../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../../src/samples';
import { type Language, man, TEXTS } from '../../src/text';
import { createPlayer, endingAt, open } from '../../src/ui/model/player';
import { MAN } from '../helpers';
import { naive } from '../naive';
import { button, choiceIn, choose, clock, comparing, experiment, focus, goTo, isOff, linesAhead, openExperiment, part, pass, press, pressEscape, region, reopenExperiment, show, showAt, slide, slider, where } from './page';

// 結末を伏せる（UI-19、TST-07、設計書 7.3・7.9）。値の側の決まりは tests/player.test.ts

const IDS = EXPERIMENTS.map(({ id }) => id);
const ALL = IDS.flatMap((id) => (['ja', 'en'] as const).map((language) => ({ id, language })));
const conditionsOf = (id: ExperimentId): Conditions => EXPERIMENTS.find((each) => each.id === id)!.conditions;
const beforeOf = (id: ExperimentId): ExperimentId | null => EXPERIMENTS.find((each) => each.id === id)!.before;
const isShort = (id: ExperimentId): boolean => naive(conditionsOf(id)).shortages.length > 0;
/** 伏せるのをやめる所の、記録の番号。そこまでの手数でもある */
const endOf = (id: ExperimentId): number => endingAt(open(createPlayer(), id).session.run);
const count = (selector: string): number => document.querySelectorAll(selector).length;

function begin(id: ExperimentId, language: Language = 'ja'): void {
  show();
  press(language === 'ja' ? '日本語' : 'English');
  reopenExperiment(id);
}

/** 条件から別に求めた、結末の行と、「結末と上限」の欄と、「比べる」の表の「後」の 2 ます。最少の現金と上限は、ここでは計算し直さない（engine と explain のテスト） */
function answersOf(conditions: Conditions, language: Language) {
  const t = TEXTS[language];
  const { shortages: [first], monthEndCash } = naive(conditions);
  const limit = limitOf(conditions);
  const lowest = Math.min(...monthEndCash);
  const ending = first === undefined ? t.outcome.enough(man(lowest), monthEndCash.flatMap((cash, i) => (cash === lowest ? [i + 1] : []))) : t.outcome.short(first.month, first.payment, man(first.short));
  const ceiling = limit.kind === 'limit' ? t.outcome.limit.limit(man(limit.growth), limit.isShortAbove) : t.outcome.limit[limit.kind]();
  return {
    ending,
    line: `${t.outcome.lead}${ending}${t.outcome.between}${ceiling}${t.outcome.within}`,
    cells: [first === undefined ? man(lowest) : t.versus.short(man(first.short)), limit.kind === 'limit' ? man(limit.growth) : t.versus.limits[limit.kind]],
    hasMark: limit.kind === 'limit',
  };
}

/** 「比べる」の表の、いちばん下の 2 行（最少の現金、伸びの上限）の、「前」と「後」 */
const cells = (): readonly (readonly string[])[] => [...document.querySelectorAll('table.versus tbody tr')].slice(-2).map((row) => [...row.querySelectorAll('td')].slice(0, 2).map((cell) => cell.textContent));

/** 画面に描いてあるもの */
interface Drawn {
  /** 字と、読み上げの文。1 つの要素の字の続きと、1 つの属性を、1 つの文とする */
  readonly sentences: Set<string>;
  /** `data-part` の名前。先の線（ahead・before-ahead）は、長さのある線があるときだけ */
  readonly parts: Set<string>;
}
/** 木を 1 回だけたどって集める。`querySelectorAll('*')` は、happy-dom が結果をためるので、何千回も呼ぶとメモリーが足りなくなる */
function read(element: Element = document.body, found: Drawn = { sentences: new Set(), parts: new Set() }): Drawn {
  let written = '';
  for (const child of element.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) written += child.textContent;
    else if (child.nodeType === Node.ELEMENT_NODE) read(child as Element, found);
  }
  found.sentences.add(written);
  for (const name of ['aria-label', 'aria-valuetext', 'aria-description', 'title', 'alt']) found.sentences.add(element.getAttribute(name) ?? '');
  const name = element.getAttribute('data-part');
  if (name !== null && (!name.endsWith('ahead') || [...element.children].some((line) => (line.getAttribute('d') ?? '') !== ''))) found.parts.add(name);
  return found;
}
/** 伏せている間は、無いはずのもの: 上限の ▼、いまの会社の ✕、入れ替わり、要る元手、先の線 */
const SECRETS = ['limit', 'shortage', 'crossing', 'needed', 'ahead', 'before-ahead'];
/** 結末にかかわる言葉 */
const WORDS = { ja: /足り|不足|支払え|上限|結末/, en: /short|limit|outcome|enough|cannot/i } as const;

/** 始まりの断り（GEN-03）。英語の cannot が当たる */
const CAUTION = /^All numbers are made up\. .* They cannot forecast or diagnose your own company\.$/;
/** 伏せている間でも、あってよい文。「前」の会社の結末（W17）と、ボタン・欄・行の名前、図の読み方、見どころ */
function allowedIn(id: ExperimentId, language: Language): (sentence: string) => boolean {
  const t = TEXTS[language];
  const before = beforeOf(id);
  const stop = before === null ? undefined : naive(conditionsOf(before)).shortages[0];
  const fixed = new Set([t.share.copyNote, t.controls.toShortage, t.values.tabs.limit, t.versus.limit, t.experiments['limit-1'], t.veil.line, t.veil.reveal, t.veil.tab, t.veil.cell, ...(stop === undefined ? [] : [t.gap.stopped, t.versus.noSplit.profit(true), t.versus.noSplit.cash(true), t.versus.stoppedAt(stop.month, stop.payment), ...answersOf(conditionsOf(before!), language).cells])]);
  const figures = [t.gap.note, t.gap.covered];
  return (sentence) => {
    if (fixed.has(sentence) || CAUTION.test(sentence)) return true;
    // 図の下の説明と、画面の下の断りは、いまの額や、決まった文が続く。言葉があるのは、決まった文だけ
    let rest = sentence;
    for (const each of [...figures, t.versus.lines(stop !== undefined)]) rest = rest.replace(each, '');
    return !WORDS[language].test(rest);
  };
}
/** その月に起きたことなので、伏せている間でもよい文。「6 か月目の代金の遅れ」で、予定の月を支払えた（P62、設計書 8.9）。その月の終わりにだけ出る */
const PAID: Readonly<Record<Language, string>> = {
  ja: '6 か月目の代金 100 は、まだ入っていない。それでも、手元にあった現金で支払えた。同じ額、同じ長さの遅れでも、足りるかどうかは、そのときの現金で変わる。',
  en: 'The 100 for month 6 has not come in yet. Even so, the cash on hand was enough. For the same amount and delay, that depends on the cash at the time.',
};
/** その会社で、その文が出る所。ほかの会社では `null` */
const paidAt = (id: ExperimentId): number | null => (id === 'delay-sixth-1' ? createRun(conditionsOf(id)).records.filter(({ month }) => month === 8).at(-1)!.position : null);
/** 許していない文。見どころは、別のテスト（tests/guide.test.ts）が見ている */
function unexpected(id: ExperimentId, language: Language, { sentences }: Drawn = read()): readonly string[] {
  const isAllowed = allowedIn(id, language);
  const guide = document.querySelector('[data-part="guide"]')?.lastChild?.textContent;
  return [...sentences].filter((each) => WORDS[language].test(each) && !isAllowed(each) && each !== guide);
}

describe('伏せている間（UI-19、TST-07）', () => {
  let places = 0;
  it.each(ALL)('始まりから、着く 1 つ手前までの、どこにも結末が無い。着くと、出る: $id $language', ({ id, language }) => {
    const t = TEXTS[language];
    const end = endOf(id);
    const before = beforeOf(id) === null ? null : answersOf(conditionsOf(beforeOf(id)!), language).cells;
    const answers = answersOf(conditionsOf(id), language);
    const paid = paidAt(id);
    const isBeforeEnough = before !== null && !isShort(beforeOf(id)!);
    // 利益が同じなのは、売る額・原価の割合・納品までの月数が、どれも「前」と同じとき。入金・支払い・前金・借入・遅れは、利益を変えない
    const isProfitSame = beforeOf(id) !== null && (['firstSales', 'growth', 'costRate', 'developmentMonths'] as const).every((key) => conditionsOf(id)[key] === conditionsOf(beforeOf(id)!)[key]);
    begin(id, language);
    // 役割から探すのは重いので、動かないボタンは、一度だけ探す。描き直しても、同じ要素のまま
    const [versus, limit] = [choiceIn(t.values.title, t.values.tabs.versus), choiceIn(t.values.title, t.values.tabs.limit)];
    const tabs = [versus, limit, choiceIn(t.values.title, t.values.tabs.tables), choiceIn(t.values.title, t.values.tabs.history)];
    const figures = [t.flow.title, t.gap.title].map((name) => choiceIn(t.chooseFigure, name));
    const [step, toShortage, growth, values] = [button(t.controls.step), button(t.controls.toShortage), slider(t.conditions.growth), region(t.values.title)];
    const click = (element: HTMLElement): void => {
      if (!element.isConnected) throw new Error('要素が、作り直されています');
      fireEvent.click(element);
    };
    const isOn = (element: HTMLElement): boolean => element.getAttribute('aria-pressed') === 'true';

    /** 見た、図と欄の組 */
    const pairs = new Set<string>();
    const check = (at: number): void => {
      pairs.add([...figures, ...tabs].filter(isOn).map((each) => each.textContent).join('・'));
      const here = `${id} ${language} ${at}: ${[...tabs, ...figures].filter(isOn).map((each) => each.textContent).join('・')}`;
      expect(part('outcome'), here).toBe(t.veil.line + t.veil.reveal);
      expect(part('says'), here).toBe('');
      const drawn = read();
      expect(SECRETS.filter((name) => drawn.parts.has(name)), here).toEqual([]);
      expect(growth.getAttribute('aria-valuetext'), here).toBe(t.conditions.money(man(conditionsOf(id).growth)));
      expect(toShortage.getAttribute('aria-disabled'), here).not.toBe('true');
      expect(unexpected(id, language, drawn), here).toEqual(at === paid ? [PAID[language]] : []);
      // 「前」が足りる会社では、利益がいつまで同じかを言わない。言うと、「後」が足りるかどうかが分かる（P72、設計書 8.8）
      if (isBeforeEnough) expect([drawn.sentences.has(t.versus.noSplit.profit(true)), drawn.sentences.has(t.versus.noSplit.profit(false)), isOn(versus) && drawn.sentences.has(t.veil.noSplit.profit)], here).toEqual([false, false, isOn(versus) && isProfitSame]);
      // 「前」が不足する会社では、「前」の結末しか分からないので、v1.2.0 と同じ文のまま（UI-28）
      else expect([drawn.sentences.has(t.versus.noSplit.profit(true)), drawn.sentences.has(t.versus.noSplit.profit(false)), drawn.sentences.has(t.veil.noSplit.profit)], here).toEqual([isOn(versus) && isProfitSame, false, false]);
      if (isOn(limit)) expect(values.querySelector('.scroll-pane')!.textContent, here).toBe(t.veil.tab + t.veil.reveal);
      if (isOn(versus) && before !== null) expect(cells(), here).toEqual(before.map((cell) => [cell, t.veil.cell]));
    };
    for (let at = 0; at < end; at += 1) {
      check(at);
      // ほかの欄と、取引の流れは重いので、始まり・着く 1 つ手前・間の 12 件ごとに見る
      if (at === 0 || at === end - 1 || at % 12 === 0) {
        for (const figure of figures) {
          click(figure);
          for (const tab of tabs) {
            click(tab);
            check(at);
          }
        }
        click(versus);
      }
      click(step);
      places += 1;
    }
    expect(pairs.size, '2 つの図と、4 つの欄の組').toBe(8);
    expect([part('outcome'), isOff(t.controls.toShortage), count('[data-part="limit"]')]).toEqual([answers.line, !isShort(id), answers.hasMark ? 1 : 0]);
    if (before !== null) expect(cells()).toEqual(before.map((cell, row) => [cell, answers.cells[row]]));
    if (isProfitSame) expect([part('says') !== null, read().sentences.has(t.versus.noSplit.profit(!isBeforeEnough || isShort(id))), read().sentences.has(t.veil.noSplit.profit)]).toEqual([true, true, false]);
  }, 60_000);
  it('見た所は、2 つの言語とも 1,278 か所', () => {
    expect([places, IDS.reduce((sum, id) => sum + endOf(id), 0)]).toEqual([2556, 1278]);
  });
});

describe('伏せるのをやめる（UI-19、TST-07）', () => {
  const t = TEXTS.ja;
  const WAYS: readonly (readonly [name: string, go: (id: ExperimentId) => void, changed?: Partial<Conditions>])[] = [
    ['結末を見る', () => press(t.veil.reveal)],
    ['条件を変える', () => slide('初めの元手', 201 * MAN), { capital: 201 * MAN }],
    ['先も見せる', () => press(t.gap.ahead)],
    ['足りなくなる直前へ', () => press(t.controls.toShortage)],
    ['いまの条件を「前」にする', () => {
      choose(t.values.title, '比べる');
      press(t.versus.keep);
    }],
    ['進めて着く', (id) => {
      choose(t.controls.unit, '1 か月');
      press(t.controls.step, isShort(id) ? naive(conditionsOf(id)).shortages[0]!.month : 36);
    }],
  ];
  it.each(WAYS.flatMap(([name, go, changed = {}]) => IDS.map((id) => ({ name, id, go, changed }))))('$name: 出さなかったものが、全部出る。Reset・Step Back・元の値では、伏せない。ほかの実験を経ると、伏せる: $id', ({ id, go, changed }) => {
    begin(id);
    go(id);
    const now = { ...conditionsOf(id), ...changed };
    const answers = answersOf(now, 'ja');
    const isAllShown = (): void => {
      expect(part('outcome')).toBe(answers.line);
      expect([count('.is-veiled'), count('[data-part="limit"]'), document.body.textContent.includes(t.veil.cell)]).toEqual([0, answers.hasMark ? 1 : 0, false]);
    };
    isAllShown();
    choose(t.values.title, '結末と上限');
    expect([part('needed') === null, region(t.values.title).textContent.includes(answers.ending)]).toEqual([false, true]);
    choose(t.values.title, '比べる');
    if (comparing().getAttribute('aria-pressed') !== 'true') press(t.versus.keep);
    expect(cells().map(([, after]) => after)).toEqual(answers.cells);
    const developments = [now, createRun(conditionsOf(beforeOf(id) ?? id)).conditions].map(({ developmentMonths }) => developmentMonths);
    if (beforeOf(id) !== null && changed.capital === undefined && go !== WAYS[4]![1]) expect(part('crossing') === null).toBe(developments[0] === developments[1]);

    if (!isOff(t.controls.stepBack)) press(t.controls.stepBack);
    isAllShown();
    if (!isOff(t.controls.reset)) press(t.controls.reset);
    isAllShown();
    expect(linesAhead()).toBeGreaterThan(0); // 先の線は、まだ着いていない所だけに描くので、始まりで見る
    if (changed.capital !== undefined) {
      slide('初めの元手', 200 * MAN);
      expect([experiment(), part('outcome')]).toEqual([t.experiments[id], answersOf(conditionsOf(id), 'ja').line]);
    }
    reopenExperiment(id);
    expect([part('outcome'), count('[data-part="limit"]')]).toEqual([t.veil.line + t.veil.reveal, 0]);
  });

  it('「先も見せる」は、伏せている間は切れて見え、押すと入る。切ってあった人では、やめた後も切れたまま', () => {
    show();
    const isPressed = (): string | null => button('先も見せる').getAttribute('aria-pressed');
    expect([isPressed(), linesAhead()]).toEqual(['false', 0]);
    press('結末を見る');
    expect([isPressed(), linesAhead()]).toEqual(['true', 2]);
    press('先も見せる');
    openExperiment('loan-1');
    expect([isPressed(), linesAhead()]).toEqual(['false', 0]);
    press('結末を見る');
    expect([isPressed(), linesAhead(), count('.is-veiled')]).toEqual(['false', 0, 0]);
    openExperiment('flat-1');
    press('先も見せる'); // 切ってあった人でも、伏せている間に押すと、入る
    expect([isPressed(), linesAhead(), count('.is-veiled')]).toEqual(['true', 2, 0]);
    openExperiment('growing-1');
    expect(isPressed()).toBe('false');
    press('結末を見る');
    expect(isPressed()).toBe('true');
  });

  it('言語・図・欄・速さ・単位・「比べる」・案内・「眺める」では、やめない', () => {
    show();
    const isVeiled = (): boolean => count('.is-veiled') === 1;
    for (const operate of [() => press('English'), () => press('日本語'), () => choose('大きく見る図', '取引の流れ'), () => choose('値の欄', '結末と上限'), () => choose('1 秒に進む回数', '2'), () => choose('1 回に進むのは', '1 か月'), () => void fireEvent.click(comparing()), () => press('使い方'), pressEscape, () => press('⛶ 眺める')]) {
      act(operate);
      expect(isVeiled()).toBe(true);
    }
    expect(part('outcome')).toBe('結末は、まだ伏せてある。進めて確かめるか、結末を見る');
  });
});

describe('「足りなくなる直前へ」と、足りる結末の知らせ（P50）', () => {
  const T = TEXTS.ja;
  it.each(IDS)('止まっていても、動いていても、押せる。足りる会社では、止まって、移らずに、足りることを示す: %s', (id) => {
    show();
    for (const isMoving of [false, true]) {
      reopenExperiment(id);
      if (isMoving) {
        press('▶ Run');
        pass(1000);
      }
      const at = where();
      press('足りなくなる直前へ');
      expect([part('outcome'), count('[data-part="says"]')]).toEqual([answersOf(conditionsOf(id), 'ja').line, 1]);
      if (isShort(id)) {
        expect(part('says')).toBe('');
        press('Step ▶');
        expect(where()).toMatch(/で不足$/);
      } else {
        expect(part('says')).toBe(T.outcome.lead + answersOf(conditionsOf(id), 'ja').ending);
        expect([where(), isOff('足りなくなる直前へ')]).toEqual([at, true]);
        const now = [where(), clock()];
        pass(5000);
        expect([where(), clock()]).toEqual(now);
        press('Step ▶');
        expect(part('says')).toBe('');
      }
    }
  });

  it('36 か月の終わりに着いたときも知らせる。「結末を見る」・条件・「前」・「先も見せる」・共有 URL では、知らせない', () => {
    begin('advance-1');
    const { ending } = answersOf(conditionsOf('advance-1'), 'ja');
    expect(ending).toBe('36 か月、足りる。月末の現金の最少は 71（4 か月目）');
    choose('1 回に進むのは', '1 か月');
    press('Step ▶', 35);
    expect(part('says')).toBe('');
    press('Step ▶');
    expect(part('says')).toBe(T.outcome.lead + ending);
    press('English');
    expect(part('says')).toMatch(/^With these conditions .*71/);
    press('日本語');
    press('◀ Step Back');
    expect(part('says')).toBe('');
    press('Step ▶'); // もう出ている
    expect(part('says')).toBe('');
    choose('値の欄', '比べる');
    for (const operate of [() => press('結末を見る'), () => slide('前金', 40), () => press('先も見せる'), () => press('いまの条件を「前」にする'), () => goTo('v=1&now=200.100.0.80.2.0.0&at=0')]) {
      reopenExperiment('advance-1');
      operate();
      expect([count('.is-veiled'), part('says')]).toEqual([0, '']);
    }
  });
});

describe('「結末を見る」のフォーカス（UI-12・19、設計書 7.3）', () => {
  /** フォーカスが移った、そのときの、移り先の字。書き終えた後に見ると、早く移しすぎても分からない（3B-03） */
  const heard: string[] = [];
  const hear = ({ target }: FocusEvent): unknown => heard.push((target as HTMLElement).textContent);
  beforeEach(() => {
    heard.length = 0;
    document.addEventListener('focusin', hear);
  });
  afterEach(() => document.removeEventListener('focusin', hear));

  it('押すと消えるので、出てきた結末の文へ移す。フォーカスが無ければ、動かさない', () => {
    show();
    choose('値の欄', '結末と上限');
    for (const [panel, place] of [['操作', '[data-part="outcome"]'], ['値の欄', '.scroll-pane > div > div']] as const) {
      reopenExperiment('growing-1');
      focus(button('結末を見る', panel));
      heard.length = 0;
      press('結末を見る', 1, panel);
      const focused = document.activeElement!;
      expect([panel, heard]).toEqual([panel, [focused.textContent]]);
      expect([panel, focused === region(panel).querySelector(place), focused.getAttribute('tabindex'), focused.textContent.includes('3 か月目の原価の支払いで 12 足りない')]).toEqual([panel, true, '-1', true]);
      reopenExperiment('growing-1');
      focus(button('使い方'));
      press('結末を見る', 1, panel);
      expect(document.activeElement).toBe(button('使い方'));
    }
  });

  it('移すのは 1 度だけ。その後に進めても、条件を変えても、フォーカスを取らない', () => {
    show();
    choose('値の欄', '結末と上限');
    for (const panel of ['操作', '値の欄']) {
      reopenExperiment('growing-1');
      focus(button('結末を見る', panel));
      press('結末を見る', 1, panel);
      focus(button('Step ▶', '操作'));
      heard.length = 0;
      press('Step ▶', 1, '操作');
      slide('伸び（月）', 10 * MAN);
      expect([panel, where(), document.activeElement === button('Step ▶', '操作'), heard]).toEqual([panel, '始まり', true, []]);
    }
  });

  it('動いていて着いたときも、ボタンは消えるので、フォーカスがあれば、結末の文へ移す', () => {
    show();
    press('▶ Run');
    focus(button('結末を見る'));
    heard.length = 0;
    pass(20_000);
    const line = document.querySelector('[data-part="outcome"]')!;
    expect([where(), document.activeElement === line, heard]).toEqual(['3 か月目・原価の支払いで不足', true, [line.textContent]]);
    expect(line.textContent).toContain('3 か月目の原価の支払いで 12 足りない');
  });
});

describe('どちらで開いたか（UI-19、SHR-03、W14）', () => {
  it('何も書かれていない URL と、壊れた URL の代わりの「伸びる会社」は伏せる。共有 URL は、「伸びる会社」の始まりでも伏せない。# を消すと、伏せる', () => {
    showAt('v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=0');
    expect([experiment(), where(), count('.is-veiled'), part('outcome')]).toEqual(['伸びる会社', '始まり', 0, answersOf(conditionsOf('growing-1'), 'ja').line]);
    goTo('v=1&now=broken'); // 開いた後に壊れた URL へ替えても、画面はそのまま
    expect(count('.is-veiled')).toBe(0);
    goTo('');
    expect([experiment(), where(), count('.is-veiled')]).toEqual(['伸びる会社', '始まり', 1]);
    press('Step ▶');
    goTo('v=1&now=broken');
    expect([where(), count('.is-veiled')]).toEqual(['1 か月目・受注', 1]);
  });
  it('壊れた URL で開くと、伏せた「伸びる会社」と、知らせが出る。結末を見ても、知らせは消えない', () => {
    showAt('v=1&now=broken');
    expect([experiment(), count('.is-veiled'), count('[role="alert"]')]).toEqual(['伸びる会社', 1, 1]);
    press('結末を見る');
    expect([count('.is-veiled'), count('[role="alert"]')]).toEqual([0, 1]);
  });
});

describe('確かめる道具', () => {
  it('結末の文・額・読み上げの名前の、どれが漏れても、見つける', () => {
    begin('growing-1');
    expect(unexpected('growing-1', 'ja')).toEqual([]);
    const { ending, cells: [lowest] } = answersOf(conditionsOf('growing-1'), 'ja');
    for (const leak of [ending, lowest!, 'この会社は、3 か月目に止まる。現金が不足する。', TEXTS.ja.outcome.limit.limit('20', true)]) {
      const added = document.body.appendChild(document.createElement('p'));
      added.textContent = leak;
      expect(unexpected('growing-1', 'ja')).toEqual([leak]);
      added.textContent = '';
      added.setAttribute('aria-label', leak);
      expect(unexpected('growing-1', 'ja')).toEqual([leak]);
      added.remove();
    }
    expect(SECRETS.filter((name) => read().parts.has(name))).toEqual([]);
    press('結末を見る');
    choose('値の欄', '結末と上限');
    expect(SECRETS.filter((name) => read().parts.has(name))).toEqual(['limit', 'shortage', 'needed', 'ahead', 'before-ahead']);
    choose('値の欄', '比べる');
    openExperiment('long-1');
    press('結末を見る');
    expect(read().parts.has('crossing')).toBe(true);
    expect(CONDITION_RANGES.growth.max).toBe(50 * MAN);
  });
});
