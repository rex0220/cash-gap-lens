import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useReducer, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { type Conditions, createRun, openSession, type Session } from '../../src/engine';
import { EXPERIMENTS } from '../../src/samples';
import { FIRST_VIEW, TABS, type View } from '../../src/share/view';
import { type Language, TEXTS } from '../../src/text';
import { createPlayer, type Player } from '../../src/ui/model/player';
import { EquationPanel } from '../../src/ui/panels/EquationPanel';
import { FigurePanel, MiniFigure } from '../../src/ui/panels/FigurePanel';
import { OutcomeLine } from '../../src/ui/panels/OutcomeLine';
import { StoryPanel } from '../../src/ui/panels/StoryPanel';
import { ValuesPanel } from '../../src/ui/panels/ValuesPanel';
import { company, MAN } from '../helpers';
import { choose, clock, comparing, drawn, equation, figure, focus, hintsIn, isOff, openExperiment, part, pass, press, region, show, table, where } from './page';

// 開発が長い会社の、2 つの図・式の欄・表・「比べる」・解説（UI-02・04・14・15・16、STP-04、EXP-05、CMP-06、設計書 6.8・6.9）。
// どの条件の、どの所も描けるように、状態を直に渡す。画面で選んで動かすところは、いちばん下。解説の文の中身は story-long.test.ts

const [FLAT, LONG] = [company(), company({ developmentMonths: 4 })];
const TAB = '値の欄';
const NAME = /^「前」と「後」の/;

function Panels({ first, figure, tab, language }: { readonly first: Player; readonly figure: View['figure']; readonly tab: View['tab']; readonly language: Language }) {
  const [player, act] = useReducer((now: Player, operate: (player: Player) => Player) => operate(now), first);
  const [view, setView] = useState<View>({ ...FIRST_VIEW, figure, tab });
  const step = useRef<HTMLButtonElement>(null);
  const props = { player, act, view, onView: (change: Partial<View>) => setView((now) => ({ ...now, ...change })), text: TEXTS[language] };
  return (
    <>
      <FigurePanel {...props} />
      <MiniFigure {...props} />
      <ValuesPanel {...props} />
      <EquationPanel player={player} text={TEXTS[language]} />
      <StoryPanel stepButton={step} player={player} act={act} text={TEXTS[language]} />
      <button ref={step}>Step</button>
    </>
  );
}
interface Scene {
  readonly before?: Conditions;
  readonly isComparing?: boolean;
  readonly figure?: View['figure'];
  readonly tab?: View['tab'];
  readonly language?: Language;
}
/** 共有 URL で開いたときと同じに、結末を伏せない */
const playerOf = (session: Session, isComparing = false): Player => createPlayer({ session, isComparing, view: FIRST_VIEW, unit: 'transaction', isVeiled: false });
/** 状態を直に渡して描く。「前」があれば、比べる */
function showAt(after: Conditions, position: number, { before, isComparing = before !== undefined, figure = 'gap', tab = 'versus', language = 'ja' }: Scene = {}): void {
  const session = openSession(after, before ?? null, { position, reached: position });
  render(<Panels first={playerOf(session, isComparing)} figure={figure} tab={tab} language={language} />);
}
/** 図の、作りかけの塗りの形。塗っていなければ空 */
const work = (): string => drawn('workInProgress').flatMap((each) => [...each.querySelectorAll('path')].map((path) => path.getAttribute('d'))).join('');
/** 画面のどこかに、作りかけ（仕掛品）が出ているか。読み上げの名前も見る */
const isWorkShown = (): boolean => work() !== '' || /作りかけ|仕掛品|納品前の原価/.test(document.body.innerHTML);
const note = (): string => document.querySelector('.figure-note')!.textContent;

