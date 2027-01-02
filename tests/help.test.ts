import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONDITION_RANGES, type Conditions, createRun, divergenceOf, dueMonthOf, gapOf, growthLimit, parseConditions, type Run, type TransactionRecord } from '../src/engine';
import { endingOf, explain } from '../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../src/samples';
import { SPANS } from '../src/share/view';
import { LANGUAGES, type Language, man, TEXTS } from '../src/text';
import { HELP_TABS, HELP_TEXTS, helpParts, type HelpSection, README_URLS } from '../src/text/help';
import { gazeAt } from '../src/ui/model/gaze';
import { comparedWith, createPlayer, open, type Player, recordOf, seek, setUnit, SPEEDS, step, toDivergence, toFirstShortage } from '../src/ui/model/player';
import { ENDS, MAN, profitOf } from './helpers';

// 使い方の案内の文と決まり（HLP-02・04、GEN-04・05、REL-02。設計書 5.13）。ダイアログと手順は tests/ui/help.test.tsx、README は tests/readme.test.ts。

const BOTH = Object.keys(LANGUAGES) as Language[];

/** 文字だけを、鍵の道と組にして並べる。関数の文は入れない */
function stringsOf(value: unknown, path = ''): (readonly [path: string, text: string])[] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, inner]) => stringsOf(inner, `${path}.${key}`));
}
const namesIn = (text: string): readonly string[] => helpParts(text).filter(({ kind }) => kind === 'name').map((part) => part.text);
const allOf = (value: unknown): string => stringsOf(value).map(([, text]) => text).join('\n');

/** 画面の名前と、その鍵の道。額の入るボタンは、案内に書いた場面の字を足す */
const NAMES = Object.fromEntries(
  BOTH.map((language) => {
    const t = TEXTS[language];
    const names = new Map<string, Set<string>>();
    const add = (path: string, text: string): void => void names.set(text, (names.get(text) ?? new Set<string>()).add(path));
    for (const [path, text] of stringsOf(t)) add(path, text);
    add('toDelivery', t.story.toDelivery(2, '130', false));
    add('topUp', t.story.topUp('12'));
    add('whatIf', t.controls.whatIf('12'));
    return [language, names];
  }),
) as unknown as Readonly<Record<Language, ReadonlyMap<string, ReadonlySet<string>>>>;

describe('案内の文（HLP-04）', () => {
  // 押したものとその順は、tests/ui/help.test.tsx で比べる
  it('手順の文に、押す順を逆にする言い方が無い', () => {
    const REVERSED = /前に|後[でに]|\bbefore\b|\bafter (?:\w+ing\b|(?:the |you )?\[|you\b)|\bonce\b/i;
    for (const wrong of ['[A] の前に [B] を押します。', '[B] を押した後で [A]', 'Press [A] after [B].', 'Press [A] after you press [B].', 'Before pressing [A], press [B].', 'Press [A] once [B] is on.']) expect(wrong).toMatch(REVERSED);
    for (const language of BOTH) for (const [action] of HELP_TEXTS[language].start.steps) expect(action.replace(/\[[^\]]+\]/g, '[]')).not.toMatch(REVERSED); // 名前の中の言葉（「不足の直前へ」など）は、別
  });

  it('日本語と英語で、鍵と、行と手順の数がそろう。空の文と、使わない言葉が無い（BIZ-07、EXP-01）', () => {
    const [ja, en] = BOTH.map((language) => stringsOf(HELP_TEXTS[language]));
    expect(en!.map(([path]) => path)).toEqual(ja!.map(([path]) => path));
    expect(ja!.length).toBeGreaterThan(200);
    for (const [path, text] of [...ja!, ...en!]) {
      expect(text.trim(), path).not.toBe('');
      expect(text, path).not.toMatch(/モデル|見本|初めて|唯一|おすすめ|しましょう|すべきで|\bmodels?\b|\bsamples?\b|for the first time|\bshould\b|\bbest\b/i);
    }
    for (const [path, text] of en!) expect(text, path).not.toMatch(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/);
    // 倒産の話は、同じではないことと、再現ではないことだけ
    for (const [language, word] of [['ja', /倒産/], ['en', /bankrupt/i]] as const) expect(stringsOf(HELP_TEXTS[language]).filter(([, text]) => word.test(text)).map(([path]) => path)).toEqual(['.about.1.rows.6.1', '.about.3.rows.0.0', '.about.3.rows.0.1']);
  });

  it('統計と制度の話は、売上を数える時期と、入らないおそれのある代金の 2 か所だけ。元の基準の名前と項を、出典として書く（REL-02・06、BIZ-10・16）', () => {
    const RULES = /統計|調査によ|件数|白書|法律|会社法|税法|基準|%の(?:会社|企業)|statistic|survey|according to|\blaws?\b|regulation|\bstandards?\b|IFRS|ASBJ/i;
    for (const language of BOTH) {
      const all = stringsOf(HELP_TEXTS[language]);
      expect(all.filter(([, text]) => RULES.test(text)).map(([path]) => path)).toEqual(['.about.0.rows.3.2', '.about.0.rows.7.2']);
      // 実際の会計の話は、その 2 行と、しないことの行だけ。いつもそうだとは書かない
      expect(all.filter(([, text]) => /実際の会計|進み具合|real accounting|in line with progress/i.test(text)).map(([path]) => path)).toEqual(['.about.0.rows.3.1', '.about.0.rows.7.1', '.about.1.rows.4.1']);
      expect(HELP_TEXTS[language].about[0]!.rows[3]![1]).toMatch(/契約や作るものによって、進み具合に応じて数えることもあります|depending on the contract and on what is made, sales can also be counted in line with progress/);
      expect(HELP_TEXTS[language].about[0]!.rows[7]![1]).toMatch(/入らないおそれのある分を見積もって、売掛金から引き、費用にすることもあります|the part that may never come in can also be estimated, taken off accounts receivable, and counted as an expense/);
    }
    // 項の番号は、元の基準を読んで確かめた（設計書 6.11）。README と同じ
    expect(BOTH.map((language) => HELP_TEXTS[language].about[0]!.rows[3]![2])).toEqual([
      '出典: 企業会計基準第 29 号「収益認識に関する会計基準」の 38・39・41 項、国際的な会計基準の IFRS 15 の 35・38・39 項。',
      'Sources: IFRS 15 “Revenue from Contracts with Customers”, paragraphs 35, 38 and 39, and in Japan, ASBJ Statement No. 29 “Accounting Standard for Revenue Recognition”, paragraphs 38, 39 and 41.',
    ]);
    // 設計書 8.11
    expect(BOTH.map((language) => HELP_TEXTS[language].about[0]!.rows[7]![2])).toEqual([
      '出典: 企業会計基準第 10 号「金融商品に関する会計基準」の 14・28 項、国際的な会計基準の IFRS 9 の 5.5.1・5.5.8・5.5.15 項。',
      'Sources: IFRS 9 “Financial Instruments”, paragraphs 5.5.1, 5.5.8 and 5.5.15, and in Japan, ASBJ Statement No. 10 “Accounting Standard for Financial Instruments”, paragraphs 14 and 28.',
    ]);
  });

  it.each(BOTH)('%s: [名前] は、どれも画面の文字と、記号も含めて一字ずつ同じ', (language) => {
    const names = stringsOf(HELP_TEXTS[language]).flatMap(([path, text]) => namesIn(text).map((name) => ({ path, name })));
    expect(names.length).toBeGreaterThan(120);
    expect(names.filter(({ name }) => !NAMES[language].has(name))).toEqual([]);
  });

  it('対になる文は、画面の同じ項目を、漏れなく指す', () => {
    const [ja, en] = BOTH.map((language) => stringsOf(HELP_TEXTS[language]).map(([path, text]) => ({ path, marks: namesIn(text).map((name) => ({ name, keys: NAMES[language].get(name) ?? new Set<string>() })) })));
    type Mark = (typeof ja & object)[number]['marks'][number];
    const alone = (from: readonly Mark[], others: readonly Mark[]): readonly string[] => from.filter(({ keys }) => !others.some((other) => [...keys].some((key) => other.keys.has(key)))).map(({ name }) => name);
    expect(ja!.flatMap(({ path, marks }, i) => [...alone(marks, en![i]!.marks), ...alone(en![i]!.marks, marks)].map((name) => `${path}: ${name}`))).toEqual([
      // 英語では、「当月末」などを、締めた月末から何か月後かで書く。「翌々月末」が無い「支払い」も、同じ項目を指す
    ]);
  });

  it('印は閉じていて、見出しと題には無い', () => {
    for (const language of BOTH) {
      const all = stringsOf(HELP_TEXTS[language]);
      expect(all.filter(([, text]) => helpParts(text).some(({ kind, text: part }) => kind === 'text' && /[[\]]/.test(part)))).toEqual([]);
      const plain = all.filter(([path]) => /^\.(?:open|title|close|tabList|tabs|readme|newTab)\b|\.heading$/.test(path));
      expect(plain.length).toBeGreaterThan(25);
      expect(plain.filter(([, text]) => helpParts(text).some(({ kind }) => kind !== 'text'))).toEqual([]);
    }
  });

  it('並べて描くときに見分ける文が、重ならない', () => {
    for (const language of BOTH) {
      const { start, screen, moving, words, about } = HELP_TEXTS[language];
      const lists: readonly (readonly string[])[] = [
        start.steps.map(([action]) => action),
        start.notes,
        ...[[start.experiments], screen, moving, words, about].flatMap((sections) => [sections.map(({ heading }) => heading), ...sections.map(({ rows }) => rows.map(([name]) => name))]),
      ];
      for (const list of lists) expect(new Set(list).size).toBe(list.length);
    }
  });

  it('文を、印で部品に分ける。閉じていない印と、HTML の形は、ただの文字', () => {
    expect(helpParts('まず [Step ▶]、次に [Reset]。')).toEqual([
      { kind: 'text', text: 'まず ' },
      { kind: 'name', text: 'Step ▶' },
      { kind: 'text', text: '、次に ' },
      { kind: 'name', text: 'Reset' },
      { kind: 'text', text: '。' },
    ]);
    expect(['[名前', '<b>&amp;</b>', ''].map(helpParts)).toEqual([[{ kind: 'text', text: '[名前' }], [{ kind: 'text', text: '<b>&amp;</b>' }], []]);
    // 重なった印は、内側だけを名前とする
    expect(helpParts('[外 [中]')).toEqual([{ kind: 'text', text: '[外 ' }, { kind: 'name', text: '中' }]);
  });

  it('くわしい説明は、画面の言語の README', () => {
    expect(BOTH.map((language) => README_URLS[language].replace('https://github.com/rex0220/cash-gap-lens/blob/main/', ''))).toEqual(['README.ja.md', 'README.md']);
  });
});

