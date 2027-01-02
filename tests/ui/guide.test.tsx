import { describe, expect, it } from 'vitest';
import { explain } from '../../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../../src/samples';
import { encodeShare } from '../../src/share/url';
import { FIRST_VIEW } from '../../src/share/view';
import { type Language, tellStory, TEXTS } from '../../src/text';
import { guideOf } from '../../src/ui/model/guide';
import { createPlayer, open } from '../../src/ui/model/player';
import { choose, comparing, experiment, goTo, part, pick, press, region, reopenExperiment, show, showAt, slide } from './page';

// 見どころを、画面で出す・消す（UI-18、TST-07、設計書 7.4）。文の中身は tests/guide.test.ts。欄に収まるかは、Chrome で見る

const STEP = 'Step ▶';
const BACK = '◀ Step Back';
const IDS = EXPERIMENTS.map(({ id }) => id);
const guide = (): string | null => part('guide');
/** 実験を選んだ直後に、出るはずの文 */
const textOf = (id: ExperimentId, language: Language = 'ja'): string => {
  const t = TEXTS[language].guide;
  return t.lead + t.looks[id](guideOf(open(createPlayer(), id))!.facts);
};
/** 実験を選んだ直後の、共有 URL の `#` の後ろ */
const urlOf = (id: ExperimentId): string => encodeShare({ ...open(createPlayer(), id), view: FIRST_VIEW });

describe('見どころを出す間（UI-18、AD-29）', () => {
  it.each(IDS)('選ぶ・Step Back・Reset・共有 URL の、どの道で始まりに着いても出る。1 つ進めると消える: %s', (id) => {
    show();
    reopenExperiment(id);
    expect(guide()).toBe(textOf(id));
    press(STEP);
    expect(guide()).toBeNull();
    press(BACK);
    expect(guide()).toBe(textOf(id));
    press(STEP, 2);
    press('Reset');
    expect(guide()).toBe(textOf(id));
    press('English');
    expect(guide()).toBe(textOf(id, 'en'));
    press('日本語');
    // 別の実験の途中から、共有 URL で始まりを開く。結末も出ている
    reopenExperiment(id === 'loan-1' ? 'flat-1' : 'loan-1');
    press(STEP, 3);
    goTo(urlOf(id));
    expect([guide(), document.querySelector('.is-veiled')]).toEqual([textOf(id), null]);
  });

  it('条件か、「前」か、「比べる」の入り切りが違えば消え、元に戻すと、また出る', () => {
    show();
    for (const [name, away, back] of [['伸び（月）', 29, 30], ['原価の割合', 79, 80], ['前金', 10, 0], ['開発', 2, 1]] as const) {
      slide(name, away * (name === '伸び（月）' ? 10_000 : 1));
      expect([name, guide()]).toEqual([name, null]);
      slide(name, back * (name === '伸び（月）' ? 10_000 : 1));
      expect([name, guide()]).toEqual([name, textOf('growing-1')]);
    }
    for (const [name, away, back] of [['入金', '翌月末', '翌々月末'], ['支払い', '翌月末', '当月末'], ['借入', 'あり', '無し']] as const) {
      choose(name, away);
      expect([name, guide()]).toEqual([name, null]);
      choose(name, back);
      expect([name, guide()]).toEqual([name, textOf('growing-1')]);
    }
    pick('遅れる代金', '6 か月目');
    expect(guide()).toBeNull();
    pick('遅れる代金', '無し');
    expect(guide()).toBe(textOf('growing-1'));
    comparing().click();
    press(STEP);
    press(BACK);
    expect(guide()).toBeNull();
    comparing().click();
    press(STEP);
    press(BACK);
    expect(guide()).toBe(textOf('growing-1'));
    choose('値の欄', '比べる');
    press('いまの条件を「前」にする');
    expect([experiment(), guide()]).toEqual(['伸びる会社', null]);
  });

  it('「前」が無い実験に、ほかの条件の「前」が残っていれば、出ない。共有 URL でも、画面の操作でも', () => {
    showAt('v=1&now=200.100.0.80.2.0.0&was=200.100.30.80.2.0.0&at=0');
    expect([experiment(), guide()]).toEqual(['横ばいの会社', null]);
    reopenExperiment('flat-1');
    expect(guide()).toBe(textOf('flat-1'));
    slide('原価の割合', 79);
    press(STEP);
    press('Reset');
    slide('原価の割合', 80); // 「前」は、原価 79% の会社
    expect([experiment(), guide()]).toEqual(['横ばいの会社', null]);
  });
});

describe('見どころの並び（UI-18）', () => {
  it.each(IDS)('題と「利益／現金」のすぐ下に、見どころ・始まりの文・仕訳の順で、1 列に並ぶ。進めると、2 列に戻る: %s', (id) => {
    show();
    reopenExperiment(id);
    const told = region('解説').querySelector('.told')!;
    expect([...told.children].map(({ className }) => className)).toEqual(['told-head', 'told-first', 'told-body', 'entry']);
    expect([...told.querySelectorAll('.told-first > p')].map((each) => each.getAttribute('data-part'))).toEqual(['guide', 'paragraph']);
    // いままでの始まりの文は、そのまま、いままでの順で続く
    const { run, before } = open(createPlayer(), id).session;
    expect([...told.querySelectorAll('[data-part="paragraph"]')].map((each) => each.textContent)).toEqual(tellStory(explain(run, 0, before), TEXTS.ja).paragraphs);
    expect([told.classList.contains('is-guided'), told.querySelector('.entry table') !== null]).toEqual([true, true]);
    press(STEP);
    expect(region('解説').querySelector('.is-guided, [data-part="guide"]')).toBeNull();
  });
});
