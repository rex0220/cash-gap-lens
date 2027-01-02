import { cleanup, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type Conditions, createRun, type Kind } from '../../src/engine';
import { EXPERIMENTS } from '../../src/samples';
import { type Language, LANGUAGES, TEXTS } from '../../src/text';
import { company, MAN } from '../helpers';
import { LATE_FIRST, LATE_SIXTH, positionOf } from '../stories';
import { button, choiceIn, equation, experiment, focus, isOff, openExperiment, part, pick, picked, picker, pickerOrNull, press, region, reopenExperiment, show, slide, table, where, whyOf } from './page';
import { showAt } from './panels';

// 代金が 1 件だけ遅れて入る会社の、条件の欄・取引の流れ・解説・値の欄・「比べる」（UI-23〜28、CMP-06、STP-05、設計書 8.8・8.9）。
// 図と解説は、状態を直に渡す。文の中身は story-late.test.ts、図の形は flow-late.test.ts

const FLAT = company();
const FLOW: Readonly<Record<Language, string>> = { ja: '取引の流れ', en: 'Flow of deals' };
const STORY: Readonly<Record<Language, string>> = { ja: '解説', en: 'What happened' };
const note = (): string => document.querySelector('.figure-note')!.textContent;
const nameOf = (language: Language = 'ja'): string => within(region(FLOW[language])).getByRole('img').getAttribute('aria-label')!;
const rows = (language: Language = 'ja'): readonly string[] => [...region(FLOW[language]).querySelectorAll('[data-part="row"]')].map((row) => row.getAttribute('aria-label')!);
const story = (language: Language = 'ja'): HTMLElement => region(STORY[language]);
const title = (): string => within(story()).getByRole('heading', { level: 3 }).textContent;
/** 条件の会社の、ある月の、ある取引の所を描く。図は、取引の流れを大きく見る */
const showOn = (conditions: Conditions, month: number, kind: Kind, scene: Parameters<typeof showAt>[2] = {}): void => showAt(conditions, positionOf(createRun(conditions), month, kind), { figure: 'flow', ...scene });

describe('条件の欄（UI-23、STP-05、設計書 8.8）', () => {
  const [DEAL, MONTHS] = ['遅れる代金', '遅れの月数'];
  const choices = (name: string): readonly string[] => [...picker(name).options].map(({ textContent }) => textContent);

  it('2 つの選ぶ欄を、名前で選べる。「入金」のすぐ次にあり、遅れる代金は 1〜12 か月目、月数は 1〜3 か月', () => {
    show();
    expect([choices(DEAL), picked(DEAL)]).toEqual([['無し', ...Array.from({ length: 12 }, (_, i) => `${i + 1} か月目`)], '無し']);
    pick(DEAL, '1 か月目');
    expect([choices(MONTHS), picked(MONTHS)]).toEqual([['1 か月', '2 か月', '3 か月'], '1 か月']);
    const groups = [...document.querySelectorAll('.conditions [role="group"], .conditions select')].map((each) => each.getAttribute('aria-label'));
    expect(groups).toEqual(['入金', DEAL, MONTHS, '支払い', '借入']);
    press('English');
    expect(['Late receipt', 'Months late'].map(picked)).toEqual(['Month 1', '1 mo.']);
  });

  it('遅れる代金が「無し」の間は、月数を選べず、わけが出る。キーボードの位置は置ける', () => {
    show();
    expect([pickerOrNull(MONTHS), button(MONTHS).firstChild!.textContent, isOff(MONTHS), whyOf(MONTHS)]).toEqual([null, '—', true, '遅れる代金を選ぶと、決められる。']);
    focus(button(MONTHS));
    expect(document.activeElement).toBe(button(MONTHS));
    fireEvent.click(button(MONTHS));
    expect([experiment(), picked(DEAL)]).toEqual(['伸びる会社', '無し']);
    press('English');
    expect(whyOf('Months late')).toBe('Choose a late receipt first.');
  });

  it('代金と月数を選ぶと、始まりから動かし直す。違う条件は 1 つ。同じ値の実験があれば、その名前になる', () => {
    show();
    openExperiment('delay-first-1');
    press('Step ▶', 3);
    pick(DEAL, '6 か月目');
    expect([where(), experiment(), part('differences')]).toEqual(['始まり', '6 か月目の代金の遅れ', '点線は「前」。「前」と違う条件は、遅れる代金 無し → 6 か月目（1 か月遅れ）。']);
    pick(MONTHS, '3 か月');
    expect([experiment(), part('differences')]).toEqual(['自分で決めた条件', '点線は「前」。「前」と違う条件は、遅れる代金 無し → 6 か月目（3 か月遅れ）。']);
  });

  it('続けて変えて元の値に戻すと、元の所に戻る。「無し」から選び直すと、消す前の月数に戻る。ほかの条件をはさむと、区切れる', () => {
    show();
    openExperiment('delay-sixth-1');
    press('Step ▶', 3);
    const before = where();
    pick(MONTHS, '2 か月');
    pick(DEAL, '無し');
    pick(DEAL, '3 か月目');
    expect([where(), picked(MONTHS)]).toEqual(['始まり', '2 か月']);
    pick(DEAL, '6 か月目');
    pick(MONTHS, '1 か月');
    expect([where(), experiment()]).toEqual([before, '6 か月目の代金の遅れ']);
    pick(MONTHS, '2 か月');
    slide('前金', 10);
    slide('前金', 0);
    pick(MONTHS, '1 か月');
    expect(where()).toBe('始まり');
  });

  it('実験を選び直すと、欄もその実験の値になる', () => {
    show();
    for (const { id, conditions: { delay } } of EXPERIMENTS) {
      reopenExperiment(id);
      expect([id, picked(DEAL), pickerOrNull(MONTHS) && picked(MONTHS)]).toEqual([id, delay === null ? '無し' : `${delay.deal} か月目`, delay && `${delay.months} か月`]);
    }
  });
});