describe('「開発が長い会社」の不足の所（UI-02・14、EXP-05）', () => {
  it('式の欄: 売掛金の次に「作りかけ」。符号は −、比べていれば「前」の額、比べていなければ短い説明', () => {
    showAt(LONG, 17, { before: FLAT });
    expect(equation()).toEqual({ 現金: '0', 元手: '200', 利益の累計: '40', 売掛金: '200', 作りかけ: '120', 買掛金: '80', 前受金: '0', 借入金: '0' });
    expect(Object.keys(equation())).toEqual(['現金', '元手', '利益の累計', '売掛金', '作りかけ', '買掛金', '前受金', '借入金']);
    expect([...region('式の欄').querySelectorAll('.term')].map((term) => term.querySelector('dd')!.textContent)).toEqual(['0', '＝200', '＋40', '−200', '−120', '＋80', '＋0', '＋0']);
    const term = document.querySelector('[data-term="workInProgress"]')!.parentElement!;
    expect([term.title, term.querySelector('[data-part="before"]')!.textContent, term.querySelector('.sr-only')!.textContent]).toEqual(['納品前の原価', '前 0', '納品前の原価']);
    fireEvent.click(comparing());
    expect(document.querySelector('[data-term="workInProgress"]')!.parentElement!.querySelector('[data-part="hint"]')!.textContent).toBe('納品前の原価');
  });

  it('式の欄: 「前」の額は、同じ項目どうしで並ぶ', () => {
    showAt(FLAT, 17, { before: LONG });
    const terms = [...region('式の欄').querySelectorAll('.term')].map((term) => `${term.querySelector('dt span')!.textContent} ${term.querySelector('[data-part="before"]')!.textContent}`);
    expect(terms).toEqual(['現金 前 0', '元手 前 200', '利益の累計 前 40', '売掛金 前 200', '作りかけ 前 120', '買掛金 前 80', '前受金 前 0', '借入金 前 0']);
  });

  it('図: 作りかけの塗りが、売掛金の下にある。色と模様は、式の欄の見本と同じ', () => {
    showAt(LONG, 17, { before: FLAT });
    expect(work()).not.toBe('');
    expect(drawn('workInProgress')[0]!.querySelector('path')!.getAttribute('fill')).toBe('url(#fill-workInProgress)');
    expect(document.querySelector('[data-term="workInProgress"] rect')!.getAttribute('fill')).toBe('url(#fill-workInProgress)');
  });

  it('3 つの表: 貸借対照表の売掛金の次に「仕掛品（作りかけ）」。短い説明も付く', () => {
    showAt(LONG, 17, { tab: 'tables' });
    expect(Object.entries(table(/^貸借対照表/)).slice(0, 5)).toEqual([['持っているもの', '万円'], ['現金', '0'], ['売掛金', '200'], ['仕掛品（作りかけ）', '120'], ['合計', '320']]);
    expect(hintsIn(/^貸借対照表/)['仕掛品（作りかけ）']).toBe('納品前の原価');
  });

  it('「比べる」: 作りかけの行、入れ替わりの 1 行、違う条件', () => {
    showAt(LONG, 17, { before: FLAT });
    expect(Object.entries(table(NAME))).toEqual([['万円', '前 後 差'], ['現金', '180 0 −180'], ['利益の累計', '100 40 −60'], ['売掛金', '200 200 0'], ['作りかけ', '0 120 +120'], ['最少の現金', '40 80 足りない '], ['伸びの上限', '20 0 でも不足する ']]);
    expect(part('crossing')).toBe('月末の現金は、初めは「後」が多く、4 か月目に逆になる（前 80、後 0）。');
    expect(note()).toContain('「前」と違う条件は、開発 1 か月 → 4 か月。0 より下は');
    // 表より上に置く。下では、低い窓で、送らないと読めない
    expect(document.querySelector('[data-part="crossing"] ~ table')).not.toBeNull();
  });

  it('入れ替わりの 1 行は、始まりでも出る。比べるのを切ると消える', () => {
    showAt(LONG, 0, { before: FLAT });
    expect(part('crossing')).toContain('4 か月目に逆になる');
    fireEvent.click(comparing());
    expect(part('crossing')).toBeNull();
  });

  it('英語でも同じ。違う条件の終わりの点が、2 つ続かない', () => {
    showAt(LONG, 17, { before: FLAT, language: 'en' });
    expect(note()).toContain('Different from “before”: Project 1 mo. → 4 mo. Below 0 is');
    expect(part('crossing')).toBe('At month end, “after” has more cash at first, but it is the other way round in month 4 (before 80, after 0).');
    expect(equation('Equation')['Work in progress']).toBe('120');
  });

  it('終わりの条件が開発でなければ、点を付ける。支払いを待ってもらい、代金が当月末に入る会社でも、作りかけのすき間があると書く（6.9）', () => {
    const loan = { amount: 100 * MAN, borrowMonth: 3, repayMonth: 12 };
    showAt(company({ developmentMonths: 2, receiptLag: 0, paymentLag: 1, loan }), 5, { before: company({ receiptLag: 0, paymentLag: 1 }), language: 'en' });
    expect(note()).toContain('Project 1 mo. → 2 mo., Loan None → 100 (borrowed in month 3, repaid in month 12). With two or more differences');
    expect(note().startsWith(TEXTS.en.gap.moved)).toBe(true);
  });
});

