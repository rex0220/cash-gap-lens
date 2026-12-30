import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useReducer, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { type Conditions, openSession } from '../../src/engine';
import { EXPERIMENTS } from '../../src/samples';
import { FIRST_VIEW, TABS, type View } from '../../src/share/view';
import { type Language, TEXTS } from '../../src/text';
import { createPlayer, type Player } from '../../src/ui/model/player';
import { EquationPanel } from '../../src/ui/panels/EquationPanel';
import { FigurePanel } from '../../src/ui/panels/FigurePanel';
import { ValuesPanel } from '../../src/ui/panels/ValuesPanel';
import { company, MAN } from '../helpers';
import { choose, comparing, drawn, equation, hintsIn, openExperiment, part, press, region, show, table } from './page';

// 開発が長い会社の、すき間の図・式の欄・表・「比べる」（UI-02・14、EXP-05、CMP-06、設計書 6.8）。
// まだ画面では選べないので（6.13 の 5 より前）、状態を直に渡す。取引の流れと解説は、まだ長い会社を描けないので、置かない。

const [FLAT, LONG] = [company(), company({ developmentMonths: 4 })];
const TAB = '値の欄';
const NAME = /^「前」と「後」の/;

function Panels({ first, tab, language }: { readonly first: Player; readonly tab: View['tab']; readonly language: Language }) {
  const [player, act] = useReducer((now: Player, operate: (player: Player) => Player) => operate(now), first);
  const [view, setView] = useState<View>({ ...FIRST_VIEW, figure: 'gap', tab });
  const props = { player, act, view, onView: (change: Partial<View>) => setView((now) => ({ ...now, ...change })), text: TEXTS[language] };
  return (
    <>
      <FigurePanel {...props} />
      <ValuesPanel {...props} />
      <EquationPanel player={player} text={TEXTS[language]} />
    </>
  );
}
interface Scene {
  readonly before?: Conditions;
  readonly isComparing?: boolean;
  readonly tab?: View['tab'];
  readonly language?: Language;
}
/** 状態を直に渡して描く。「前」があれば、比べる */
function showAt(after: Conditions, position: number, { before, isComparing = before !== undefined, tab = 'versus', language = 'ja' }: Scene = {}): void {
  const session = openSession(after, before ?? null, { position, reached: position });
  render(<Panels first={createPlayer({ session, isComparing, view: FIRST_VIEW, unit: 'transaction' })} tab={tab} language={language} />);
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

  it('開発が 1 か月どうしなら、7 つの実験の、どの欄にも出ない。「眺める」の見本にも', () => {
    show();
    for (const { id } of EXPERIMENTS) {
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