describe('遅れの無い会社の画面（UI-28）', () => {
  it.each(['ja', 'en'] as const)('%s: 遅れの言葉は、条件の欄と、実験の選び方のほかに出ない', (language) => {
    const t = TEXTS[language];
    const WORD = { ja: /遅れ/, en: /\blate\b|\boverdue\b|later than planned/i }[language];
    const said = (): readonly string[] => {
      const page = document.body.cloneNode(true) as HTMLElement;
      for (const each of page.querySelectorAll('.conditions, header select')) each.remove();
      return page.innerHTML.split(/[<>]/).filter((each) => WORD.test(each));
    };
    show();
    press(LANGUAGES[language]);
    // 役割から探すのは重いので、一度だけ探す。描き直しても、同じ要素のまま
    const figures = [t.flow.title, t.gap.title].map((name) => choiceIn(t.chooseFigure, name));
    const tabs = Object.values(t.values.tabs).map((name) => choiceIn(t.values.title, name));
    const step = button(t.controls.step);
    let count = 0;
    for (const { id, conditions } of EXPERIMENTS) {
      if (conditions.delay !== null) continue;
      reopenExperiment(id);
      for (let at = 0; at < 9; at += 1) {
        for (const figure of at % 4 === 0 ? figures : []) for (const tab of tabs) {
          fireEvent.click(figure);
          fireEvent.click(tab);
          expect([figure.isConnected, tab.getAttribute('aria-pressed'), said()], `${id} ${at} ${figure.textContent} ${tab.textContent}`).toEqual([true, 'true', []]);
          count += 1;
        }
        fireEvent.click(step);
      }
    }
    expect(count).toBe(9 * 3 * 8);
    // 遅れのある会社では、見つかる
    openExperiment('delay-first-1');
    press(t.controls.step, 9);
    expect(said().length).toBeGreaterThan(0);
  }, 30_000);
});

