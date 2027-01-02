import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Conditions, createRun, type Run, STANDARD, type TransactionRecord } from '../src/engine';
import { endingOf } from '../src/explain';
import { type ExperimentId, EXPERIMENTS } from '../src/samples';
import { LANGUAGES, type Language, man, TEXTS } from '../src/text';
import { MAN } from './helpers';

// README と LICENSE（REL-01〜03、GEN-04、HLP-04）。設計書 5.13。写真そのものは prototypes/phase1/photos.mjs が、撮る前に説明と比べる。

const BOTH = Object.keys(LANGUAGES) as Language[];
const README: Readonly<Record<Language, string>> = { ja: 'README.ja.md', en: 'README.md' };
const place = (name: string): string => fileURLToPath(new URL(`../${name}`, import.meta.url));
const readme = (language: Language): string => readFileSync(place(README[language]), 'utf8');
/** 画面の名前ではない、印の中の文字 */
const COMMANDS: ReadonlySet<string> = new Set(['?', 'npm install', 'example.ts', 'package.json', 'src/', 'hooks.mjs']);
/** リンクと写真の先 */
const links = (text: string): readonly string[] => [...text.matchAll(/\]\(([^)\s]+)\)|<(https:[^>]+)>/g)].map(([, inline, plain]) => (inline ?? plain)!);
/** 文の組み立て。見出しの深さ、引用、箇条書き、表の行、写真が、同じ順に並ぶ */
const shapeOf = (text: string): readonly string[] => text.split('\n').flatMap((line) => /^(?:#+|-|>|\||!)(?= |\[|-)/.exec(line)?.[0] ?? []);
const sectionOf = (language: Language, index: number): string => readme(language).split(/^## /m)[index]!;
/** 画面の文字。関数の文は入れない */
const stringsOf = (value: unknown): readonly string[] => (typeof value === 'string' ? [value] : typeof value === 'object' && value !== null ? Object.values(value).flatMap(stringsOf) : []);

/** 動作を確かめたもの。オーナーが見た版と、見ていないもの（REL-05、P53） */
const TESTED: Readonly<Record<Language, string>> = {
  ja: '動作を確かめたのは、macOS 27 の Chrome 159 と Safari 27 です。スマートフォンの実機では、まだ確かめていません。',
  en: 'It has been tested in Chrome 159 and Safari 27 on macOS 27. It has not been tested on an actual phone yet.',
};

describe('README（GEN-04、REL-02）', () => {
  it('2 つの言語で、組み立てと、リンクの先がそろう', () => {
    expect(shapeOf(readme('ja'))).toEqual(shapeOf(readme('en')));
    expect(shapeOf(readme('en')).length).toBeGreaterThan(30);
    const shared = (language: Language): readonly string[] => links(readme(language)).filter((link) => !/^README|^docs\/images\//.test(link));
    expect([...shared('ja')].sort()).toEqual([...shared('en')].sort());
    expect(shared('en')).toContain('https://rex0220.github.io/cash-gap-lens/');
    expect(BOTH.map((language) => links(readme(language)).filter((link) => link.startsWith('README')))).toEqual([['README.md'], ['README.ja.md']]);
  });

  it('リポジトリの中へのリンクと、その言語の写真 4 枚が、実際にある', () => {
    for (const language of BOTH) {
      const inside = links(readme(language)).filter((link) => !link.startsWith('https:'));
      expect(inside.filter((link) => !existsSync(place(link)))).toEqual([]);
      expect(inside.filter((link) => link.startsWith('docs/images/'))).toEqual(['short', 'compare', 'long', 'late'].map((name) => `docs/images/${name}-${language}.png`));
    }
  });

  it('実験と、画面の名前は、画面の文字と同じ。使わない言葉と、統計・制度の話が無い', () => {
    for (const language of BOTH) {
      const t = TEXTS[language];
      const text = readme(language).replaceAll(/```[\s\S]*?```/g, '').replaceAll(/`src\/[a-z]+\/`/g, '').replaceAll('src/samples/', '');
      const rows = sectionOf(language, 2).split('\n').filter((line) => /^\| (?!実験 |Experiment )/.test(line));
      expect(rows.map((line) => line.split(' | ')[0]!.slice(2))).toEqual(EXPERIMENTS.map(({ id }) => t.experiments[id]));
      const screen = new Set(stringsOf(t));
      const names = [...text.matchAll(/`([^`]+)`/g)].map(([, name]) => name!).filter((name) => !COMMANDS.has(name));
      expect(names.length).toBeGreaterThan(9);
      expect(names.filter((name) => !screen.has(name))).toEqual([]);
      // かぎの中は、実験の名前、図の字、「前」と「後」、この教材の言葉
      const quoted = [...text.matchAll(/「([^」]+)」|“([^”]+)”/g)].map(([, ja, en]) => (ja ?? en)!);
      const { 'growing-1': growing, 'early-receipt-1': early, 'long-1': long, 'delay-first-1': late } = t.experiments;
      expect(new Set(quoted)).toEqual(new Set([growing, early, long, late, `+100 ${t.flow.late}`, t.gap.short('12'), t.gap.short('80'), t.guide.lead.replace(/: $/, ''), ...(language === 'ja' ? ['すき間', '前', '後'] : ['gap', 'what if', 'before', 'after'])]));
      expect(text).not.toMatch(/モデル|見本|初めて|唯一|おすすめ|\bmodels?\b|\bsamples?\b|for the first time|the only\b/i);
      expect(text).not.toMatch(/統計|調査によ|件数|白書|法律|税法|statistic|survey|according to|\blaws?\b|regulation/i);
      // 倒産の話は、同じではないことだけ
      expect(text.split('\n').filter((line) => /倒産|bankrupt/i.test(line))).toEqual([expect.stringMatching(/同じではありません|is not the same as bankruptcy/)]);
    }
  });

  it('実験を選ぶと見どころが出て、結末と伸びの上限は伏せてあること、リンクでは伏せないことを書く。実験の表は、見どころでなく、分かることと書く（HLP-05、UI-18・19、SHR-01、P52）', () => {
    const SAID: Readonly<Record<Language, readonly string[]>> = {
      ja: ['実験を選んだときは、何を見ながら進めるかが「見どころ」として出て、結末と伸びの上限は伏せてあります', `すぐに見たいときは、\`${TEXTS.ja.veil.reveal}\` を押します。条件を変えても、出ます`, '足りるかを出します。結末を伏せている間は、これも伏せてあります', '開いた画面では、結末を伏せません', '\n| 実験 | 分かること |\n'],
      en: ['choose an experiment, a “Look for” text tells you what to check as you step, and the outcome and the limit on growth are hidden', `press \`${TEXTS.en.veil.reveal}\`. It also appears when you change a condition`, 'While the outcome is hidden, this is hidden too', 'The outcome is not hidden there, even if it was hidden when you made the link', '\n| Experiment | What it shows |\n'],
    };
    for (const language of BOTH) {
      expect(SAID[language].filter((each) => !readme(language).includes(each))).toEqual([]);
      expect(readme(language)).not.toMatch(/いつも出します|What to look for|always shows how much/);
    }
  });

  it('動作を確かめたものと、スマートフォンの実機では確かめていないことを書く（REL-05、P53）', () => {
    for (const language of BOTH) expect(readme(language)).toContain(TESTED[language]);
  });

  it('本物の会社との違い（要件 2.2、BIZ-01・06）と、仮の値であること、予測・診断・助言をしないことを書く（GEN-04）', () => {
    for (const word of ['**仮の値**', '実在の会社のものではありません', '給料や家賃などの固定費、税、利息、できあがった品物の在庫、設備投資、手形、振込の手数料、納品の遅れ、開発の途中で受け取る代金、貸し倒れは、計算しません', '代金が遅れるのは、選んだ 1 件だけで、後で必ず全部入り、利息は付かないと決めています。2 件以上の遅れや、一部だけの入金は、計算しません。遅れても、売上と利益は、納品したときに数えたまま変えません', '売上と利益は、納品したときに、一度に数えます', '取引先の会社の現金も、計算しません', '点数や順位はありません', '実際の会社のデータを読み込むことも、帳簿を書き出すことも、できません', '入金が先、支払いが後', '足した元手は、返しません', '36 か月の中だけ', '予測したり、診断したりする道具ではありません', '経営や融資の助言もしません', '同じ 1 つの計算', 'サーバーに送りません']) expect(sectionOf('ja', 3)).toContain(word);
    for (const word of ['**made up**', 'do not describe a real company', 'Fixed costs such as wages and rent, taxes, interest, inventory of finished goods, capital investment, promissory notes, bank transfer fees, late deliveries, payments along the way and bad debts are left out', 'Only the money for 1 order that you choose can be late. It is assumed that all of it comes in later, with no interest. Delays of 2 or more orders and partial payments are not calculated. Even when money is late, sales and profit stay as they were counted at the delivery', 'Sales and profit are counted all at once, at the delivery', 'The cash of the suppliers and customers is not calculated', 'no score or ranking', 'cannot load the data of a real company or export the books', 'money is assumed to come in before it goes out', 'never paid back', 'over 36 months only', 'not a tool for forecasting or diagnosing', 'no business or lending advice', 'one and the same calculation', 'not sent to a server']) expect(sectionOf('en', 3)).toContain(word);
    // 売上を数える時期の決まりは、元の基準の名前と項と、読める所へのリンクを付ける。項は、案内と同じ（REL-02、BIZ-10。設計書 6.11）
    const [asbj, ifrs] = ['https://www.asb-j.jp/jp/wp-content/uploads/sites/4/lease_20240913_12.pdf', 'https://eur-lex.europa.eu/eli/reg/2016/1905/oj'];
    expect(sectionOf('ja', 3)).toContain(`実際の会計では、契約や作るものによって、進み具合に応じて数えることもあります（[企業会計基準第 29 号（収益認識に関する会計基準）](${asbj}) の 38・39・41 項、[IFRS 15](${ifrs}) の 35・38・39 項）。`);
    expect(sectionOf('en', 3)).toContain(`In real accounting, depending on the contract and on what is made, sales can also be counted in line with progress ([ASBJ Statement No. 29](${asbj}) in Japan, paragraphs 38, 39 and 41, and [IFRS 15](${ifrs}), paragraphs 35, 38 and 39).`);
    // 入らないおそれのある代金の決まりも、同じ（REL-06、BIZ-16。設計書 8.11）
    const [asbj10, ifrs9] = ['https://www.asb-j.jp/jp/wp-content/uploads/sites/4/ecl20261016_02.pdf', 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/'];
    expect(sectionOf('ja', 3)).toContain(`実際の会計では、入らないおそれのある分を見積もって、まだ入金されていない売上から引き、費用にすることもあります（[企業会計基準第 10 号（金融商品に関する会計基準）](${asbj10}) の 14・28 項、[IFRS 9](${ifrs9}) の 5.5.1・5.5.8・5.5.15 項）。`);
    expect(sectionOf('en', 3)).toContain(`In real accounting, the part that may never come in can also be estimated, taken off the sales not yet paid for, and counted as an expense ([ASBJ Statement No. 10](${asbj10}) in Japan, paragraphs 14 and 28, and [IFRS 9](${ifrs9}), paragraphs 5.5.1, 5.5.8 and 5.5.15).`);
  });
});

describe('README に書いた数（HLP-04）', () => {
  const runOf = (id: ExperimentId, growth?: number, repayMonth?: number): Run => {
    const { conditions } = EXPERIMENTS.find((each) => each.id === id)!;
    return createRun({ ...conditions, growth: growth === undefined ? conditions.growth : growth * MAN, loan: conditions.loan && { ...conditions.loan, repayMonth: repayMonth ?? conditions.loan.repayMonth } });
  };
  const shortOf = (run: Run): TransactionRecord => run.records[run.firstShortage!]!;
  const profitOf = ({ state: { balances } }: TransactionRecord): number => balances.sales - balances.costOfSales;
  const lowestOf = (id: ExperimentId): { readonly lowest: string; readonly months: readonly number[] } => {
    const ending = endingOf(runOf(id));
    if (ending.kind !== 'enough') throw new Error(`足りない: ${id}`);
    return { lowest: man(ending.lowest), months: ending.months };
  };
  const NUMBER: Readonly<Record<Language, RegExp>> = {
    ja: /[0-9]|[一二三四五六七八九十半倍]/,
    en: /[0-9]|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|first|second|third|half|once|twice|both)\b/i,
  };
  /** 数と関わらない言い回しと、題名。画面の名前は、上のテストで比べている */
  const USUAL: Readonly<Record<Language, RegExp>> = {
    ja: /Z80|1 命令ずつ|1 ビートずつ|取引を 1 件ずつ|1 か月ずつ|注文 1 件が 1 行|同じ 1 つの計算|一部だけ/g,
    en: /Z80|one (?:instruction|beat|event) at a time|by one (?:event|month)|each order is one row|one and the same|first steps|the first event|are both in Japanese/g,
  };

  /** 5 つの実験に共通の伸び。すぐ下で、条件と比べる */
  const GROWS: Readonly<Record<Language, string>> = { ja: '毎月 30 ずつ増え', en: 'Sales grow by 30 every month' };

  it('どれも、計算と決まりから求めた値と同じで、確かめていない数が無い。実験や写真を取り違えていない', () => {
    const flat = lowestOf('flat-1'), limit = lowestOf('limit-1');
    const short = shortOf(runOf('growing-1'));
    const { due, short: missing } = short.shortage!;
    const { sales, costOfSales } = short.state.balances;
    const total = man(short.state.balances.capital + sales - costOfSales);
    const over = shortOf(runOf('limit-1', 21));
    const { conditions: borrowing } = EXPERIMENTS.find(({ id }) => id === 'loan-1')!;
    const { amount, borrowMonth, repayMonth } = borrowing.loan!;
    const repaid = runOf('loan-1').records.find(({ kind }) => kind === 'repay')!;
    const sooner = shortOf(runOf('loan-1', undefined, repayMonth - 1));
    // どの実験も、同じ標準の会社から、伸びのほかは、1 つの条件だけを変える。「長い開発で前金をもらう」は、「開発が長い会社」から変える。どの納品でも、利益が出る
    for (const { id, conditions } of EXPERIMENTS) {
      expect([id, conditions.capital, conditions.firstSales, conditions.costRate]).toEqual([id, STANDARD.capital, STANDARD.firstSales, STANDARD.costRate]);
      const from = id === 'long-advance-1' ? EXPERIMENTS.find((each) => each.id === 'long-1')!.conditions : STANDARD;
      expect(Object.keys(conditions).filter((key) => key !== 'growth' && JSON.stringify(conditions[key as 'loan']) !== JSON.stringify(from[key as 'loan'])).length).toBeLessThanOrEqual(1);
      expect(runOf(id).records.filter(({ kind }) => kind === 'deliver').every((each, i, all) => profitOf(each) > (i === 0 ? 0 : profitOf(all[i - 1]!)))).toBe(true);
    }
    expect([STANDARD.receiptLag, STANDARD.paymentLag, STANDARD.developmentMonths]).toEqual([2, 0, 1]);
    // 開発が長い会社。月末の現金は、3 か月目までだけ、横ばいの会社より多い
    const [long, level] = [runOf('long-1'), runOf('flat-1')];
    const stopped = shortOf(long);
    const months = long.conditions.developmentMonths;
    const longTotal = man(stopped.state.balances.capital + profitOf(stopped));
    const cashIn = ({ records }: Run, month: number): number => records.filter((each) => each.month === month).at(-1)!.state.balances.cash;
    expect([1, 2, 3, 4].map((month) => cashIn(long, month) > cashIn(level, month))).toEqual([true, true, true, false]);
    const [ahead, share] = [lowestOf('long-advance-1').lowest, EXPERIMENTS.find(({ id }) => id === 'long-advance-1')!.conditions.advanceRate];
    expect(['growing-1', 'early-receipt-1', 'advance-1', 'late-payment-1', 'loan-1'].map((id) => EXPERIMENTS.find((each) => each.id === id)!.conditions.growth)).toEqual(Array.from({ length: 5 }, () => 30 * MAN));
    // 代金が 1 件だけ遅れる会社。月末の現金が横ばいの会社と違うのは、予定の月だけ
    const [first1, sixth1] = [runOf('delay-first-1'), runOf('delay-sixth-1')];
    const halted = shortOf(first1);
    const lateIn = ({ records }: Run): TransactionRecord => records.find(({ kind }) => kind === 'receive-late')!;
    const [lateMonth, backMonth] = [lateIn(sixth1).month - 1, lateIn(sixth1).month];
    expect([halted.month, lateIn(first1).month, endingOf(sixth1).kind, man(profitOf(halted))]).toEqual([3, 4, 'enough', man(profitOf(level.records.filter(({ month }) => month === 3).at(-1)!))]);
    expect(Array.from({ length: 36 }, (_, i) => i + 1).filter((month) => cashIn(sixth1, month) !== cashIn(level, month))).toEqual([lateMonth]);
    // 写真 4: 「前」の、同じ所（3 か月目の支払いの前）の現金。1 か月目の代金は、予定どおり入っている
    const paidFirst = level.records.findIndex(({ month, kind }) => month === halted.month && kind === 'pay-cost'), cashBefore = level.records[paidFirst - 1]!.state.balances.cash;
    // 写真 2: 「入金を早める」の 6 か月目の終わり
    const after = runOf('early-receipt-1').records.filter(({ month }) => month === 6).at(-1)!;
    const [early, deposit] = [lowestOf('early-receipt-1').lowest, lowestOf('advance-1').lowest];
    const { advanceRate } = EXPERIMENTS.find(({ id }) => id === 'advance-1')!.conditions;
    const [capital, first, rate] = [man(STANDARD.capital), man(STANDARD.firstSales), STANDARD.costRate];
    const marks = limit.months;

    // 置いた所ごとに比べる。表は 1 行ずつ、写真の説明は 1 枚ずつ、ほかは文のまま。別の実験や、別の写真のものと取り違えても、落ちる
    type Place = ExperimentId | 'short' | 'compare' | 'long' | 'late' | 'rest';
    const words: Readonly<Record<Language, Readonly<Record<Place, readonly string[]>>>> = {
      ja: {
        short: [`「伸びる会社」が、${short.month} か月目に、現金が足りなくなって止まった`, `足した線が ${total} まで上がり、現金の線は ${man(short.shortage!.cash)} で`, `「${man(missing)} 足りない」とある。右に`, '3 つの表が並ぶ'],
        compare: ['「入金を早める」を、6 か月目の終わりまで進めて、「伸びる会社」と比べている', `「前」が ${short.month} か月目に丸の付いた ✕ で止まり、「後」の現金の線は ${man(after.state.balances.cash)} で`, `「前」が「${man(missing)} 足りない」、「後」が ${early} とある`],
        long: [`「開発が長い会社」が、${stopped.month} か月目に、現金が足りなくなって止まった`, `足した線が ${longTotal} まで上がり、現金の線は ${man(stopped.shortage!.cash)} まで下がって`, `「${man(stopped.shortage!.short)} 足りない」とある。右の解説に`],
        late: [`「1 か月目の代金の遅れ」が、${halted.month} か月目に、現金が足りなくなって止まった`, `1 か月目の注文の棒が、予定の月末を示す白い縦の線を過ぎて、${lateIn(first1).month} か月目まで続き、「+${man(lateIn(first1).amount)} 遅れ」とある`, `利益の累計は「前」も「後」も ${man(profitOf(halted))} で、現金は「前」が ${man(cashBefore)}、「後」が ${man(halted.shortage!.cash)} とある`],
        'flat-1': [`売上は毎月 ${first}。現金は ${flat.months[0]} か月目の月末に ${flat.lowest} まで減り`],
        'growing-1': [`売上が${GROWS.ja}る。**${short.month} か月目に、${man(due)} の支払いに ${man(missing)} 足りない。** そのときの利益の累計は ${man(profitOf(short))} で、まだ入金されていない売上が ${man(short.state.balances.receivable)} ある`],
        'limit-1': [`毎月 20 ずつなら、${marks.join('・')} か月目の月末の現金がちょうど ${limit.lowest} になるが、支払える。21 ずつだと、${over.month} か月目に ${man(over.shortage!.short)} 足りない`],
        'early-receipt-1': [`${GROWS.ja}ても、代金が翌月末に入れば足りる。月末の現金は、いちばん少ないときで ${early} |`],
        'advance-1': [`${GROWS.ja}ても、売上の ${advanceRate}% を先に受け取れば足りる。月末の現金は、いちばん少ないときで ${deposit} |`],
        'late-payment-1': [`${GROWS.ja}ても、原価を翌月末に払えば足りる。ただし、支払いを待ってもらった分のすき間が、取引先へ移るだけで、勧める方法ではない |`],
        'loan-1': [`${GROWS.ja}る会社が、${borrowMonth} か月目に ${man(amount)} を借りて、${repayMonth} か月目に返す。返した後の現金は ${man(repaid.state.balances.cash)}。${sooner.month} か月目に返すと、${man(sooner.shortage!.short)} 足りない`],
        'long-1': [`注文は毎月 ${first} のままで、受けてから納品まで ${months} か月かかる。月末の現金は、3 か月目までは、横ばいの会社より多い。**${stopped.month} か月目に、${man(stopped.shortage!.due)} の支払いに ${man(stopped.shortage!.short)} 足りない。** そのときの利益の累計は ${man(profitOf(stopped))} で、作りかけの注文にかけた原価が ${man(stopped.state.balances.workInProgress)} ある`],
        'long-advance-1': [`同じ ${months} か月の開発でも、注文のときに代金の ${share}% を受け取れば足りる。月末の現金は、いちばん少ないときで ${ahead} |`],
        'delay-first-1': [`| ${TEXTS.ja.experiments['delay-first-1']} |`, `売上は毎月 ${first} で、${first1.conditions.delay!.deal} か月目の代金だけが、1 か月遅れて入る。**${halted.month} か月目に、${man(halted.shortage!.due)} の支払いに ${man(halted.shortage!.short)} 足りない。** そのときの利益の累計は ${man(profitOf(halted))} で、横ばいの会社と同じ。遅れた ${man(lateIn(first1).amount)} は、${lateIn(first1).month} か月目に全部入る |`],
        'delay-sixth-1': [`| ${TEXTS.ja.experiments['delay-sixth-1']} |`, `${sixth1.conditions.delay!.deal} か月目の代金だけが、1 か月遅れて入る。${lateMonth} か月目の月末の現金は、横ばいの会社の ${man(cashIn(level, lateMonth))} に対して ${man(cashIn(sixth1, lateMonth))} まで減るが、足りる。${backMonth} か月目には、どちらも ${man(cashIn(sixth1, backMonth))} になる`],
        rest: [TESTED.ja, `${EXPERIMENTS.length} の実験`, '36 か月の終わりまで進むと', '動く会社は 1 つで', `初めの元手が ${capital}、初めの月の売上が ${first}、原価が売上の ${rate}% で、注文を受けた月に納品し、代金は翌々月末に入り、原価は当月末に払います`, '36 か月の中だけ', '進み具合に応じて数えることもあります（[企業会計基準第 29 号（収益認識に関する会計基準）] の 38・39・41 項、[IFRS 15] の 35・38・39 項）', '選んだ 1 件だけで', '2 件以上の遅れ', '（[企業会計基準第 10 号（金融商品に関する会計基準）] の 14・28 項、[IFRS 9] の 5.5.1・5.5.8・5.5.15 項）', '一度に数えます', 'Node.js 22.12 以上（23 と 25 を除く）', 'Node.js 24 で動かせます'],
      },
      en: {
        short: [`The screen of “Growing sales”, stopped in month ${short.month} because cash has run short`, `has risen to ${total}, the cash line is at ${man(short.shortage!.cash)}`, `marked “${man(missing)} short”`, 'and the three statements'],
        compare: ['“Getting paid sooner”, at the end of month 6, compared with “Growing sales”', `stop at a circled ✕ in month ${short.month}, while the cash line of “after” goes on at ${man(after.state.balances.cash)}`, `“${man(missing)} short” for “before” and ${early} for “after”`],
        long: [`The screen of “Long projects”, stopped in month ${stopped.month} because cash has run short`, `has risen to ${longTotal}, the cash line has fallen to ${man(stopped.shortage!.cash)}`, `marked “${man(stopped.shortage!.short)} short”`],
        late: [`The screen of “Month 1 paid late”, stopped in month ${halted.month} because cash has run short`, `the bar for the order of month 1 runs past the white vertical line at the end of the planned month and on to month ${lateIn(first1).month}, and is marked “+${man(lateIn(first1).amount)} late”`, `total profit is ${man(profitOf(halted))} for both “before” and “after”, while cash is ${man(cashBefore)} for “before” and ${man(halted.shortage!.cash)} for “after”`],
        'flat-1': [`Sales stay at ${first} a month. Cash falls to ${flat.lowest} at the end of month ${flat.months[0]}`],
        'growing-1': [`${GROWS.en}. **In month ${short.month}, the company is ${man(missing)} short for a payment of ${man(due)}.** Its total profit is ${man(profitOf(short))} at that point, and ${man(short.state.balances.receivable)} of its sales have not been paid for yet`],
        'limit-1': [`With growth of 20 a month, cash is exactly ${limit.lowest} at the end of months ${marks.join(' and ')}, but every payment is made. With growth of 21, the company is ${man(over.shortage!.short)} short in month ${over.month}`],
        'early-receipt-1': [`${GROWS.en}, but there is enough cash when customers pay at the end of the next month. The lowest month-end cash is ${early} |`],
        'advance-1': [`${GROWS.en}, but there is enough cash when customers pay ${advanceRate}% in advance. The lowest month-end cash is ${deposit} |`],
        'late-payment-1': [`${GROWS.en}, but there is enough cash when the company pays its costs at the end of the next month. But the part of the gap that the suppliers wait for has only moved to them. This is not a recommendation |`],
        'loan-1': [`${GROWS.en}. The company borrows ${man(amount)} in month ${borrowMonth} and repays it in month ${repayMonth}, which leaves ${man(repaid.state.balances.cash)} of cash. If it repays in month ${sooner.month}, it is ${man(sooner.shortage!.short)} short`],
        'long-1': [`Orders stay at ${first} a month, and each takes ${months} months from the order to the delivery. Month-end cash is higher than with flat sales up to month 3. **In month ${stopped.month}, the company is ${man(stopped.shortage!.short)} short for a payment of ${man(stopped.shortage!.due)}.** Its total profit is ${man(profitOf(stopped))} at that point, and ${man(stopped.state.balances.workInProgress)} of its costs belong to orders that are still in progress`],
        'long-advance-1': [`Each order takes the same ${months} months, but there is enough cash when customers pay ${share}% with the order. The lowest month-end cash is ${ahead} |`],
        'delay-first-1': [`| ${TEXTS.en.experiments['delay-first-1']} |`, `Sales stay at ${first} a month, and only the money for month ${first1.conditions.delay!.deal} comes in a month late. **In month ${halted.month}, the company is ${man(halted.shortage!.short)} short for a payment of ${man(halted.shortage!.due)}.** Its total profit is ${man(profitOf(halted))} at that point, the same as with flat sales. All of the late ${man(lateIn(first1).amount)} comes in, in month ${lateIn(first1).month} |`],
        'delay-sixth-1': [`| ${TEXTS.en.experiments['delay-sixth-1']} |`, `Only the money for month ${sixth1.conditions.delay!.deal} comes in a month late. Cash at the end of month ${lateMonth} falls to ${man(cashIn(sixth1, lateMonth))}, against ${man(cashIn(level, lateMonth))} with flat sales, but there is enough. At the end of month ${backMonth}, both have ${man(cashIn(sixth1, backMonth))}`],
        rest: [TESTED.en, 'the eleven experiments', 'the end of the 36 months', 'Only one company runs', 'Eleven experiments', `starts with ${capital} of capital in cash. Its sales are ${first} in the first month, and its costs are ${rate}% of sales. It delivers in the month of the order. Customers pay at the end of the second month after the delivery`, 'units of ¥10,000', 'over 36 months only', 'counted all at once', '([ASBJ Statement No. 29] in Japan, paragraphs 38, 39 and 41, and [IFRS 15], paragraphs 35, 38 and 39)', 'for 1 order that you choose', 'of 2 or more orders', '([ASBJ Statement No. 10] in Japan, paragraphs 14 and 28, and [IFRS 9], paragraphs 5.5.1, 5.5.8 and 5.5.15)', 'Node.js 22.12 or later (except 23 and 25)', 'run it with Node.js 24.'],
      },
    };
    expect([flat.months.length, STANDARD.costRate, sooner.shortage!.payment, EXPERIMENTS.length, first1.conditions.delay!.months, sixth1.conditions.delay!.months]).toEqual([1, 80, 'repay', 11, 1, 1]);
    const conditionsOf = (id: ExperimentId): Conditions => EXPERIMENTS.find((each) => each.id === id)!.conditions;
    expect([conditionsOf('early-receipt-1').receiptLag, conditionsOf('late-payment-1').paymentLag, endingOf(runOf('late-payment-1')).kind]).toEqual([1, 1, 'enough']);

    /** 置いた所。表の行は実験の名前で、写真の説明はファイルの名前で決める */
    const placeOf = (line: string, language: Language): Place => {
      const photo = /^!\[.*\]\(docs\/images\/(short|compare|long|late)-/.exec(line)?.[1];
      return photo === 'short' || photo === 'compare' || photo === 'long' || photo === 'late' ? photo : (EXPERIMENTS.find(({ id }) => line.startsWith(`| ${TEXTS[language].experiments[id]} |`))?.id ?? 'rest');
    };
    /** 正しくない所。書いてあるはずの文が無いか、確かめていない数が残っている */
    const wrongIn = (language: Language, source: string): readonly string[] => {
      const lines = source.replaceAll(/```[\s\S]*?```/g, '').split('\n').map((line) => [placeOf(line, language), line.replaceAll(/\]\([^)\s]+\)|<https:[^>]+>/g, ']')] as const);
      return (Object.keys(words[language]) as Place[]).flatMap((where) => {
        const here = lines.filter(([each]) => each === where).map(([, line]) => line);
        const missed = words[language][where].filter((word) => !here.some((line) => line.includes(word)));
        const left = here.map((line) => words[language][where].reduce((now, word) => now.replaceAll(word, ''), line).replace(/`[^`]+`/g, '').replace(USUAL[language], '')).filter((line) => NUMBER[language].test(line));
        return [...(where !== 'rest' && here.length !== 1 ? ['1 行でない'] : []), ...missed, ...left].map((what) => `${where}: ${what}`);
      });
    };
    for (const language of BOTH) {
      const text = readme(language);
      expect(wrongIn(language, text)).toEqual([]);
      // どの 2 つの実験の説明、どの 2 枚の写真の説明を取り違えても、見つける
      const lines = text.split('\n');
      const at = lines.flatMap((line, i) => (placeOf(line, language) === 'rest' ? [] : [i]));
      expect(at).toHaveLength(EXPERIMENTS.length + 4);
      const bodyOf = (line: string): RegExpExecArray => /^(\| [^|]+ \| |!\[)(.*?)( \||\]\(docs\/.*)$/.exec(line)!;
      for (const i of at) {
        for (const j of at.filter((each) => each > i && lines[each]![0] === lines[i]![0])) {
          const [one, other] = [bodyOf(lines[i]!), bodyOf(lines[j]!)];
          const swapped = lines.map((line, k) => (k === i ? one[1]! + other[2]! + one[3]! : k === j ? other[1]! + one[2]! + other[3]! : line)).join('\n');
          expect(new Set(wrongIn(language, swapped).map((what) => what.split(':')[0])), `${lines[i]!} ⇔ ${lines[j]!}`).toEqual(new Set([placeOf(lines[i]!, language), placeOf(lines[j]!, language)]));
        }
      }
    }
  });
});

describe('README のコードと、ライセンス（REL-01・03）', () => {
  /** README に書いた動かし方。型を外して動かせる Node.js が要る */
  const RUN = 'node --import ./prototypes/phase1/hooks.mjs example.ts';
  it.skipIf(Number(process.versions.node.split('.')[0]) < 24)('コードの例は、2 つの言語で同じで、書いてある動かし方で、書いてあるとおりに動く', () => {
    const code = (language: Language): string => /```ts\n([\s\S]*?)```/.exec(readme(language))![1]!;
    const bare = (language: Language): string => code(language).replace(/ *\/\/.*$/gm, '');
    expect(bare('ja')).toBe(bare('en'));
    for (const language of BOTH) expect(readme(language)).toContain(`\`\`\`sh\n${RUN}\n\`\`\``);
    // リポジトリに example.ts を置く代わりに、同じ場所から、文字のまま渡す
    const { stdout, stderr } = spawnSync(process.execPath, [...RUN.split(' ').slice(1, -1), '--input-type=module-typescript', '--eval', code('en')], { cwd: place(''), encoding: 'utf8' });
    expect(stderr).toBe('');
    expect(stdout.trim().split('\n')).toEqual([
      "{ payment: 'pay-cost', due: 1280000, cash: 1160000, short: 120000 }",
      '[ { deal: 2, amount: 1300000 }, { deal: 3, amount: 1600000 } ]',
      '780000',
      "{ kind: 'limit', growth: 200000, isShortAbove: true }",
    ]);
    // 後ろに書いた説明の数は、増やす額、進める件数、利益の累計だけ
    const numbers = (language: Language): readonly string[] => [...code(language).matchAll(/\/\/ (.*)$/gm)].flatMap(([, note]) => note!.match(/\d+(?:,\d{3})*(?: 万円| 件)?/g) ?? []);
    expect([bare('en').includes('growth: 300_000'), numbers('ja'), numbers('en')]).toEqual([true, ['30 万円', '1 件', '780000'], ['300,000', '780000']]);
  });

  it('Node.js の版と、ライセンス', () => {
    const { engines, license } = JSON.parse(readFileSync(place('package.json'), 'utf8')) as { engines: { node: string }; license: string };
    expect([engines.node, license]).toEqual(['^22.12.0 || ^24.0.0 || >=26.0.0', 'MIT']);
    expect(readFileSync(place('LICENSE'), 'utf8')).toMatch(/^MIT License\n\nCopyright \(c\) 2026 rex0220\n/);
  });
});
