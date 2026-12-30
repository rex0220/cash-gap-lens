import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createRun, type Run, STANDARD, type TransactionRecord } from '../src/engine';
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

describe('README（GEN-04、REL-02）', () => {
  it('2 つの言語で、組み立てと、リンクの先がそろう', () => {
    expect(shapeOf(readme('ja'))).toEqual(shapeOf(readme('en')));
    expect(shapeOf(readme('en')).length).toBeGreaterThan(30);
    const shared = (language: Language): readonly string[] => links(readme(language)).filter((link) => !/^README|^docs\/images\//.test(link));
    expect([...shared('ja')].sort()).toEqual([...shared('en')].sort());
    expect(shared('en')).toContain('https://rex0220.github.io/cash-gap-lens/');
    expect(BOTH.map((language) => links(readme(language)).filter((link) => link.startsWith('README')))).toEqual([['README.md'], ['README.ja.md']]);
  });

  it('リポジトリの中へのリンクと、その言語の写真 2 枚が、実際にある', () => {
    for (const language of BOTH) {
      const inside = links(readme(language)).filter((link) => !link.startsWith('https:'));
      expect(inside.filter((link) => !existsSync(place(link)))).toEqual([]);
      expect(inside.filter((link) => link.startsWith('docs/images/'))).toEqual(['short', 'compare'].map((name) => `docs/images/${name}-${language}.png`));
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
      const { 'growing-1': growing, 'early-receipt-1': early } = t.experiments;
      expect(new Set(quoted)).toEqual(new Set([growing, early, t.gap.short('12'), ...(language === 'ja' ? ['すき間', '前', '後'] : ['gap', 'what if', 'before', 'after'])]));
      expect(text).not.toMatch(/モデル|見本|初めて|唯一|おすすめ|\bmodels?\b|\bsamples?\b|for the first time|the only\b/i);
      expect(text).not.toMatch(/統計|調査によ|件数|白書|法律|税法|statistic|survey|according to|\blaws?\b|regulation/i);
      // 倒産の話は、同じではないことだけ
      expect(text.split('\n').filter((line) => /倒産|bankrupt/i.test(line))).toEqual([expect.stringMatching(/同じではありません|is not the same as bankruptcy/)]);
    }
  });

  it('本物の会社との違い（要件 2.2、BIZ-01・06）と、仮の値であること、予測・診断・助言をしないことを書く（GEN-04）', () => {
    for (const word of ['**仮の値**', '実在の会社のものではありません', '給料や家賃などの固定費、税、利息、在庫、設備投資、手形、入金の遅れや貸し倒れ', '取引先の会社の現金も、計算しません', '入金が先、支払いが後', '足した元手は、返しません', '36 か月の中だけ', '予測したり、診断したりする道具ではありません', '経営や融資の助言もしません', '同じ 1 つの計算', 'サーバーに送りません']) expect(sectionOf('ja', 3)).toContain(word);
    for (const word of ['**made up**', 'do not describe a real company', 'Fixed costs such as wages and rent, taxes, interest, inventory, capital investment, promissory notes, late payments and bad debts', 'The cash of the suppliers and customers is not calculated', 'money is assumed to come in before it goes out', 'never paid back', 'over 36 months only', 'not a tool for forecasting or diagnosing', 'no business or lending advice', 'one and the same calculation', 'not sent to a server']) expect(sectionOf('en', 3)).toContain(word);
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
    en: /[0-9]|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|half|once|twice|both)\b/i,
  };
  /** 数と関わらない言い回しと、題名。画面の名前は、上のテストで比べている */
  const USUAL: Readonly<Record<Language, RegExp>> = {
    ja: /Z80|1 命令ずつ|1 ビートずつ|取引を 1 件ずつ|1 か月ずつ|注文 1 件が 1 行|同じ 1 つの計算/g,
    en: /Z80|one (?:instruction|beat|event) at a time|by one (?:event|month)|each order is one row|one and the same|first steps|the first event|are both in Japanese/g,
  };

  it('どれも、計算と決まりから求めた値と同じで、確かめていない数が無い', () => {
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
    // 7 つの実験は、どれも同じ標準の会社から、1 つの条件だけを変える。どの月も黒字
    for (const { id, conditions } of EXPERIMENTS) {
      expect([id, conditions.capital, conditions.firstSales, conditions.costRate]).toEqual([id, STANDARD.capital, STANDARD.firstSales, STANDARD.costRate]);
      expect(Object.keys(conditions).filter((key) => key !== 'growth' && JSON.stringify(conditions[key as 'loan']) !== JSON.stringify(STANDARD[key as 'loan'])).length).toBeLessThanOrEqual(1);
      expect(runOf(id).records.filter(({ kind }) => kind === 'deliver').every((each, i, all) => profitOf(each) > (i === 0 ? 0 : profitOf(all[i - 1]!)))).toBe(true);
    }
    expect([STANDARD.receiptLag, STANDARD.paymentLag]).toEqual([2, 0]);
    expect(['growing-1', 'early-receipt-1', 'advance-1', 'late-payment-1', 'loan-1'].map((id) => EXPERIMENTS.find((each) => each.id === id)!.conditions.growth)).toEqual(Array.from({ length: 5 }, () => 30 * MAN));
    // 写真 2: 「入金を早める」の 6 か月目の終わり
    const after = runOf('early-receipt-1').records.filter(({ month }) => month === 6).at(-1)!;
    const [early, deposit] = [lowestOf('early-receipt-1').lowest, lowestOf('advance-1').lowest];
    const { advanceRate } = EXPERIMENTS.find(({ id }) => id === 'advance-1')!.conditions;
    const [capital, first, rate] = [man(STANDARD.capital), man(STANDARD.firstSales), STANDARD.costRate];
    const marks = limit.months;

    const words: Readonly<Record<Language, readonly string[]>> = {
      ja: [
        `が、${short.month} か月目に、現金が足りなくなって止まった`, `足した線が ${total} まで上がり、現金の線は ${man(short.shortage!.cash)} で`, `「${man(missing)} 足りない」とある。右に`, '3 つの表が並ぶ', `${EXPERIMENTS.length} つの実験`,
        `初めの元手が ${capital}、初めの月の売上が ${first}、原価が売上の ${rate}% で`,
        `売上は毎月 ${first}。現金は ${flat.months[0]} か月目の月末に ${flat.lowest} まで減り`,
        `**${short.month} か月目に、${man(due)} の支払いに ${man(missing)} 足りない。** そのときの利益の累計は ${man(profitOf(short))} で、まだ入金されていない売上が ${man(short.state.balances.receivable)} ある`, '毎月 30 ずつ増え',
        `毎月 20 ずつなら、${marks.join('・')} か月目の月末の現金がちょうど ${limit.lowest} になる`, `21 ずつだと、${over.month} か月目に ${man(over.shortage!.short)} 足りない`,
        `翌月末に入れば足りる。月末の現金は、いちばん少ないときで ${early} |`, `売上の ${advanceRate}% を先に受け取れば足りる。月末の現金は、いちばん少ないときで ${deposit} |`,
        `${borrowMonth} か月目に ${man(amount)} を借りて、${repayMonth} か月目に返す。返した後の現金は ${man(repaid.state.balances.cash)}。${sooner.month} か月目に返すと、${man(sooner.shortage!.short)} 足りない`,
        `6 か月目の終わりまで進めて`, `「前」が ${short.month} か月目に丸の付いた ✕ で止まり、「後」の現金の線は ${man(after.state.balances.cash)} で`, `「前」が「${man(missing)} 足りない」、「後」が ${early} とある`,
        '36 か月の中だけ', 'Node.js 22.12 以上（23 と 25 を除く）', 'Node.js 24 で動かせます',
      ],
      en: [
        `stopped in month ${short.month} because cash has run short`, `has risen to ${total}, the cash line is at ${man(short.shortage!.cash)}`, `marked “${man(missing)} short”`, 'and the three statements', 'the seven experiments', 'Seven experiments',
        `starts with ${capital} of capital in cash. Its sales are ${first} in the first month, and its costs are ${rate}% of sales. Customers pay at the end of the second month after the delivery`, 'units of ¥10,000',
        `Sales stay at ${first} a month. Cash falls to ${flat.lowest} at the end of month ${flat.months[0]}`,
        `**In month ${short.month}, the company is ${man(missing)} short for a payment of ${man(due)}.** Its total profit is ${man(profitOf(short))} at that point, and ${man(short.state.balances.receivable)} of its sales`, 'Sales grow by 30 every month',
        `With growth of 20 a month, cash is exactly ${limit.lowest} at the end of months ${marks.join(' and ')}`, `With growth of 21, the company is ${man(over.shortage!.short)} short in month ${over.month}`,
        `at the end of the next month. The lowest month-end cash is ${early} |`, `pay ${advanceRate}% in advance. The lowest month-end cash is ${deposit} |`,
        `borrows ${man(amount)} in month ${borrowMonth} and repays it in month ${repayMonth}, which leaves ${man(repaid.state.balances.cash)} of cash. If it repays in month ${sooner.month}, it is ${man(sooner.shortage!.short)} short`,
        'at the end of month 6, compared', `stop at a circled ✕ in month ${short.month}, while the cash line of “after” goes on at ${man(after.state.balances.cash)}`, `“${man(missing)} short” for “before” and ${early} for “after”`,
        'over 36 months only', 'Node.js 22.12 or later (except 23 and 25)', 'run it with Node.js 24.',
      ],
    };
    expect([flat.months.length, STANDARD.costRate, sooner.shortage!.payment]).toEqual([1, 80, 'repay']);
    for (const language of BOTH) {
      const text = readme(language).replaceAll(/```[\s\S]*?```/g, '').replaceAll(/\]\([^)\s]+\)|<https:[^>]+>/g, ']');
      expect(words[language].filter((word) => !text.includes(word))).toEqual([]);
      const left = text.split('\n').map((line) => words[language].reduce((now, word) => now.replaceAll(word, ''), line).replace(/`[^`]+`/g, '').replace(USUAL[language], '')).filter((line) => NUMBER[language].test(line));
      expect(left).toEqual([]);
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
      "{ kind: 'limit', growth: 200000 }",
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