describe('取引の流れ（UI-25、P57・P66、設計書 8.8）', () => {
  it('予定の線は、遅れる代金の行に 1 本だけ。棒と丸の後に描くので、隠れない。地の色の縁取りの上に、白い線を引く', () => {
    showOn(LATE_FIRST, 3, 'late');
    const [line, ...others] = document.querySelectorAll('[data-part="due"]');
    expect(others).toEqual([]);
    const row = line!.parentElement!;
    expect(row.getAttribute('data-deal')).toBe('1');
    const parts = [...row.children].map((each) => each.getAttribute('data-part'));
    expect(parts.slice(-3)).toEqual(['bar-receivable', 'bar-payable', 'due']);
    expect([...line!.children].map((path) => [path.getAttribute('class'), path.getAttribute('stroke-width')])).toEqual([['stroke-panel', '4'], ['stroke-ink', '2']]);
    expect([...row.querySelectorAll('[data-part="amount"]')].map((each) => each.textContent)).toEqual(['+100 遅れ', '−80']);
  });

  it('図の下の説明: 予定の月と入る月を、違う条件と、図の読み方より先に書く。取引先への影響の文（EXP-01）があれば、そのすぐ次', () => {
    showOn(LATE_SIXTH, 3, 'deliver', { before: FLAT });
    expect(note().startsWith('白い縦の線は、6 か月目の代金の予定（8 か月目の月末）。入るのは 9 か月目。「前」と違う条件は、遅れる代金 無し → 6 か月目（1 か月遅れ）。上の段は')).toBe(true);
    cleanup();
    showOn(company({ developmentMonths: 4, paymentLag: 1, delay: { deal: 3, months: 3 } }), 2, 'order', { language: 'en' });
    expect(note().startsWith(`${TEXTS.en.gap.moved}White vertical line: the month 3 money is due (end of month 8). It comes in month 11. Upper bar:`)).toBe(true);
  });

  it('説明が出るのは、遅れのある会社の、取引の流れだけ。すき間の図は変えない（UI-27）', () => {
    showOn(LATE_FIRST, 3, 'late', { figure: 'gap' });
    expect([part('late-note'), note().includes('遅れ')]).toEqual([null, false]);
    expect(within(region('すき間の図')).getByRole('img').getAttribute('aria-label')).toBe(TEXTS.ja.gap.name('260', '40', '220', null, false));
    cleanup();
    showOn(FLAT, 3, 'receive');
    expect([part('late-note'), part('due'), /遅れ/.test(document.body.innerHTML)]).toEqual([null, null, false]);
  });

  it('図の読み上げの名前: 納品してから代金が入るまで、終わりに、額と、予定の月と、入る月を足す', () => {
    // 予定の月より前から足すので、「入金の遅れ」（予定の月の終わりになってからの言葉。overdue も同じ）とは言わない（P74）
    const late = { ja: '。遅れる代金: 1 か月目の 100 万円。予定は 3 か月目、入るのは 4 か月目', en: '. Late receipt: 100 for month 1, due in month 3, comes in month 4' };
    const points: readonly (readonly [month: number, kind: Kind])[] = [[1, 'order'], [1, 'deliver'], [3, 'late'], [4, 'deliver'], [4, 'receive-late']];
    for (const language of ['ja', 'en'] as const) {
      const said = points.map(([month, kind]) => {
        showOn(LATE_FIRST, month, kind, { language });
        const name = nameOf(language);
        cleanup();
        return [name.endsWith(late[language]), /遅れ|late|due/i.test(name), /入金の遅れ|overdue/i.test(name)];
      });
      expect(said, language).toEqual([[false, false, false], [true, true, false], [true, true, false], [true, true, false], [false, false, false]]);
    }
    showOn(company({ developmentMonths: 2, advanceRate: 30, delay: { deal: 1, months: 3 } }), 4, 'late', { language: 'en' });
    expect(nameOf('en')).toBe('Flow of deals (unit: ¥10,000). Sales not yet paid for: 3, 210 in total. Costs not yet paid: 2, 80 in total. Orders in progress: 1, costs so far 40. Late receipt: 70 for month 1, due in month 4, comes in month 7');
  });

  it('行の読み上げの名前にも、予定の月と、入る月を書く。ほかの注文には書かない', () => {
    showOn(LATE_FIRST, 2, 'deliver');
    expect(rows()).toEqual(['1 か月目の注文 100 万円。代金の予定は 3 か月目、入るのは 4 か月目。納品の直後へ', '2 か月目の注文 100 万円。納品の直後へ']);
    cleanup();
    showOn(company({ developmentMonths: 2, delay: { deal: 2, months: 2 } }), 2, 'deliver', { language: 'en' });
    expect(rows('en')).toEqual(['Order of month 1, 100. Monthly costs: 40; 40. To just after its delivery', 'Order of month 2, 100. Monthly costs: 40; 40. The money is due in month 5 and comes in month 7. Not delivered yet. To where the order came in']);
  });

  it('「遅れ」の字が入らない大きさでも、線と、図の下の説明と、図の名前で分かる（P66）', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 247, height: 173 } as DOMRect);
    showOn(company({ capital: 1000 * MAN, developmentMonths: 6, delay: { deal: 3, months: 3 } }), 10, 'late');
    expect(region(FLOW.ja).querySelectorAll('[data-part="amount"]').length).toBe(0);
    expect([document.querySelectorAll('[data-part="due"]').length, part('late-note'), nameOf().endsWith('。遅れる代金: 3 か月目の 100 万円。予定は 10 か月目、入るのは 13 か月目')]).toEqual([1, '白い縦の線は、3 か月目の代金の予定（10 か月目の月末）。入るのは 13 か月目。', true]);
  });
});