describe('案内の中身（HLP-02、GEN-04・05）', () => {
  it('タブは 5 つ。すべての実験で分かることが、選ぶ欄と同じ順にある', () => {
    expect(HELP_TABS).toHaveLength(5);
    for (const language of BOTH) {
      const { rows } = HELP_TEXTS[language].start.experiments;
      expect(rows.map(([name]) => name)).toEqual(EXPERIMENTS.map(({ id }) => `[${TEXTS[language].experiments[id]}]`));
      expect(rows.filter(([, , look]) => look === undefined)).toEqual([]);
      // 良い方法として勧めない（EXP-01）
      const late = rows.find(([name]) => name.includes(TEXTS[language].experiments['late-payment-1']))!.join();
      for (const text of [late, HELP_TEXTS[language].start.steps[8]!.join()]) for (const word of { ja: ['待ってもらった分のすき間が、取引先へ移っただけ', '勧める方法ではありません'], en: ['the part of the gap that the suppliers wait for has only moved to them', 'This is not a recommendation'] }[language]) expect(text).toContain(word);
    }
  });

  it.each(BOTH)('%s: 画面の欄と操作を、すべて説明している', (language) => {
    const t = TEXTS[language];
    const told = (sections: readonly HelpSection[]): ReadonlySet<string> => new Set(sections.flatMap(({ rows }) => rows.flatMap(([name]) => namesIn(name))));
    const { screen, moving, start } = HELP_TEXTS[language];
    expect([t.story.title, t.gap.title, t.gap.ahead, t.gap.months, t.flow.title, ...Object.values(t.values.tabs)].filter((name) => !told(screen).has(name))).toEqual([]);
    const { controls: c, conditions: d, versus: v } = t;
    const settings = [d.growth, d.capital, d.costRate, d.advanceRate, d.developmentMonths, d.receiptLag, d.delay, d.delayShort, d.paymentLag, d.loan];
    const operations = [c.run, c.pause, c.speed, c.step, ...Object.values(c.units), c.stepBack, c.history, c.reset, c.toShortage, t.story.unpaid, t.story.topUp('12'), ...settings, v.title, ...Object.values(v.toSplit), v.keep, t.gaze.open, t.share.copy];
    expect(operations.filter((name) => !told(moving).has(name))).toEqual([]);
    const row = (name: string, sections: readonly HelpSection[]): string => sections.flatMap(({ rows }) => rows).find(([first]) => namesIn(first).includes(name))![1];
    expect(namesIn(row(c.speed, moving))).toEqual(SPEEDS.map((speed) => c.speeds[speed]));
    expect(namesIn(row(d.receiptLag, moving))).toEqual([...d.lags, d.delay]);
    // 遅れる代金と、その月数（UI-23）。月数の名前は、画面では読み上げだけなので、印を付けず、場所で指す
    expect(namesIn(row(d.delay, moving))).toEqual([d.noLoan]);
    const months = moving.flatMap(({ rows }) => rows).find(([name]) => name.startsWith(d.delayMonths))!;
    expect([namesIn(months[0]), namesIn(months[1])]).toEqual([[d.delay], [d.delay, d.noLoan]]);
    expect(namesIn(row(d.paymentLag, moving))).toEqual(d.lags.slice(0, CONDITION_RANGES.paymentLag.max + 1));
    expect(namesIn(row(d.loan, moving))).toEqual([d.hasLoan, d.amount, d.borrowMonth, d.repayMonth]);
    expect(namesIn(row(v.title, screen))).toEqual([...Object.values(v.rows), v.lowest, v.limit]);
    const { profitAndLoss, balanceSheet, cashFlow } = t.values;
    expect(namesIn(row(t.values.tabs.tables, screen))).toEqual([profitAndLoss.title, balanceSheet.title, cashFlow.title]);
    // 足りなくなったときの、2 つの組（UI-16）
    const more = moving.flatMap(({ rows }) => rows).find(([name]) => namesIn(name).includes(t.story.unpaid))![2]!;
    expect(namesIn(more)).toEqual([t.story.waiting, t.story.works]);
    says('.screen.2.rows.0.2', ['作りかけはいつも 0 なので'], ['work in progress is always 0']);
    // 式の 8 つを、式の順に（ACC-02）
    const terms = t.equation.terms;
    expect(namesIn(screen[2]!.rows[0]![1])).toEqual([terms.cash, terms.capital, terms.profit, terms.receivable, terms.workInProgress, terms.payable, terms.advances, terms.loan]);
    expect([...screen[2]!.rows[0]![1].matchAll(/\] ([＝=＋+−]) \[/g)].map(([, sign]) => sign)).toEqual(language === 'ja' ? ['＝', '＋', '−', '−', '＋', '＋', '＋'] : ['=', '+', '−', '−', '+', '+', '+']);
    // 狭い窓で畳む操作（layout.css の is-more）。本当に畳むかは、tests/ui/help.test.tsx
    expect(namesIn(start.notes[1]!).filter((name) => name !== c.more).sort()).toEqual([c.speed, c.reset, c.toShortage, c.history, d.capital, d.costRate, d.advanceRate, d.developmentMonths, d.delay, d.paymentLag, d.loan].sort());
  });

  it('予測や診断に使えないこと、助言をしないことを、前文に書く。対象外（要件 2.2）を、漏れなく書く', () => {
    for (const [language, words] of [['ja', ['仮のもの', '自分の会社の予測や診断には使えません', '経営や融資の助言もしません']], ['en', ['made up', 'cannot forecast or diagnose your own company', 'no business or lending advice']]] as const) for (const word of words) expect(HELP_TEXTS[language].start.intro).toContain(word);
    const left = (language: Language): string => allOf(HELP_TEXTS[language].about[1]);
    for (const word of ['固定費', '給料や家賃', '税', '利息', 'できあがった品物の在庫', '設備投資', '手形', '振込の手数料', '入らなくなること（貸し倒れ）も、一部だけが入ることも、ありません', '2 件以上が遅れることも、遅れた代金に利息が付くことも、ありません', '納品の遅れ', '中間金', '進み具合に応じて売上を数えることも、しません', 'ほかの会社', '点数や順位', '実際の会社のデータを読み込む', '帳簿を書き出す', '実在の会社や倒産を、再現したものではありません', '取引先の会社の現金は、計算していません']) expect(left('ja')).toContain(word);
    for (const word of ['Fixed costs', 'wages and rent', 'taxes', 'interest', 'Inventory of finished goods', 'capital investment', 'Promissory notes', 'transfer fees', 'never lost (bad debts), and it never comes in only in part', 'never happens to 2 or more orders, and late money earns no interest', 'Late deliveries', 'payments along the way', 'Sales are never counted in line with progress', 'Other companies', 'score or ranking', 'load the data of a real company', 'export the books', 'does not reproduce any real company or bankruptcy', 'The cash of other companies is not calculated']) expect(left('en')).toContain(word);
    // v1.3.0 から計算する入金の遅れが、しないことの行の名前に残っていない（HLP-06）
    for (const language of BOTH) for (const [name] of HELP_TEXTS[language].about[1]!.rows) expect(name).not.toMatch(/入金の遅れ|late payment/i);
  });

  it('仮の決まり（BIZ-01〜06・08〜16）と、0 より下・不足の読み方（5.13）を、すべて書く', () => {
    const rules = (language: Language): string => allOf(HELP_TEXTS[language].about[0]);
    for (const word of ['受注、前金の入金、開発を進める（開発が 2 か月以上のときだけ）、納品、遅れた入金（[遅れる代金] を選んだときだけ）、月末の入金、借入、原価の支払い、借入の返済の順です。遅れる注文の、予定の月には、月末の入金の代わりに、入金の遅れを記録します', '[遅れる代金] に選んだ注文の代金だけです。前金は、遅れません。遅れた代金は、後で必ず全部入り、利息は付きません。売上も利益も、納品したときに数えたまま、変えません', '月末は、入金を先、支払いを後に', '注文の額は、毎月、伸びの分だけ増えます', '注文の額に [原価の割合] を掛けた額', '額が 0 の取引は、飛ばします', '注文を受けた月に、一度だけ受け取ります', '前の注文ができていなくても待たず、重ねて作ります', '納品まで、毎月同じ額ずつ出ます。開発の月数で割って、100 円に満たない分は切り捨て、残りは、納品の月に足します', '36 か月の終わりに納品していない注文は、作りかけのまま残ります', '売上と利益は、納品したときに、一度に数えます。それまでに出た原価は、費用にせず、仕掛品とします', '一部だけを払うことは、しません', '足した元手は、その後も返しません']) expect(rules('ja')).toContain(word);
    for (const word of ['Order, deposit received, work done (only with projects of 2 months or more), delivery, late receipt (only when an order is chosen in [Late receipt]), month-end cash receipt, borrowing, cost payment, loan repayment. In the planned month of the late order, an overdue receipt is recorded in place of the month-end cash receipt', 'Only the money for the order chosen in [Late receipt] is late. A deposit is never late. The late money always comes in later, in full, and no interest is added. Sales and profit stay as they were counted at the delivery', 'money comes in before any payment is made', 'The amount of the order goes up every month by the growth', 'the amount of the order times the [Cost ratio]', 'Events with an amount of 0 are skipped', 'received only once, in the month of the order', 'without waiting until earlier orders are finished', 'The same amount of cost arises every month until the delivery. The cost is divided by the number of months, rounded down to a multiple of ¥100, and the remainder is added in the month of the delivery', 'Orders that are not delivered by the end of month 36 stay in progress', 'counted all at once, at the delivery. Until then, the costs are not an expense but work in progress', 'never pays only a part', 'is not paid back later']) expect(rules('en')).toContain(word);
    const reading = (language: Language): string => allOf(HELP_TEXTS[language].about.slice(2));
    for (const word of ['すべて返すとしたら、足りない分', '受け取った前金を返すことも、含みます', '支払えないことと、倒産は、同じではありません', '36 か月の中で調べた結果']) expect(reading('ja')).toContain(word);
    for (const word of ['if all accounts payable, unearned revenue and loans were paid back now', 'includes giving back deposits', 'is not the same as bankruptcy', 'checked over 36 months']) expect(reading('en')).toContain(word);
  });

  it('すき間の説明が、どの条件の、どの記録でも正しい: まだ入っていない代金と、作りかけにかけた原価の分だけ大きく、まだ払っていない原価の分だけ小さい（ACC-02、1H-02、1J-01）', () => {
    const words = { ja: '納品したのにまだ入っていない代金と、作りかけの注文にかけた原価の分だけ、すき間は大きくなります。まだ払っていない原価の分だけ、小さくなります。', en: 'Money still owed by customers for delivered orders, and the costs of orders in progress, make the gap larger. Costs that the company has not paid yet make it smaller.' };
    const readmes = { ja: '../README.ja.md', en: '../README.md' };
    for (const language of BOTH) for (const text of [allOf(HELP_TEXTS[language].screen), readFileSync(new URL(readmes[language], import.meta.url), 'utf8')]) {
      expect(text).toContain(words[language]);
      expect(text).not.toMatch(/遅いほど|The later/);
    }

    let seen = 0, held = 0;
    const { min, max } = CONDITION_RANGES.developmentMonths;
    for (const conditions of ENDS) for (const developmentMonths of [min, min + 1, max]) for (const { state } of createRun({ ...conditions, developmentMonths }).records) {
      const { gap, receivable, workInProgress, payable, advances, loan } = gapOf(state);
      seen += 1;
      if (workInProgress > 0) held += 1;
      // 前金と借入の分も小さくする。棒の長さの話ではないので、この文には書かない（5.7）
      if (gap !== receivable + workInProgress - payable - advances - loan || receivable < 0 || workInProgress < 0 || payable < 0 || (developmentMonths === min && workInProgress > 0)) throw new Error(`すき間が、まだ入っていない代金と、作りかけと、まだ払っていない原価から決まらない: ${JSON.stringify(conditions)}、${developmentMonths} か月`);
    }
    expect(seen).toBeGreaterThan(300_000);
    expect(held).toBeGreaterThan(100_000);

    // 「遅いほど大きい」とは書けない。入金が翌月末でも翌々月末でも、1 か月目の終わりには、まだ入っていない
    const first = (id: ExperimentId): number => gapOf(createRun(EXPERIMENTS.find((each) => each.id === id)!.conditions).records.filter(({ month }) => month === 1).at(-1)!.state).gap;
    expect(first('early-receipt-1')).toBe(first('growing-1'));
  });

  it('利益を「売上」と書かない。売上と利益を取り違える言い方が無い（1H-01）', () => {
    const MIXED = /売上は、[^。]*利益に(?:なり|数え)|[0-9] の売上は、[^。]*利益|売上が利益に|(?:利益に数えた(?:のに、[^。]*)?売上)|sales?\b[^.]*\b(?:becomes?|(?:was|were|are|is) counted as) profit\b/i;
    for (const wrong of ['売上は、納品したときに利益になりますが、', '130 の売上は、ここで利益に数えましたが、', '利益に数えたのに、まだ現金になっていない売上', 'A sale becomes profit when', 'These sales of 130 were counted as profit here', 'sales that were counted as profit but']) expect(wrong).toMatch(MIXED);
    for (const language of BOTH) for (const text of [allOf(HELP_TEXTS[language]), allOf(TEXTS[language]), readFileSync(new URL(language === 'ja' ? '../README.ja.md' : '../README.md', import.meta.url), 'utf8')]) expect(text.split('\n').filter((line) => MIXED.test(line))).toEqual([]);
  });

  it('「ことば」に、用語（要件 0.1）と、画面に出る専門の言葉がある', () => {
    const names = (language: Language): string => HELP_TEXTS[language].words.flatMap(({ rows }) => rows.map(([name, text]) => `${name} ${text}`)).join('\n');
    for (const word of ['元手', '初めの元手', '売掛金', '買掛金', '前受金', '予定の月', '入金の遅れ・遅れた入金', '遅れている代金も、入るまでは、売掛金のまま', 'すき間', '伸び', '当月末・翌月末・翌々月末', '取引', '不足', '最少の現金', '資本金', '借入金', '原価', '売上原価', '仕掛品（作りかけ）', '開発の月数', '黒字', '仕訳', '借方・貸方', '損益計算書', '貸借対照表', '現金の動き', '分かれ目', '仮の続き', '受注（注文を受けること）と、入金の遅れでは、どちらも動きませんが、取引に数えます']) expect(names('ja')).toContain(word);
    const { accounts } = TEXTS.en.story;
    for (const word of [accounts.receivable, accounts.payable, 'unearned revenue', 'Planned month', 'Receipt overdue, late receipt', 'Money that is late also stays here until it comes in', accounts.loan, accounts.workInProgress, 'Costs', 'cost of goods sold', 'Length of a project', 'Capital', 'Starting capital', 'Gap', 'Growth', 'Event', 'shortage', 'Lowest cash', 'Journal entry', 'Debit, credit', 'Income statement', 'Balance sheet', 'Cash flow', 'Split', 'What if', 'profitable', 'Deposit', 'An order and an overdue receipt move neither, but they are counted as events']) expect(names('en')).toContain(word);
    // 帳簿の動かない取引は、その 2 つだけ（BIZ-14）
    const { conditions } = EXPERIMENTS.find(({ id }) => id === 'delay-first-1')!;
    expect(new Set(createRun(conditions).records.filter(({ kind, entry }) => entry === null && kind !== 'shortage').map(({ kind }) => kind))).toEqual(new Set(['order', 'late']));
    // 取引の流れの、遅れた代金の棒と、予定の月の線（UI-25）。図そのものは flow.test.ts
    const flow = (language: Language): string => stringsOf(HELP_TEXTS[language]).map(([, text]) => text).find((text) => /1 行で描きます|drawn as one row/.test(text))!;
    expect(flow('ja')).toContain('代金が遅れる注文では、上の段が、実際に入る月まで続き、予定の月末に、白い縦の線が付きます');
    expect(flow('en')).toContain('For an order whose money is late, the upper bar runs on to the month when it really comes in, and a white vertical line marks the end of the planned month');
  });
});