describe('図の下の、重ねて塗ることの 1 文（UI-02、設計書の P39）', () => {
  it('いまの会社の開発が 2 か月以上のときだけ、説明の終わりに書く。「前」だけが長いときは、作りかけを塗らないので、書かない', () => {
    const said = '現金の線より下では、売掛金と作りかけの上に、買掛金などを重ねて塗る。';
    showAt(LONG, 17);
    expect(note().endsWith(`実際に支払えない所には ✕ が付く。${said}`)).toBe(true);
    cleanup();
    showAt(FLAT, 17, { before: LONG });
    expect(note()).not.toContain('重ねて塗る');
    cleanup();
    showAt(LONG, 17, { language: 'en' });
    expect(note()).toMatch(/really cannot be made\. Below the cash line, accounts payable and the like are drawn over accounts receivable and work in progress\.$/);
  });
});

describe('取引の流れ（UI-15、設計書 6.8）', () => {
  const FLOW = { ja: '取引の流れ', en: 'Flow of deals' };
  const rowsIn = (name: string): string[] => [...region(name).querySelectorAll('[data-part="row"]')].map((row) => row.getAttribute('aria-label')!);
  const nameOf = (name: string): string => region(name).querySelector('[role="img"]')!.getAttribute('aria-label')!;

  it('読み上げの名前に、作りかけの注文の数と、そこまでの原価を足す。支払いを待つ注文は、月ごとの分でなく、注文で数える', () => {
    showAt(LONG, 17, { figure: 'flow' });
    expect(nameOf(FLOW.ja)).toBe('取引の流れ。まだ入金されていない売上 2 件、200 万円。まだ払っていない原価 4 件、80 万円。作りかけの注文 3 件、そこまでの原価 120 万円');
    cleanup();
    showAt(company({ developmentMonths: 2, paymentLag: 1 }), 5, { figure: 'flow', language: 'en' });
    // 2 か月目の納品の後: 1 か月目の注文は 2 か月ぶん、2 か月目の注文は 1 か月ぶんの原価を、まだ払っていない
    expect(nameOf(FLOW.en)).toBe('Flow of deals (unit: ¥10,000). Sales not yet paid for: 1, 100 in total. Costs not yet paid: 2, 120 in total. Orders in progress: 1, costs so far 40');
  });

  it('行を押すと、納品まで進んだ注文は納品の直後へ、まだの注文は受けた所へ移る。名前に、月ごとの原価と、移り先を書く（STP-04）', () => {
    showAt(LONG, 17, { figure: 'flow' });
    expect(rowsIn(FLOW.ja)).toEqual([
      '1 か月目の注文 100 万円。月ごとの原価は 20、20、20、20 万円。納品の直後へ',
      '2 か月目の注文 100 万円。月ごとの原価は 20、20、20、20 万円。納品の直後へ',
      ...[3, 4, 5].map((month) => `${month} か月目の注文 100 万円。月ごとの原価は 20、20、20、20 万円。まだ納品していない。注文を受けた所へ`),
    ]);
    const name = rowsIn(FLOW.ja)[2]!;
    focus(screen.getByRole('button', { name }));
    press(name);
    // 3 か月目の注文を受けた直後。現金は 200 − 20 − 40、作りかけは、1 か月目の注文に 40、2 か月目の注文に 20
    expect([equation()['現金'], equation()['作りかけ'], rowsIn(FLOW.ja).length, document.activeElement!.getAttribute('aria-label')]).toEqual(['140', '60', 3, name]);
    // 一度着いた納品へは、戻った後も移れる。いまの所では、まだ納品していない。名前も、図の下の説明も、そのとおりに書く（2D-02）
    expect([rowsIn(FLOW.ja)[0], equation()['売掛金'], note().includes('一度でも納品まで進んだ注文は、納品の直後へ、まだなら、注文を受けた所へ移る')]).toEqual(['1 か月目の注文 100 万円。月ごとの原価は 20、20、20、20 万円。納品の直後へ', '0', true]);
    press(rowsIn(FLOW.ja)[0]!);
    expect([equation()['売掛金'], equation()['利益の累計'], rowsIn(FLOW.ja).length]).toEqual(['100（+100）', '20（+20）', 4]);
  });

  it('小さい図にも、同じ行とボタンがある。英語でも同じ', () => {
    showAt(LONG, 17, { language: 'en' });
    expect(rowsIn(FLOW.en).slice(1, 3)).toEqual(['Order of month 2, 100. Monthly costs: 20; 20; 20; 20. To just after its delivery', 'Order of month 3, 100. Monthly costs: 20; 20; 20; 20. Not delivered yet. To where the order came in']);
  });

  it('作りかけ・売掛金・買掛金の棒は、すき間の図と同じ色と模様。作りかけの棒の中に、そこまでの原価を書く（UI-15）', () => {
    showAt(LONG, 17, { figure: 'flow' });
    const deal = region(FLOW.ja).querySelector('[data-deal="3"]')!;
    const fills = (key: string): (string | null)[] => [...deal.querySelectorAll(`[data-part="bar-${key}"] [data-part="filled"]`)].map((each) => each.getAttribute('fill'));
    expect([fills('workInProgress'), fills('receivable'), fills('payable')]).toEqual([['url(#fill-workInProgress)'], [], Array(3).fill('url(#fill-payable)')]);
    expect([deal.querySelector('[data-part="work"]')!.textContent, [...deal.querySelectorAll('[data-part="cost"]')].map((each) => each.textContent), [...deal.querySelectorAll('[data-part="amount"]')].map((each) => each.textContent)]).toEqual(['作りかけ 60', ['20', '20', '20', '20'], ['+100', '−80']]);
  });

  it('図の下の説明: 2 か月以上なら、作りかけの間・まだ払っていない間・丸・右の端の額・行の移り先を書く。前金の丸は、受けた所の丸', () => {
    const { ja, en } = TEXTS;
    showAt(company({ developmentMonths: 4, advanceRate: 30 }), 17, { figure: 'flow' });
    expect(note()).toBe(ja.flow.long.note + ja.flow.long.advance);
    for (const said of ['作りかけの間と、代金が入るまで', 'まだ払っていない原価がある間', '白い丸は済んだもの、白抜きはまだのもの', '原価の全部', '一度でも納品まで進んだ注文は、納品の直後へ、まだなら、注文を受けた所へ移る', '注文を受けた所の丸は、前金']) expect(note()).toContain(said);
    expect(note()).not.toContain('納品の前の丸');
    cleanup();
    showAt(company({ developmentMonths: 4, advanceRate: 30, paymentLag: 1 }), 17, { figure: 'flow', language: 'en' });
    expect(note()).toBe(`${en.gap.moved}${en.flow.long.note} ${en.flow.long.advance}`);
    for (const said of ['in progress, then until the customer pays', 'while some of the cost is unpaid', 'White dots are done, hollow ones still to come', 'the whole cost', 'just after its delivery if you have reached it before or, if not, to where the order came in', 'where the order comes in is the deposit']) expect(note()).toContain(said);
    cleanup();
    showAt(FLAT, 17, { before: LONG, figure: 'flow' }); // いまの会社が 1 か月なら、これまでの文
    expect(note().endsWith(ja.flow.note)).toBe(true);
  });

  it('行が 24 ピクセルより低い大きい図には、指で使う機械で押せなくする印を付ける（UI-13）。1 か月の会社の図には、付かない', () => {
    const lows = (): number => region(FLOW.ja).querySelectorAll('[data-low]').length;
    showAt(company({ developmentMonths: 6 }), 35, { figure: 'flow' });
    expect([rowsIn(FLOW.ja).length, lows()]).toEqual([8, 0]);
    cleanup();
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 348, height: 172 } as DOMRect);
    showAt(company({ developmentMonths: 6 }), 35, { figure: 'flow' });
    expect([rowsIn(FLOW.ja).length, lows()]).toEqual([8, 8]);
    // このとき、図に額の字は無い。行も押せない機械では、注文ごとの、その月の原価は、解説で読む（P40、2E-01）
    expect(region(FLOW.ja).querySelectorAll(':is([data-part="cost"], [data-part="amount"], [data-part="work"])').length).toBe(0);
    cleanup();
    showAt(company({ developmentMonths: 6 }), 17, { figure: 'flow' });
    expect(region('解説').textContent).toContain('この月の原価の内訳は、1 か月目の注文が 13.35、2 か月目が 13.33、3 か月目が 13.33、4 か月目が 13.33、5 か月目が 13.33、6 か月目が 13.33。');
    cleanup();
    showAt(FLAT, 17, { figure: 'flow' });
    expect([rowsIn(FLOW.ja).length > 0, lows()]).toEqual([true, 0]);
  });

  it('小さい図の行が 8 ピクセルより低い窓では、行を押せなくする。狙って押せず、隣を押しやすいため（設計書 6.8）。大きい図に替えれば、押せる', () => {
    const measured = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    const count = (height: number, developmentMonths: number, figure: View['figure']): number => {
      cleanup();
      measured.mockReturnValue({ left: 0, top: 0, width: 352, height } as DOMRect);
      const conditions = company({ developmentMonths });
      showAt(conditions, createRun(conditions).records.findIndex(({ month, kind }) => month === 9 && kind === 'order'), { figure });
      return rowsIn(FLOW.ja).length;
    };
    expect([count(61, 4, 'gap'), count(61, 6, 'gap'), count(118, 4, 'gap'), count(118, 6, 'gap'), count(61, 4, 'flow')]).toEqual([0, 0, 6, 8, 6]);
    expect(count(61, 1, 'gap')).toBe(3); // 1 か月の会社の行は、まだ納品していない 9 か月目のほかは、どれも押せる
    // 境は、上の 2 ピクセルと、下の月の字の 1 行（字の大きさの 1.35 倍）を除いた高さで決まる。字は、文字を 200% にすると大きくなる（2E-05）
    const edge = (letter: number, rows: number): number => 2 + letter * 1.35 + rows * 8;
    const around = (letter: number): readonly number[] => [4, 6].flatMap((months) => [-0.1, 0.1].map((more) => count(edge(letter, months + 2) + more, months, 'gap')));
    expect(around(10.5)).toEqual([0, 6, 0, 8]);
    document.documentElement.style.fontSize = '32px';
    expect(around(10.5 * 1.15)).toEqual([0, 6, 0, 8]);
    document.documentElement.style.fontSize = '';
    // 月の字も、低い行では間をあけて描く
    const drawn = (height: number, developmentMonths: number): readonly number[] => (count(height, developmentMonths, 'gap'), ['[data-deal]', '[data-part=row-month]'].map((each) => region(FLOW.ja).querySelectorAll(each).length));
    expect([drawn(61, 4), drawn(118, 4), drawn(61, 1)]).toEqual([[6, 3], [6, 6], [4, 4]]);
  });
});