describe('解説の欄（UI-24・26、設計書 8.8・8.9）', () => {
  /** 不足のときのボタン */
  const goOn = (language?: Language): readonly string[] => within(story(language).querySelector<HTMLElement>('.entry')!).getAllByRole('button').map((each) => each.textContent);

  it('入金の遅れでは、利益も現金も動かず、仕訳も無い。遅れた入金には、ふつうの入金と同じ仕訳がある', () => {
    showOn(LATE_FIRST, 3, 'late');
    expect([title(), part('moved'), story().textContent.includes(TEXTS.ja.story.noEntry)]).toEqual(['3 か月目・1 か月目の代金が入らない。利益も現金も動かない', '利益 動かない現金 動かない', true]);
    cleanup();
    showOn(LATE_FIRST, 4, 'receive-late');
    expect([title(), part('moved')]).toEqual(['4 か月目・1 か月目の代金が入った。現金だけが増えた', '利益 動かない現金 +100']);
    expect(within(story()).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent).join(' '))).toEqual(['借方（左） 現金 100', '貸方（右） 売掛金 100']);
  });

  it('不足のボタン: 予定の月を過ぎた注文だけに「遅れ」を添える。数と順は変えない。押すと、その納品の直後へ移る', () => {
    showOn(LATE_FIRST, 3, 'shortage');
    expect(goOn()).toEqual(['40 を元手に足して続ける', '1 か月目の納品（100、遅れ）へ', '2 か月目の納品（100）へ', '3 か月目の納品（100）へ']);
    press('1 か月目の納品（100、遅れ）へ');
    expect(title()).toBe('1 か月目・納品した。利益だけが増えた');
    cleanup();
    showOn(LATE_FIRST, 3, 'shortage', { language: 'en' });
    expect(goOn('en')).toEqual(['Add 40 as capital and go on', 'To the month 1 delivery (100, overdue)', 'To the month 2 delivery (100)', 'To the month 3 delivery (100)']);
  });

  it('開発が 2 か月以上の会社でも、同じ。作りかけの注文には添えない。予定の月の前の不足では、どれにも添えない', () => {
    const conditions = company({ developmentMonths: 3, delay: { deal: 1, months: 1 } });
    const run = createRun(conditions);
    expect(run.records[run.firstShortage!]!.month).toBe(4);
    showAt(conditions, run.firstShortage!);
    expect(goOn().filter((name) => name.includes('遅れ'))).toEqual([]);
    cleanup();
    showOn(conditions, 5, 'shortage');
    expect(goOn()).toEqual([expect.stringMatching(/を元手に足して続ける$/), '1 か月目（100、遅れ）', '2 か月目（100）', '3 か月目（100）', '4 か月目（53.32）', '5 か月目（26.66）']);
    cleanup();
    showOn(conditions, 5, 'shortage', { language: 'en' });
    expect(goOn('en').slice(1, 3)).toEqual(['Month 1 (100, overdue)', 'Month 2 (100)']);
  });

  it('足りた月は、払った額のすぐ次に、まだ入っていない代金と、支払えたわけを書く（P62）', () => {
    showOn(LATE_SIXTH, 8, 'pay-cost');
    const [first, second] = [...story().querySelectorAll('[data-part="paragraph"]')].map((each) => each.textContent);
    expect([first, second]).toEqual(['8 か月目の売上 100 の原価 80 万円を払った。', expect.stringMatching(/^6 か月目の代金 100 は、まだ入っていない。それでも、手元にあった現金で支払えた。/)]);
  });
});

describe('値の欄・式の欄・「比べる」（UI-27、CMP-04・06、設計書 8.6・8.8）', () => {
  it('遅れている代金は、売掛金の中にある。「前」との違いは、遅れる代金が 1 つ。表に行は増えない', () => {
    showOn(LATE_FIRST, 3, 'late', { before: FLAT });
    expect(equation()).toMatchObject({ 現金: '40', 売掛金: '300' });
    const compared = table(/^「前」と「後」の/);
    expect([compared['現金'], compared['利益の累計'], compared['売掛金'], Object.keys(compared)]).toEqual(['140 40 −100', '60 60 0', '200 300 +100', ['万円', '現金', '利益の累計', '売掛金', '最少の現金', '伸びの上限']]);
    expect(note()).not.toContain('2 つ以上');
    expect(story().textContent).toContain('「前」には、ここで代金 100 が入った。「後」は、まだ入っていない。利益は、ずっと同じ。');
  });

  it('「前」だけが遅れる組でも、分かれ目へ移れる。文は、逆になる', () => {
    showAt(FLAT, 0, { before: LATE_FIRST });
    expect([part('to-split-cash'), part('crossing')]).toEqual(['現金の分かれ目へ3 か月目の入金（前 40、後 140）', null]);
    press('現金の分かれ目へ');
    expect(title()).toBe('3 か月目・1 か月目の代金が入った。現金だけが増えた');
    expect(story().textContent).toContain('「後」には、ここで代金 100 が入った。「前」は、まだ入っていない。');
  });

  it('履歴には「入金の遅れ」と「遅れた入金」が、額と一緒に並ぶ。現金は、入った所で増える', () => {
    showOn(LATE_FIRST, 4, 'receive-late', { tab: 'history' });
    const listed = within(region('値の欄')).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent).join(' '));
    expect(listed.filter((row) => row.includes('遅れ'))).toEqual(['3 か月目 入金の遅れ 100 40 60', '4 か月目 遅れた入金 100 100 80']);
  });
});