const conditionsOf = (id: ExperimentId): Conditions => EXPERIMENTS.find((each) => each.id === id)!.conditions;
const runOf = (id: ExperimentId, changes: Partial<Conditions> = {}): Run => {
  const result = parseConditions({ ...conditionsOf(id), ...changes });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return createRun(result.conditions);
};
/** その月の、最後の記録 */
const endOf = ({ records }: Run, month: number): TransactionRecord => records.filter((each) => each.month === month).at(-1)!;
/** その月の、その取引の記録 */
const at = ({ records }: Run, month: number, kind: TransactionRecord['kind']): TransactionRecord => records.find((each) => each.month === month && each.kind === kind)!;
const profitAt = ({ state: { balances } }: TransactionRecord): string => man(balances.sales - balances.costOfSales);
const cashAt = ({ state: { balances } }: TransactionRecord): string => man(balances.cash);
/** 塗りの底。マイナスなら、0 より下に出る */
const bottomAt = ({ state: { balances: b } }: TransactionRecord): number => b.cash - b.payable - b.advances - b.loan;
const limitOf = (id: ExperimentId): number => {
  const limit = growthLimit(conditionsOf(id));
  if (limit.kind !== 'limit') throw new Error(`上限が数で出ない: ${id}`);
  return limit.growth;
};
const lowestOf = (run: Run): readonly [lowest: string, months: readonly number[]] => {
  const ending = endingOf(run);
  if (ending.kind !== 'enough') throw new Error('足りない');
  return [man(ending.lowest), ending.months];
};