describe('作りかけを出す所と、出さない所（UI-14、AD-27）', () => {
  it('「前」だけが長いとき: 比べていれば、図の塗りのほかの、すべての所に出る。切ると、どこにも出ない', () => {
    showAt(FLAT, 17, { before: LONG, tab: 'tables' });
    expect([work(), equation()['作りかけ'], table(/^貸借対照表/)['仕掛品（作りかけ）']]).toEqual(['', '0', '0']); // 塗り分けは「後」だけ（UI-05）
    choose(TAB, '比べる');
    expect([table(NAME)['作りかけ'], part('crossing')]).toEqual(['120 0 −120', '月末の現金は、初めは「前」が多く、4 か月目に逆になる（前 0、後 80）。']);
    fireEvent.click(comparing());
    for (const tab of Object.values(TEXTS.ja.values.tabs)) {
      choose(TAB, tab);
      expect(isWorkShown()).toBe(false);
    }
  });

  it('開発が 1 か月どうしなら、どの実験の、どの欄にも出ない。「眺める」の見本にも', () => {
    show();
    const first = EXPERIMENTS.filter(({ conditions }) => conditions.developmentMonths === 1);
    expect(first).toHaveLength(7);
    for (const { id } of first) {
      openExperiment(id);
      press('Step ▶', 8);
      for (const tab of TABS) {
        choose(TAB, TEXTS.ja.values.tabs[tab]);
        expect(isWorkShown(), `${id} ${tab}`).toBe(false);
      }
    }
    press('⛶ 眺める');
    expect(part('legend')).toMatch(/^売掛金借入金前受金買掛金/);
    expect(part('legend')).not.toContain('重ねて塗る');
    expect(isWorkShown()).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '戻る（Esc）' }));
  });
});

describe('解説の欄（UI-04・16、STP-04、設計書 6.9）', () => {
  const STORY = { ja: '解説', en: 'What happened' };
  const story = (language: Language = 'ja'): HTMLElement => region(STORY[language]);
  /** 不足のときのボタン */
  const goOn = (): readonly string[] => within(story().querySelector<HTMLElement>('.entry')!).getAllByRole('button').map((each) => each.textContent);
  const title = (language?: Language): string => within(story(language)).getByRole('heading', { level: 3 }).textContent;
  /** 注文の組。見出しと、中のボタンの字 */
  const lots = (language?: Language): readonly (readonly string[])[] => within(story(language)).queryAllByRole('group').map((group) => [document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent, ...within(group).getAllByRole('button').map((each) => each.textContent)]);
  /** 初めの不足で描く */
  const showShort = (after: Conditions, language: Language = 'ja'): void => showAt(after, createRun(after).firstShortage!, { language });

  it('不足のとき: 「足して続ける」がいちばん上。その下に、入金を待つ注文と、作りかけの注文を、見出しの付いた 2 つの組で並べる', () => {
    showShort(LONG);
    expect(goOn()[0]).toBe('80 を元手に足して続ける');
    expect(lots()).toEqual([['入金を待つ注文（納品した所へ）', '1 か月目（100）', '2 か月目（100）'], ['作りかけの注文（受けた所へ）', '3 か月目（60）', '4 か月目（40）', '5 か月目（20）']]);
    expect(story().textContent).not.toContain(TEXTS.ja.story.unpaid);
    cleanup();
    showShort(LONG, 'en');
    expect(lots('en')).toEqual([['Orders waiting for payment (to the delivery)', 'Month 1 (100)', 'Month 2 (100)'], ['Orders in progress (to where they came in)', 'Month 3 (60)', 'Month 4 (40)', 'Month 5 (20)']]);
  });

  it.each([
    ['1 か月目（100）', '4 か月目・1 か月目の注文を納品した。利益だけが増えた'],
    ['2 か月目（100）', '5 か月目・2 か月目の注文を納品した。利益だけが増えた'],
    ['3 か月目（60）', '3 か月目・注文を受けた'],
    ['5 か月目（20）', '5 か月目・注文を受けた'],
    ['80 を元手に足して続ける', '5 か月目・原価の支払いのために、元手を足した。現金だけが増えた'],
  ])('「%s」を押すと「%s」へ移る。ボタンは消えるので、フォーカスを Step へ移す（5.14）', (name, goal) => {
    showShort(LONG);
    focus(within(story()).getByRole('button', { name }));
    press(name);
    expect([title(), lots(), document.activeElement!.textContent]).toEqual([goal, [], 'Step']);
  });

  it('入金を待つ注文が無ければ、その組は見出しも出さない。初めの納品より前なら、利益は 0 と書く', () => {
    showShort(company({ developmentMonths: 6, capital: 50 * MAN }));
    expect(title()).toBe('3 か月目・現金が 29.98 足りず、支払えない');
    expect(lots()).toEqual([['作りかけの注文（受けた所へ）', '1 か月目（39.99）', '2 か月目（26.66）', '3 か月目（13.33）']]);
    expect([story().textContent.includes('まだ 1 件も納品していないので、売上も利益も 0。'), story().textContent.includes('黒字のまま')]).toEqual([true, false]);
  });

  it('開発が 6 か月なら、注文は多くて 7 件。1 か月の会社では、これまでの見出しとボタンのまま', () => {
    showShort(company({ developmentMonths: 6, capital: 300 * MAN }));
    expect(lots().map((each) => each.length - 1)).toEqual([2, 5]);
    cleanup();
    showShort(company({ growth: 30 * MAN }));
    expect([lots(), goOn(), story().textContent.includes(TEXTS.ja.story.unpaid)]).toEqual([[], ['12 を元手に足して続ける', '2 か月目の納品（130）へ', '3 か月目の納品（160）へ'], true]);
  });

  it('入れ替わりの段落は、「比べる」の 1 行と同じ月と額。「前」だけが長くても出て、比べるのを切ると出ない（EXP-05）', () => {
    const last = (conditions: Conditions, month: number): number => createRun(conditions).records.filter((each) => each.month === month).at(-1)!.position;
    for (const [after, before, values, first] of [[LONG, FLAT, '（前 80、後 0）', '後'], [FLAT, LONG, '（前 0、後 80）', '前']] as const) {
      showAt(after, last(after, 4), { before });
      expect(part('crossing')).toBe(`月末の現金は、初めは「${first}」が多く、4 か月目に逆になる${values}。`);
      expect(story().textContent).toContain(`月末の現金は、ここで「前」と逆になった${values}。初めは、開発の長い「${first}」が多かった。`);
      fireEvent.click(comparing());
      expect(story().textContent).not.toContain('逆になった');
      cleanup();
    }
  });
});