/** 確かめた言葉。文の鍵の道と組にする */
const told: Record<Language, (readonly [path: string, word: string])[]> = { ja: [], en: [] };
/** 道が path で始まる文の中に、言葉がある */
function says(path: string, ja: readonly string[], en: readonly string[]): void {
  for (const [language, words] of [['ja', ja], ['en', en]] as const) {
    const text = stringsOf(HELP_TEXTS[language]).filter(([each]) => each === path || each.startsWith(`${path}.`)).map(([, each]) => each).join('\n');
    for (const word of words) {
      expect(text, path).toContain(word);
      told[language].push([path, word]);
    }
  }
}

/** 文に書いた数の確かめ。最後に、確かめていない数が残らないことを見る */
const CHECKS: Readonly<Record<string, () => void>> = {
  '「はじめに」の手順（HLP-04）': () => {
    let player: Player = open(open(createPlayer(), 'flat-1'), 'growing-1');
    /** `Step` を何回か押す */
    const go = (count: number): TransactionRecord => {
      for (let i = 0; i < count; i += 1) player = step(player);
      return recordOf(player.session);
    };
    says('.start.before', ['実験を 2 つ続けて'], ['two experiments in a row']);
    expect([TEXTS.ja.unit, TEXTS.en.unit]).toEqual(['万円', '¥10,000']);
    says('.start.before', ['単位は、どれも万円'], ['in units of ¥10,000']);

    const delivered = go(2);
    expect([delivered.month, delivered.kind, cashAt(delivered)]).toEqual([1, 'deliver', '200']);
    const { sales, costOfSales } = delivered.state.balances;
    const { receiveMonth, payMonth } = explain(player.session.run, player.session.position, null).scene as { receiveMonth: number; payMonth: number };
    says('.start.steps.0', ['を 2 回押します', `${delivered.month} か月目の納品`, `売上 ${man(sales)} から原価 ${man(costOfSales)} を引いた ${profitAt(delivered)} が利益`, `${receiveMonth} か月目の月末`], ['2 times', `in month ${delivered.month}`, `Sales of ${man(sales)} minus costs of ${man(costOfSales)} make a profit of ${profitAt(delivered)}`, `the end of month ${receiveMonth}`]);

    const paid = go(1);
    expect([paid.month, paid.kind, profitAt(paid)]).toEqual([payMonth, 'pay-cost', profitAt(delivered)]);
    const wait = receiveMonth - paid.month;
    says('.start.steps.1', ['もう 1 回', `原価 ${man(paid.amount)} を払い`, `${wait} か月後`, `すき間が ${man(gapOf(paid.state).gap)} 開き`], ['1 more time', `the cost of ${man(paid.amount)}`, `${wait} months later`, `a gap of ${man(gapOf(paid.state).gap)} opens`]);

    player = setUnit(player, 'month');
    const short = go(2);
    const { due, short: missing } = short.shortage!;
    expect([short.kind, short.shortage!.payment, missing]).toEqual(['shortage', 'pay-cost', due - short.state.balances.cash]);
    says('.start.steps.2', ['を 2 回押します', `${short.month} か月目の、原価の支払い`, `払う ${man(due)} に対して、現金は ${cashAt(short)} しか無く、${man(missing)} 足りません`, `利益の累計は ${profitAt(short)} で`], ['2 times', `in month ${short.month}`, `pay ${man(due)} but has only ${cashAt(short)} in cash, so it is ${man(missing)} short`, `total profit is ${profitAt(short)}`]);

    const [oldest] = explain(player.session.run, player.session.position, null).unpaid;
    expect([oldest!.deal, man(oldest!.amount)]).toEqual([2, '130']); // ボタンの字（NAMES）と同じ
    const before = player;
    player = seek(player, oldest!.delivery);
    const later = (explain(player.session.run, player.session.position, null).scene as { receiveMonth: number }).receiveMonth;
    expect(later).toBeGreaterThan(short.month);
    // 利益に数えるのは、売上の全部でなく、原価を引いた分（帳簿の、納品の前と後の差）
    const delivery = recordOf(player.session), last = player.session.run.records[player.session.position - 1]!;
    const [sold, spent] = (['sales', 'costOfSales'] as const).map((key) => delivery.state.balances[key] - last.state.balances[key]) as [number, number];
    expect([delivery.kind, sold, profitOf(delivery.state.balances) - profitOf(last.state.balances)]).toEqual(['deliver', oldest!.amount, sold - spent]);
    says('.start.steps.3', [`売上 ${man(sold)} から原価 ${man(spent)} を引いた ${man(sold - spent)} を、利益に`, `代金の ${man(oldest!.amount)} が`, `${later} か月目の月末`, `${short.month} か月目の支払いには、間に合いません`], [`sales of ${man(sold)} minus costs of ${man(spent)} were counted as a profit of ${man(sold - spent)}`, `the ${man(oldest!.amount)} comes in`, `the end of month ${later}`, `the payment in month ${short.month}`]);

    player = toFirstShortage(before);
    const eve = recordOf(player.session);
    expect([eve.month, eve.kind, -bottomAt(eve)]).toEqual([short.month, 'receive', missing]);
    says('.start.steps.4', [`${eve.deal} か月目の代金 ${man(eve.amount)}`, `0 より下に ${man(-bottomAt(eve))} だけ`, `${man(due)} を払おうとすると、${man(missing)} 足りません`], [`the ${man(eve.amount)} for month ${eve.deal}`, `reaches ${man(-bottomAt(eve))} below 0`, `to pay ${man(due)}, it is ${man(missing)} short`]);

    player = toDivergence(player, 'cash');
    const here = recordOf(player.session), other = at(comparedWith(player)!, here.month, here.kind);
    const cash = divergenceOf(player.session.run, comparedWith(player)!, 'cash')!;
    expect([here.kind, man(cash.before), man(cash.after)]).toEqual(['pay-cost', cashAt(other), cashAt(here)]);
    says('.start.steps.5', [`${here.month} か月目の原価を払った後`, `利益の累計は ${profitAt(here)} で、「前」の ${profitAt(other)} より多い`, `現金は ${cashAt(here)} で、「前」の ${cashAt(other)} より少なく`], [`the cost payment of month ${here.month}`, `Total profit is ${profitAt(here)}, more than the ${profitAt(other)} of “before”`, `cash is ${cashAt(here)}, less than the ${cashAt(other)} of “before”`]);

    const limit = limitOf('growing-1');
    const [lowest, months] = lowestOf(runOf('growing-1', { growth: limit }));
    const over = endingOf(runOf('growing-1', { growth: limit + MAN }));
    expect(over.kind).toBe('short');
    says('.start.steps.6', [`▼ の所の ${man(limit)} まで`, '36 か月、足りる', `${months.join('・')} か月目で、ちょうど ${lowest} です`, `伸びを ${man(limit + MAN)} にすると、${over.kind === 'short' && over.month} か月目に`], [`down to ${man(limit)}`, 'for 36 months', `exactly ${lowest}, in months ${months.join(' and ')}`, `With growth of ${man(limit + MAN)}, it runs short in month ${over.kind === 'short' && over.month}`]);

    const { max } = CONDITION_RANGES.growth;
    expect([growthLimit(conditionsOf('early-receipt-1')).kind, endingOf(runOf('early-receipt-1', { growth: max })).kind]).toEqual(['none-in-range', 'enough']);
    const sooner = conditionsOf('growing-1').receiptLag - conditionsOf('early-receipt-1').receiptLag;
    const { amount } = conditionsOf('loan-1').loan!;
    says('.start.steps.7', [`を ${man(max)} まで上げ`, `代金が ${sooner} か月早く`, `伸びを ${man(max)} まで上げても`, `${man(amount)} を借りる`, `${man(limit)} から ${man(limitOf('loan-1'))} に上がり`], [`up to ${man(max)}`, `pay ${sooner} month sooner`, `growth of ${man(max)}`, `borrows ${man(amount)}`, `from ${man(limit)} to ${man(limitOf('loan-1'))}`]);

    const later1 = conditionsOf('late-payment-1').paymentLag - conditionsOf('growing-1').paymentLag;
    says('.start.steps.8', [`原価を ${later1} か月遅く`, `${later1} か月遅くなり`], [`its costs ${later1} month later`, `their money ${later1} month later`]);

    // 開発が長い会社。単位は、手順 3 から「1 か月」のまま。3・4・5 回目に見えるもの（設計書 6.11）
    player = open(open(createPlayer(), 'flat-1'), 'long-1');
    player = setUnit(player, 'month');
    const level = comparedWith(player)!, months1 = conditionsOf('long-1').developmentMonths;
    const seen = Array.from({ length: 5 }, () => [go(1), player.session.position] as const);
    expect(seen.map(([, position]) => position).slice(2)).toEqual([9, 13, 17]);
    expect(seen.slice(0, 4).map(([{ month, state }]) => [month, state.balances.cash > endOf(level, month).state.balances.cash])).toEqual([[1, true], [2, true], [3, true], [4, false]]);
    const halted = seen[4]![0], { due: owed, short: lacks } = halted.shortage!;
    expect([halted.month, halted.state.balances.cash, owed, profitAt(halted)]).toEqual([5, 0, lacks, '40']);
    const paidIn = player.session.run.records.filter(({ kind, month }) => kind === 'pay-cost' && month <= 4).map(({ amount }) => amount);
    expect(paidIn).toHaveLength(4);
    expect(paidIn.every((amount, i) => i === 0 || amount > paidIn[i - 1]!)).toBe(true); // 4 か月目まで増える。5 か月目は、4 か月目と同じ
    expect(owed).toBe(paidIn[3]);
    const incomeAt = player.session.run.records.find(({ kind }) => kind === 'receive')!.month;
    says('.start.steps.9', ['を 5 回押します', `納品まで、${months1} か月かかる`, '3 か月目までは、点線の「前」より多いのに、4 か月目に逆', '原価が 4 か月目まで増えていく', `入り始めるのは ${incomeAt} か月目`, `${halted.month} か月目に、${man(owed)} の支払いに ${man(lacks)} 足りず`, `利益の累計は ${profitAt(halted)} で`], ['5 times', `takes ${months1} months from the order to the delivery`, 'Up to month 3, its month-end cash is higher than the dashed “before”, but it is the other way round in month 4', 'keep growing up to month 4', `no money comes in until month ${incomeAt}`, `In month ${halted.month}, the company stops, ${man(lacks)} short for a payment of ${man(owed)}`, `total profit is ${profitAt(halted)}`]);

    // 代金が 1 件だけ遅れる会社。足りない所まで進めてから、「前」と分かれた「入金の遅れ」へ移る（HLP-06、P59）
    player = setUnit(open(open(createPlayer(), 'flat-1'), 'delay-first-1'), 'month');
    const stuck = go(3), { due: bill, short: lack } = stuck.shortage!, level2 = comparedWith(player)!;
    const { deal: lateDeal, months: lateBy } = conditionsOf('delay-first-1').delay!;
    expect([stuck.kind, profitAt(stuck)]).toEqual(['shortage', profitAt(endOf(level2, stuck.month))]);
    says('.start.steps.10', ['を 3 回押します', `${lateDeal} か月目の代金だけが、${lateBy} か月遅れて`, `${stuck.month} か月目に、${man(bill)} の支払いに ${man(lack)} 足りず`, `利益の累計は ${profitAt(stuck)} で、「前」と同じ`], ['3 times', `the money for month ${lateDeal} comes in ${lateBy} month late`, `In month ${stuck.month}, the company stops, ${man(lack)} short for a payment of ${man(bill)}`, `total profit is ${profitAt(stuck)}, the same as for “before”`]);
    player = toDivergence(player, 'cash');
    const overdue = recordOf(player.session), apart = divergenceOf(player.session.run, level2, 'cash')!;
    const comes = player.session.run.records.find(({ kind }) => kind === 'receive-late')!;
    expect([overdue.kind, overdue.deal, comes.amount, divergenceOf(player.session.run, level2, 'profit')]).toEqual(['late', lateDeal, overdue.amount, null]);
    says('.start.steps.11', [`${overdue.month} か月目の「${TEXTS.ja.kinds.late}」へ`, `${lateDeal} か月目の代金 ${man(overdue.amount)} が入らない`, `現金は ${man(apart.after)} で、「前」の ${man(apart.before)} より少なく`, `遅れた ${man(comes.amount)} は、${comes.month} か月目の月末に全部入り`, `${stuck.month} か月目の支払いには、間に合いません`], [`“${TEXTS.en.kinds.late}” in month ${overdue.month}`, `the ${man(overdue.amount)} for month ${lateDeal} does not come in`, `cash is ${man(apart.after)}, less than the ${man(apart.before)} of “before”`, `All of the late ${man(comes.amount)} comes in at the end of month ${comes.month}`, `the payment in month ${stuck.month}`]);
    says('.start.steps.12', [`${EXPERIMENTS.length} の実験`], [`the ${EXPERIMENTS.length} experiments`]);
  },
  '実験で分かること（EXP-02〜08）': () => {
    const row = (index: number, ja: readonly string[], en: readonly string[]): void => says(`.start.experiments.rows.${index}`, ja, en);
    says('.start.experiments.heading', [`${EXPERIMENTS.length} の実験`], [`the ${EXPERIMENTS.length} experiments`]);
    const [flat, growing] = [runOf('flat-1'), runOf('growing-1')];
    const { firstSales, growth } = growing.conditions;

    const [lowest, [month]] = lowestOf(flat);
    const income = flat.records.find(({ kind }) => kind === 'receive')!.month;
    const ends = Array.from({ length: 35 }, (_, i) => endOf(flat, i + 2));
    const gap = gapOf(ends[0]!.state).gap;
    expect(ends.every(({ state }) => gapOf(state).gap === gap)).toBe(true);
    expect(ends.every(({ state }, i) => i === 0 || state.balances.cash > ends[i - 1]!.state.balances.cash)).toBe(true);
    row(0, [`毎月 ${man(firstSales)} です`, `${month} か月目の月末に ${lowest} まで`, `${income} か月目から代金`, `2 か月目から ${man(gap)} のまま`], [`Sales are ${man(firstSales)}`, `falls to ${lowest} at the end of month ${month}`, `from month ${income}`, `at ${man(gap)} from month 2`]);

    const short = growing.records[growing.firstShortage!]!;
    row(1, [`毎月 ${man(growth)} ずつ`, `${short.month} か月目に、${man(short.shortage!.due)} の支払いに ${man(short.shortage!.short)} 足りません`, `利益の累計は ${profitAt(short)} で`, `売上が ${man(short.state.balances.receivable)} あり`], [`grow by ${man(growth)}`, `in month ${short.month}, the company is ${man(short.shortage!.short)} short for a payment of ${man(short.shortage!.due)}`, `total profit is ${profitAt(short)}`, `and ${man(short.state.balances.receivable)} of its sales`]);

    const limited = runOf('limit-1');
    expect(limitOf('limit-1')).toBe(limited.conditions.growth);
    const [zero, zeroMonths] = lowestOf(limited);
    row(2, [`毎月 ${man(limited.conditions.growth)} ずつ`, `${zeroMonths.join('・')} か月目の月末に、現金がちょうど ${zero} に`], [`grow by ${man(limited.conditions.growth)}`, `exactly ${zero} at the end of months ${zeroMonths.join(' and ')}`]);

    const lags = (id: ExperimentId): readonly number[] => [conditionsOf(id).receiptLag, conditionsOf(id).paymentLag];
    expect([lags('growing-1'), lags('early-receipt-1'), lags('late-payment-1')]).toEqual([[2, 0], [1, 0], [2, 1]]);
    const lowestIn = (id: ExperimentId): { readonly ja: string; readonly en: string } => {
      const [amount, [at1, ...others]] = lowestOf(runOf(id));
      expect([others, conditionsOf(id).growth]).toEqual([[], growth]);
      return { ja: `いちばん少ない ${at1} か月目で ${amount} です`, en: `The lowest month-end cash is ${amount}, in month ${at1}` };
    };
    const each = [`毎月 ${man(growth)} ずつ`, `grow by ${man(growth)}`] as const;
    const early = lowestIn('early-receipt-1');
    row(3, [each[0], '1 か月早く、翌月末に入り', early.ja], [each[1], '1 month sooner, at the end of the next month', early.en]);
    const deposit = lowestIn('advance-1');
    const { advanceRate } = conditionsOf('advance-1');
    row(4, [each[0], `売上の ${advanceRate}% を`, deposit.ja], [each[1], `pay ${advanceRate}%`, deposit.en]);
    const late = lowestIn('late-payment-1');
    row(5, [each[0], '1 か月遅く、翌月末に払い', late.ja], [each[1], '1 month later, at the end of the next month', late.en.replace('The', 'the')]);

    const { amount, borrowMonth, repayMonth } = conditionsOf('loan-1').loan!;
    const repaid = at(runOf('loan-1'), repayMonth, 'repay');
    const sooner = endingOf(runOf('loan-1', { loan: { amount, borrowMonth, repayMonth: repayMonth - 1 } }));
    expect(sooner).toMatchObject({ kind: 'short', month: repayMonth - 1, payment: 'repay' });
    const lacking = man(sooner.kind === 'short' ? sooner.short : 0);
    row(6, [each[0], `${borrowMonth} か月目に ${man(amount)} を借りて、${repayMonth} か月目に返し`, `返した後の現金は、${cashAt(repaid)} です`, `1 か月早く、${repayMonth - 1} か月目に返すと、${lacking} 足りません`], [each[1], `borrows ${man(amount)} in month ${borrowMonth} and repays it in month ${repayMonth}`, `${cashAt(repaid)} of cash is left`, `1 month sooner, in month ${repayMonth - 1}, it is ${lacking} short`]);

    const long = runOf('long-1');
    const { developmentMonths, firstSales: order, growth: none } = long.conditions;
    const monthEnds = [flat, long].map((run) => Array.from({ length: 4 }, (_, i) => endOf(run, i + 1).state.balances.cash));
    const isMore = monthEnds[1]!.map((cash, i) => cash > monthEnds[0]![i]!);
    expect([none, isMore, monthEnds[1]![3]! < monthEnds[0]![3]!]).toEqual([0, [true, true, true, false], true]);
    const stopped = long.records[long.firstShortage!]!;
    const income2 = long.records.find(({ kind }) => kind === 'receive')!.month;
    expect(income2).toBeGreaterThan(stopped.month);
    row(7, [`毎月 ${man(order)} のまま`, `納品まで、${developmentMonths} か月`, '3 か月目までは [横ばいの会社] より多いのに、4 か月目に逆', `入り始めるのは ${income2} か月目なので、${stopped.month} か月目に、${man(stopped.shortage!.due)} の支払いに ${man(stopped.shortage!.short)} 足りません`, `利益の累計は ${profitAt(stopped)} です`], [`stay at ${man(order)} a month`, `takes ${developmentMonths} months from the order to the delivery`, 'higher than for [Flat sales] up to month 3, but it is the other way round in month 4', `until month ${income2}, so in month ${stopped.month} the company is ${man(stopped.shortage!.short)} short for a payment of ${man(stopped.shortage!.due)}`, `total profit is ${profitAt(stopped)}`]);
    const [ahead, [aheadMonth, ...rest]] = lowestOf(runOf('long-advance-1'));
    expect([rest, { ...conditionsOf('long-advance-1'), advanceRate: 0 }]).toEqual([[], conditionsOf('long-1')]);
    row(8, [`同じ ${developmentMonths} か月の開発`, `代金の ${conditionsOf('long-advance-1').advanceRate}% を`, 'まだ納品していない相手から、先に受け取ったお金', `いちばん少ない ${aheadMonth} か月目で ${ahead} です`], [`the same ${developmentMonths} months`, `pay ${conditionsOf('long-advance-1').advanceRate}%`, 'received early from customers who are still waiting for the delivery', `The lowest month-end cash is ${ahead}, in month ${aheadMonth}`]);
    // 代金が 1 件だけ遅れる 2 つ。「前」は、どちらも横ばいの会社（EXP-07・08）
    const first = runOf('delay-first-1'), halted = first.records[first.firstShortage!]!;
    const moneyIn = (run: Run): TransactionRecord => run.records.find(({ kind }) => kind === 'receive-late')!;
    const delayOf = (run: Run): number => run.conditions.delay!.months;
    expect([profitAt(halted), moneyIn(first).month > halted.month]).toEqual([profitAt(endOf(flat, halted.month)), true]);
    row(9, [`毎月 ${man(first.conditions.firstSales)} です`, `${first.conditions.delay!.deal} か月目の代金だけが、予定より ${delayOf(first)} か月遅れて`, `${halted.month} か月目に、${man(halted.shortage!.due)} の支払いに ${man(halted.shortage!.short)} 足りません`, `利益の累計は ${profitAt(halted)} です`, `遅れた ${man(moneyIn(first).amount)} は、${moneyIn(first).month} か月目に全部入ります`], [`Sales are ${man(first.conditions.firstSales)}`, `the money for month ${first.conditions.delay!.deal} comes in ${delayOf(first)} month later than planned`, `in month ${halted.month}, the company is ${man(halted.shortage!.short)} short for a payment of ${man(halted.shortage!.due)}`, `total profit is ${profitAt(halted)}`, `All of the late ${man(moneyIn(first).amount)} comes in, in month ${moneyIn(first).month}`]);
    const sixth = runOf('delay-sixth-1');
    const { deal } = sixth.conditions.delay!, paidLate = moneyIn(sixth).month, planned = paidLate - delayOf(sixth);
    expect([sixth.firstShortage, cashAt(endOf(sixth, paidLate))]).toEqual([null, cashAt(endOf(flat, paidLate))]);
    row(10, [`毎月 ${man(sixth.conditions.firstSales)} です`, `${deal} か月目の代金だけが、予定より ${delayOf(sixth)} か月遅れて`, `${planned} か月目の月末の現金は、[横ばいの会社] の ${cashAt(endOf(flat, planned))} に対して、${cashAt(endOf(sixth, planned))} まで減ります`, `${paidLate} か月目の月末には、どちらも ${cashAt(endOf(sixth, paidLate))} に`, `${deal} か月目の代金なら、いつも足りるという意味ではありません`], [`Sales are ${man(sixth.conditions.firstSales)}`, `the money for month ${deal} comes in ${delayOf(sixth)} month later than planned`, `cash at the end of month ${planned} falls to ${cashAt(endOf(sixth, planned))}, against ${cashAt(endOf(flat, planned))} for [Flat sales]`, `At the end of month ${paidLate}, both have ${cashAt(endOf(sixth, paidLate))}`, `It does not mean that there is always enough cash when the money for month ${deal} is late`]);
    // 開いたときに「前」に入る実験を、漏れなく、同じ順で書く（EXP-02・04・07）
    const groups = [...new Set(EXPERIMENTS.flatMap(({ before }) => before ?? []))].map((before) => [before, EXPERIMENTS.filter((each) => each.before === before).map(({ id }) => id)] as const);
    expect(groups.map(([before, ids]) => [before, ids.length])).toEqual([['flat-1', 4], ['growing-1', 4], ['long-1', 1]]);
    const named = (language: Language, id: ExperimentId): string => `[${TEXTS[language].experiments[id]}]`;
    expect(HELP_TEXTS.ja.start.experiments.note).toBe(`実験を選ぶと、会社を始めた所に戻ります。${groups.map(([before, ids]) => `${ids.map((id) => named('ja', id)).join('・')} では ${named('ja', before)} と、`).join('')}比べた状態で始まります。`);
    expect(HELP_TEXTS.en.start.experiments.note).toBe(`Choosing an experiment goes back to the start of the company. ${groups.map(([before, ids]) => `${ids.map((id) => named('en', id)).join(', ').replace(/, (?=\[[^[]*$)/, ' and ')} ${ids.length === 1 ? 'opens' : 'open'} compared with ${named('en', before)}.`).join(' ')}`);
  },
  '画面の見かた、動かし方（DEF-01、UI-08・10・11）': () => {
    const months = runOf('growing-1', { growth: 0 }).records.at(-1)!.month;
    says('.screen.0', [`${months} か月進める`], [`within ${months} months`]);
    says('.screen.0.rows.1', [`${months} か月の終わりまで`], [`the end of the ${months} months`]);
    says('.screen.1.rows.3', [SPANS.join('・')], [SPANS.join(', ')]);
    says('.screen.3.rows.1', [`${months} か月の中`], [`over ${months} months`]);
    says('.screen.3.rows.3', [`${months} か月、足りる`], [`for ${months} months`]);
    says('.moving.0.rows.0', [`${months} か月の終わり`], [`the end of the ${months} months`]);
    const { growth, capital, costRate, advanceRate, developmentMonths, delay, loan } = CONDITION_RANGES;
    expect([costRate.step, growth.step, capital.step, loan.amount.step, developmentMonths.step]).toEqual([1, MAN, MAN, MAN, 1]);
    says('.moving.2.rows.0', [`${man(growth.min)}〜${man(growth.max)} から`], [`from ${man(growth.min)} to ${man(growth.max)}`]);
    says('.moving.2.rows.1', [`${man(capital.min)}〜${man(capital.max)} から`], [`from ${man(capital.min)} to ${man(capital.max)}`]);
    says('.moving.2.rows.2', [`${costRate.min}〜${costRate.max}% から`], [`from ${costRate.min} to ${costRate.max}%`]);
    says('.moving.2.rows.3', [`${advanceRate.min}〜${advanceRate.max}% から、${advanceRate.step}% きざみ`], [`from ${advanceRate.min} to ${advanceRate.max}%, in steps of ${advanceRate.step}%`]);
    says('.moving.2.rows.4', [`${developmentMonths.min}〜${developmentMonths.max} か月から`, '1 か月なら、受けた月に納品'], [`from ${developmentMonths.min} to ${developmentMonths.max}`, 'With 1, the delivery is in the month of the order']);
    const soonest = runOf('flat-1').records;
    expect(soonest.filter(({ kind }) => kind === 'deliver').every(({ month, deal }) => month === deal)).toBe(true);
    expect([delay.deal.step, delay.months.step]).toEqual([1, 1]);
    says('.moving.2.rows.6', [`${delay.deal.min}〜${delay.deal.max} か月目から`], [`from month ${delay.deal.min} to ${delay.deal.max}`]);
    says('.moving.2.rows.7', [`${delay.months.min}〜${delay.months.max} か月から`], [`from ${delay.months.min} to ${delay.months.max}`]);
    says('.moving.2.rows.9', [`${man(loan.amount.min)}〜${man(loan.amount.max)} から`], [`from ${man(loan.amount.min)} to ${man(loan.amount.max)}`]);
    // 「眺める」は、1 か月ずつ、12 か月目まで。一回りすると、初めに戻る
    const seen = Array.from({ length: 200 }, (_, beat) => gazeAt(beat));
    const last = Math.max(...seen.map(({ session }) => recordOf(session).month));
    expect(new Set(seen.map(({ id }) => id)).size).toBe(EXPERIMENTS.length);
    expect(seen.slice(0, 3).map(({ session }) => recordOf(session).month)).toEqual([0, 1, 2]);
    says('.moving.4', [`${EXPERIMENTS.length} の実験が、1 か月ずつ`, `${last} か月目までの紹介`], [`the ${EXPERIMENTS.length} experiments play in turn, 1 month at a time`, `up to month ${last}`]);
    says('.moving.3.rows.3', ['違いが 2 つ以上'], ['With 2 or more differences']);
  },
  'ことば、この計算について（GEN-04）': () => {
    // 上限は、伸びを 0 から 1 ずつ上げて、足りなくなる 1 つ手前（DEF-03）。上にも足りる伸びがある条件でも、同じ
    const isShort = (conditions: Conditions, growth: number): boolean => createRun({ ...conditions, growth: growth * MAN }).firstShortage !== null;
    for (const conditions of [conditionsOf('growing-1'), conditionsOf('long-advance-1'), conditionsOf('loan-1')]) {
      const limit = growthLimit(conditions);
      expect(limit.kind === 'limit' && [limit.growth, Array.from({ length: limit.growth / MAN + 2 }, (_, i) => isShort(conditions, i)).indexOf(true)]).toEqual([limit.kind === 'limit' && limit.growth, (limit.kind === 'limit' ? limit.growth : 0) / MAN + 1]);
    }
    says('.words.0.rows.11', ['伸びを 0 から 1 ずつ上げていき、36 か月の中で足りなくなる、1 つ手前'], ['raised from 0 in steps of 1', 'within 36 months']);
    says('.words.1.rows.6', ['1 か月後の月の終わり、2 か月後の月の終わり'], ['0 mo, 1 mo, 2 mo']);
    // 入金は納品した月から、支払いは原価が出た月から数える（BIZ-08・11）
    const long = runOf('long-1');
    const { developmentMonths, receiptLag, paymentLag } = long.conditions;
    expect(long.records.filter(({ kind }) => kind === 'receive').every(({ month, deal }) => month === deal! + developmentMonths - 1 + receiptLag)).toBe(true);
    expect([paymentLag, long.records.find(({ kind }) => kind === 'pay-cost')!.month]).toEqual([0, 1]);
    says('.words.1.rows.6', ['[入金] は納品した月から、[支払い] は原価が出た月から'], ['[Paid in] counts from the month of the delivery, and [Pay costs in] from the month in which the cost arises']);
    expect(TEXTS.en.conditions.lags).toEqual(['0 mo', '1 mo', '2 mo']);
    for (const { conditions } of EXPERIMENTS) expect(man(conditions.firstSales)).toBe('100');
    for (const { conditions } of EXPERIMENTS) expect(createRun(conditions).records.find(({ kind }) => kind === 'order')).toMatchObject({ month: 1, amount: 100 * MAN });
    says('.about.0.rows.0', ['1 か月目の注文は、いつも 100 です'], ['The order in month 1 is always 100']);
    // どの条件でも、どの注文でも、利益が出る。毎月とは限らない（P34）
    expect(CONDITION_RANGES.costRate.max).toBeLessThan(100);
    // 注文は、毎月 1 件
    const flat = runOf('flat-1'), flatConditions = conditionsOf('flat-1');
    expect(flat.records.filter(({ kind }) => kind === 'order').map(({ month }) => month)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
    says('.about.0.rows.1', ['毎月 1 件の注文'], ['one order every month']);
    // 開発 1 か月と 4 か月の、1 か月目の注文の納品（BIZ-08）
    const deliveredIn = (run: Run): number => run.records.find(({ kind, deal }) => kind === 'deliver' && deal === 1)!.month;
    expect([deliveredIn(flat), developmentMonths]).toEqual([1, 4]);
    says('.about.0.rows.2', ['1 か月なら、注文を受けた月のうちに', `${developmentMonths} か月なら、1 か月目に受けた注文を、${deliveredIn(long)} か月目に`, '36 か月の終わりに納品していない'], ['With 1 month, the company delivers within the month', `With ${developmentMonths} months, the order of month 1 is delivered in month ${deliveredIn(long)}`, 'by the end of month 36']);
    expect(long.records.at(-1)!.state.balances.workInProgress).toBeGreaterThan(0);
    // 2 で割り切れる 818,100 円でも、100 円に満たない 50 円は、納品の月に回る（BIZ-09、2D-03）
    const uneven = createRun({ ...flat.conditions, developmentMonths: 2, growth: MAN, costRate: 81 }).records.filter(({ kind }) => kind === 'work').flatMap(({ month, state }) => state.payables.filter((cost) => cost.deal === 2 && cost.month === month)).map(({ amount }) => amount);
    expect(uneven).toEqual([409_000, 409_100]);
    says('.about.0.rows.2', ['100 円に満たない分は切り捨て、残りは、納品の月に'], ['rounded down to a multiple of ¥100, and the remainder is added in the month of the delivery']);
    // 出典の項の番号は、上のテストで、文ごと比べている
    says('.about.0.rows.3', ['第 29 号', '38・39・41 項', 'IFRS 15 の 35・38・39 項'], ['IFRS 15', 'paragraphs 35, 38 and 39', 'No. 29', 'paragraphs 38, 39 and 41']);
    says('.about.0.rows.7', ['第 10 号', '14・28 項', 'IFRS 9 の 5.5.1・5.5.8・5.5.15 項'], ['IFRS 9', 'paragraphs 5.5.1, 5.5.8 and 5.5.15', 'No. 10', 'paragraphs 14 and 28']);
    // 前金 30% で、1 か月目の代金が 1 か月遅れる会社（BIZ-13〜16、P65）。[入金]・「前金」・「入金の遅れ」の 3 つの行が、どれも合う
    const [late30, plain30] = [{ deal: 1, months: 1 }, null].map((delay) => createRun({ ...flatConditions, advanceRate: 30, delay })) as [Run, Run];
    const incomeOf = (run: Run, deal: number): unknown => run.records.filter((each) => each.deal === deal && ['advance', 'receive', 'late', 'receive-late'].includes(each.kind)).map(({ month, kind, amount }) => [month, kind, man(amount)]);
    expect([incomeOf(plain30, 1), incomeOf(late30, 1), incomeOf(late30, 2)]).toEqual([[[1, 'advance', '30'], [3, 'receive', '70']], [[1, 'advance', '30'], [3, 'late', '70'], [4, 'receive-late', '70']], incomeOf(plain30, 2)]);
    for (const kind of ['receive-late', 'late'] as const) expect(late30.records.filter((each) => each.kind === kind)).toHaveLength(1);
    expect(Array.from({ length: 36 }, (_, i) => profitAt(endOf(late30, i + 1)))).toEqual(Array.from({ length: 36 }, (_, i) => profitAt(endOf(plain30, i + 1))));
    // 同じ月に 2 件入るときは、遅れた代金が先（BIZ-15）。予定の月には、月末の入金の代わりに、入金の遅れだけがある
    expect([3, 4].map((month) => late30.records.filter((each) => each.month === month && each.kind.startsWith('receive') || each.month === month && each.kind === 'late').map(({ kind, deal }) => `${kind} ${deal}`))).toEqual([['late 1'], ['receive-late 1', 'receive 2']]);
    // 「予定の月」の行。予定どおりの代金は、その月の終わりに、遅れる代金だけは、それより後の月の終わりに入る（P73）
    const paidAt = (run: Run, deal: number): number => run.records.find((each) => each.deal === deal && (each.kind === 'receive' || each.kind === 'receive-late'))!.month;
    for (const id of ['delay-first-1', 'delay-sixth-1'] as const) {
      const run = runOf(id), chosen = run.conditions.delay!.deal;
      expect(Array.from({ length: 12 }, (_, i) => i + 1).filter((deal) => paidAt(run, deal) !== dueMonthOf(run.conditions, deal))).toEqual([chosen]);
      expect(paidAt(run, chosen)).toBeGreaterThan(dueMonthOf(run.conditions, chosen));
    }
    expect(BOTH.map((language) => HELP_TEXTS[language].words[1]!.rows.filter(([name]) => /^(?:予定の月|Planned month)$/.test(name)).map(([, text]) => text))).toEqual([
      ['代金が入る予定の月。納品した月と、[入金] の選び方で決まります。予定どおりなら、その月の終わりに入ります。[遅れる代金] に選んだ注文の代金だけは、それより後の月の終わりに入ります。'],
      ['The month in which the money for an order is planned to come in. It depends on the month of the delivery and on [Paid in]. If it comes in as planned, it comes in at the end of that month. Only the money for the order chosen in [Late receipt] comes in at the end of a later month.'],
    ]);
    says('.about.1.rows.3', ['多くても 1 件だけ', '2 件以上が遅れる'], ['At most 1 order', '2 or more orders']);
    says('.about.0.rows.4', ['1 か月の順', '額が 0 の取引'], ['an amount of 0']);
    // 前金と借入の無い会社では、受注・納品・入金・支払いだけ。0 円の記録は無い
    expect([...new Set(flat.records.filter(({ month }) => month > 0).map(({ kind }) => kind))]).toEqual(['order', 'deliver', 'pay-cost', 'receive']);
    for (const { conditions } of EXPERIMENTS) expect(createRun(conditions).records.filter(({ amount }) => amount === 0)).toEqual([]);
    // 逆の順なら、「横ばいの会社」でも足りない: 3 か月目の入金の前に、原価を払う
    expect(flat.records.some((each) => each.kind === 'pay-cost' && each.amount > endOf(flat, each.month - 1).state.balances.cash)).toBe(true);
    const growing = runOf('growing-1');
    const delivered = at(growing, 3, 'deliver'), received = at(growing, 3, 'receive'), short = at(growing, 3, 'shortage');
    says('.about.2.rows.1', ['3 か月目は、納品の直後', `0 より下へ ${man(-bottomAt(delivered))} 出ます`, `月末に ${man(received.amount)} が先に`, `足りないのは ${man(short.shortage!.short)} です`], ['In month 3', `reaches ${man(-bottomAt(delivered))} below 0 just after the delivery`, `But ${man(received.amount)} comes in`, `really ${man(short.shortage!.short)} short`]);
    expect([endingOf(flat).kind, flat.records.some((each) => bottomAt(each) < 0)]).toEqual(['enough', true]); // 足りる会社でも
    says('.about.3.rows.1', ['36 か月の中だけ', '36 か月の中で'], ['Within 36 months', 'over 36 months']);
    says('.about.3.rows.2', [], ['in units of ¥10,000']);
  },
};
/** 計算や決まりと関わらない、数の入った言い回し */
const USUAL: Readonly<Record<Language, RegExp>> = {
  ja: /2 か月以上|1 つだけ選びます|1 つの決まり|一度だけ|1 件ずつ|もう一度|0 より下|注文 1 件を、1 行で|2 本の線|1 つ選びます|もう 1 つ|1 行ずつ|1 回に進む分|1 秒に進む回数|できごと 1 件|会社は 1 つ|1 つの記録|一部だけ|一度に|一緒/g,
  en: /First steps|one event at a time|below 0|per second|with projects of 2 months or more|projects of 2 months or more|only once|in two groups|With 2 or more, the same|one (?:row|figure|step|moment|company|per row|to compare|and the same|record|set of rules|with more month-end cash)\b|the one order|the other one|One thing|two (?:lines|sides)|at once|only one\b/gi,
};
const NUMBER: Readonly<Record<Language, RegExp>> = {
  ja: /[0-9]|[一二三四五六七八九十半倍]/,
  en: /[0-9]|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|half|halve|once|twice|both|double)\b/i,
};

describe('案内に書いた数（HLP-04）', () => {
  /** 済んだ確かめ。1 つだけ選んで動かしても、最後の確かめが成り立つようにする */
  const done = new Set<string>();
  const check = (name: string): void => {
    if (!done.has(name)) CHECKS[name]!();
    done.add(name);
  };
  it.each(Object.keys(CHECKS))('%s は、計算と決まりから求めた値と同じ', check);

  it('確かめていない数と、数の言葉が、文に残っていない', () => {
    Object.keys(CHECKS).forEach(check);
    for (const language of BOTH) {
      const left = stringsOf(HELP_TEXTS[language]).flatMap(([path, text]) => {
        // 画面の名前は、上のテストで画面の文字と比べているので、除く
        const words = told[language].filter(([place]) => path === place || path.startsWith(`${place}.`));
        const rest = words.reduce((now, [, word]) => now.replaceAll(word, ''), text).replace(/\[[^\]]+\]/g, '').replace(USUAL[language], '');
        return NUMBER[language].test(rest) ? [`${path}: ${rest}`] : [];
      });
      expect(left).toEqual([]);
    }
  });
});