describe('結末の 1 行の、上限の言い方（DEF-03、設計書 6.7）', () => {
  it('上限より上にも足りる所がある会社では、「どれも不足する」と書かない', () => {
    // 伸び 1 では足り、2 で不足し、3 でまた足りる会社
    const uneven = company({ capital: 46 * MAN, costRate: 68, receiptLag: 1, advanceRate: 30, developmentMonths: 3 });
    expect([1, 2, 3].map((growth) => createRun({ ...uneven, growth: growth * MAN }).firstShortage === null)).toEqual([true, false, true]);
    for (const [conditions, said] of [[uneven, ['伸びの上限は 1。それより上にも、足りる所がある', 'Limit on growth: 1. Some growth above it also has enough cash']], [FLAT, ['伸びの上限は 20。それより上は、50 まで、どれも不足する', 'Limit on growth: 20. Anything above it, up to 50, runs short']]] as const)
      for (const [index, language] of (['ja', 'en'] as const).entries()) {
        render(<OutcomeLine player={playerOf(openSession(conditions, null))} act={() => {}} text={TEXTS[language]} />);
        expect(document.body.textContent).toContain(said[index]);
        cleanup();
      }
  });
});

describe('画面で選んで動かす（EXP-04〜06、UI-14〜16、設計書 6.8・6.13 の 5）', () => {
  it('「開発が長い会社」: 「横ばいの会社」と比べて始まる。Run で、5 か月目に止まる。式の欄・図・流れ・解説が、どれも長い会社のものになる', () => {
    show();
    openExperiment('long-1');
    expect([part('differences'), comparing().getAttribute('aria-pressed')]).toEqual([expect.stringContaining('開発 1 か月 → 4 か月'), 'true']);
    press('▶ Run');
    pass(60_000);
    expect([where(), equation()['作りかけ']!.split('（')[0], work() !== '']).toEqual(['5 か月目・原価の支払いで不足', '120', true]);
    expect(within(region('解説')).getAllByRole('group')).toHaveLength(2);
    choose('大きく見る図', '取引の流れ');
    expect(figure('取引の流れ').getAttribute('aria-label')).toContain('作りかけ');
    press('80 を元手に足して続ける');
    press('▶ Run');
    pass(200_000);
    expect([where(), clock()]).toEqual(['36 か月目・原価の支払い', '仮の続き（80 を足した）36 / 36 か月目']); // 1 回足せば、終わりまで足りる（元手 280）
  });

  it('「長い開発で前金をもらう」: 「開発が長い会社」と比べて始まり、36 か月の終わりまで、足りる', () => {
    show();
    openExperiment('long-advance-1');
    expect(part('differences')).toContain('前金 0% → 30%');
    choose('1 回に進むのは', '1 か月');
    press('Step ▶', 36);
    expect([where(), isOff('Step ▶'), part('outcome')!.includes('36 か月、足りる')]).toEqual([expect.stringMatching(/^36 か月目・/), true, true]);
  });
});
