import { expect, it } from 'vitest';
import { type Conditions, createRun, type Run } from '../src/engine';
import { explain } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { type Language, man } from '../src/text';
import { ENDS } from './helpers';
import { check, FLAT, LANGUAGES, LATES, LONGS, written } from './stories';

// 解説の文の中の月を、役割ごとに読み取り、記録から別に求めたものと比べる（UI-03・04・16・24・26、BIZ-08・09・11・13、設計書 6.12・8.12）。
// 2 つの言語で別々に、すべての記録で見る。数の集まりだけを比べると、月どうしの取り違えを見逃す（2E-04）

type Roles = Readonly<Record<string, number | string | null>>;

/** 月の書き方。`この月`・`this month` は、いまの月 */
const [JA, EN] = ['(この月|\\d+ か月目)', '(this month|month \\d+)'];
/** 役割と、その月を書いた所。同じ役割は、2 つの言語で同じ名前にする */
const PLACES: Readonly<Record<Language, Readonly<Record<string, RegExp>>>> = {
  ja: {
    題の月: /^(\d+ か月目)・/,
    納品する月: /納品するのは、(\d+ か月目)。/,
    初めの納品の月: /初めの納品は (\d+ か月目)。/,
    利益が出始める月: /(\d+ か月目)より前の月の利益は 0/,
    出た分を払う月: new RegExp(`原価がかかった。払うのは、${JA}の月末。`),
    納品した注文: /・(\d+ か月目)の注文を納品した。/,
    代金が入る月: new RegExp(`が入るのは、${JA}の月末。それまでは、売掛金`),
    原価を払う月: new RegExp(`を払うのは、${JA}の月末。それまでは、買掛金`),
    入金された注文: new RegExp(`・${JA}の(?:注文の)?代金(?:の残り)?が入った。`),
    入金された注文を納品した月: new RegExp(`利益が増えないのは、${JA}に納品したときに`),
    返す月: /(\d+ か月目)の月末に返す/,
    払った売上: /^(\d+ か月目)の売上 \S+ の原価 \S+ 万円を払った。/m,
    遅れる注文: /^(\d+ か月目)の(?:注文の)?代金(?:の残り)?だけは、予定より/m,
    始まりに書く遅れ: /だけは、予定より (\d+) か月遅れて入る。/,
    納品に書く予定の月: new RegExp(`が入る予定は、${JA}の月末。でも`),
    納品に書く遅れ: /の月末。でも (\d+) か月遅れて、/,
    納品に書く入る月: /か月遅れて、(\d+ か月目)の月末に入る。それまでは、売掛金/,
    代金の入らない注文: new RegExp(`・${JA}の(?:注文の)?代金(?:の残り)?が入らない。`),
    遅れて入る月: /万円は、遅れて、(\d+ か月目)の月末に入る。/,
    入らない代金を納品した月: new RegExp(`^予定は、この月の月末だった。売上と利益は、${JA}に納品したときに`, 'm'),
    入金に書く予定の月: /^予定の (\d+ か月目)から、/m,
    入金に書く遅れ: /^予定の \d+ か月目から、(\d+) か月遅れて入った。/m,
    不足に書く予定の月: /^(\d+ か月目)に入る予定の \S+ が、まだ入っていない。/m,
    不足に書く入る月: /まだ入っていない。入るのは、この後の (\d+ か月目)の月末。/,
    支払えた月の遅れた注文: /^(\d+ か月目)の代金(?:の残り)? \S+ は、まだ入っていない。/m,
    代金を書いた売上: /^(\d+ か月目)の売上の代金/m,
    払った原価が出た月: new RegExp(`^${JA}に出た原価 \\S+ 万円を払った。`, 'm'),
    いちばん新しい注文: /^その(?:中でいちばん新しい)? (\d+ か月目)の注文の代金/m,
    払った分の代金が入る月: /代金(?:の残り)?が入るのは、(\d+ か月目)の月末。払うほうが、/,
    何か月早いか: /払うほうが、(\d+) か月早い。/,
    合計の月: /^(\d+ か月目)の合計: /m,
  },
  en: {
    題の月: /^(Month \d+): /,
    納品する月: /It will be delivered in (month \d+)\./,
    初めの納品の月: /so the first delivery is in (month \d+)\./,
    利益が出始める月: /so profit is 0 before (month \d+)\./,
    出た分を払う月: new RegExp(`in progress\\. It goes out at the end of ${EN}\\.`),
    納品した注文: /: Delivered the (month \d+) order\./,
    代金が入る月: new RegExp(`comes in at the end of ${EN}\\. Until then, it is accounts receivable`),
    原価を払う月: new RegExp(`goes out at the end of ${EN}\\. Until then, it is accounts payable`),
    入金された注文: new RegExp(`: Received (?:payment|the rest) for (?:the )?${EN}(?: order)?\\.`),
    入金された注文を納品した月: new RegExp(`because it was counted at the delivery (?:in )?${EN}\\.`),
    返す月: /It is repaid at the end of (month \d+) /,
    払った売上: /^The company paid \S+, the cost of the (month \d+) sales of /m,
    遅れる注文: /^Only the (?:rest of the )?money for (?:the order of )?(month \d+) comes in/m,
    始まりに書く遅れ: / comes in (\d+) months? later than planned\./,
    納品に書く予定の月: new RegExp(` is due at the end of ${EN}, but`),
    納品に書く遅れ: /, but it comes (\d+) months? late, /,
    納品に書く入る月: /late, at the end of (month \d+)\. Until then, it is accounts receivable/,
    代金の入らない注文: new RegExp(`: The (?:rest of the )?money for (?:the )?${EN}(?: order)? did not come in\\.`),
    遅れて入る月: / comes in late, at the end of (month \d+)\./,
    入らない代金を納品した月: new RegExp(`^It was due at the end of this month\\. Sales and profit stay as they were counted at the delivery (?:in )?${EN}\\.`, 'm'),
    入金に書く予定の月: /^It was due in (month \d+), and came/m,
    入金に書く遅れ: /, and came (\d+) months? late\./,
    不足に書く予定の月: /^\S+, due in (month \d+), has not come in yet\./m,
    不足に書く入る月: /has not come in yet\. It comes in later, at the end of (month \d+)\./,
    支払えた月の遅れた注文: /^The (?:remaining )?\S+ for (month \d+) has not come in yet\./m,
    代金を書いた売上: /money for the (month \d+) sales (?:comes in|has already)/,
    払った原価が出た月: new RegExp(`^The company paid \\S+, the costs of ${EN}\\.`, 'm'),
    いちばん新しい注文: /^The (?:rest of the )?money for (?:the newest of them, )?the (month \d+) order/m,
    払った分の代金が入る月: /comes in at the end of (month \d+)\. The costs? went out /,
    何か月早いか: /The costs? went out (\d+) months? earlier\./,
    合計の月: /^(Month \d+) in total: /m,
  },
};
/** 月でない役割。もう入っているか、36 か月の中では入らないか、納品しないか */
const SAID: Readonly<Record<Language, readonly (readonly [role: string, words: RegExp, value: string])[]>> = {
  ja: [['払った分の代金が入る月', /代金(?:の残り)?は、もう入っている。/, 'in'], ['払った分の代金が入る月', /代金(?:の残り)?は、36 か月の中では、入らない。/, 'beyond'], ['納品する月', /36 か月の中では、納品しない。/, 'beyond']],
  en: [['払った分の代金が入る月', / has already come in\./, 'in'], ['払った分の代金が入る月', / does not come in within the 36 months\./, 'beyond'], ['納品する月', /It is not delivered within the 36 months,/, 'beyond']],
};

/** 文から読み取った、役割ごとの月 */
function rolesIn(text: string, language: Language, month: number): Roles {
  const roles: Record<string, number | string> = {};
  for (const [role, place] of Object.entries(PLACES[language])) {
    const said = place.exec(text)?.[1];
    if (said !== undefined) roles[role] = /\d/.test(said) ? Number(/\d+/.exec(said)![0]) : month;
  }
  for (const [role, words, value] of SAID[language]) if (words.test(text)) roles[role] = role in roles ? '2 通りに書いてある' : value;
  return roles;
}

/** 記録と条件から、別に求めた、役割ごとの月。受けた月から数えるほかに、36 か月の中のものは、記録の月とも合わせる */
function rolesOf({ conditions, records }: Run, position: number): Roles {
  const { developmentMonths: d, receiptLag, paymentLag, loan, delay } = conditions;
  const { month, kind, deal } = records[position]!;
  const isLong = d > 1;
  const due = (order: number): number => order + d - 1 + receiptLag; // 予定の月（BIZ-10）
  const [delivered, paid] = [(order: number): number => order + d - 1, (order: number): number => due(order) + (order === delay?.deal ? delay.months : 0)];
  const roles: Record<string, number | string> = {};
  if (month > 0) roles['題の月'] = month;
  if (month > 0 && records[position + 1]?.month !== month) roles['合計の月'] = month;
  if (kind === 'start' && isLong) roles['初めの納品の月'] = roles['利益が出始める月'] = d;
  if (kind === 'order' && isLong) roles['納品する月'] = delivered(month) > 36 ? 'beyond' : delivered(month);
  if (kind === 'work') roles['出た分を払う月'] = month + paymentLag;
  if (kind === 'deliver') {
    if (isLong) roles['納品した注文'] = deal!;
    else roles['原価を払う月'] = month + paymentLag;
    if (deal !== delay?.deal) roles['代金が入る月'] = month + receiptLag;
    else [roles['納品に書く予定の月'], roles['納品に書く遅れ'], roles['納品に書く入る月']] = [due(deal), delay.months, paid(deal)];
  }
  if (kind === 'start' && delay) [roles['遅れる注文'], roles['始まりに書く遅れ']] = [delay.deal, delay.months];
  if (kind === 'late') [roles['代金の入らない注文'], roles['遅れて入る月'], roles['入らない代金を納品した月']] = [delay!.deal, paid(delay!.deal), delivered(delay!.deal)];
  if (kind === 'receive-late') [roles['入金に書く予定の月'], roles['入金に書く遅れ']] = [due(delay!.deal), delay!.months];
  // 予定の月の前の不足と、入った後の不足には、書かない（UI-26）
  if (kind === 'shortage' && delay && due(delay.deal) <= month && month < paid(delay.deal)) [roles['不足に書く予定の月'], roles['不足に書く入る月']] = [due(delay.deal), paid(delay.deal)];
  const isManaged = delay !== null && month === due(delay.deal) && records[position + 1]?.month !== month && ['pay-cost', 'repay'].includes(kind) && !records.some((each) => each.month === month && each.kind === 'shortage');
  if (isManaged) roles['支払えた月の遅れた注文'] = delay.deal;
  if (isManaged && kind === 'pay-cost' && !isLong) roles['代金を書いた売上'] = month - paymentLag;
  if (kind === 'receive' || kind === 'receive-late') [roles['入金された注文'], roles['入金された注文を納品した月']] = [deal!, delivered(deal!)];
  if (kind === 'borrow') roles['返す月'] = loan!.repayMonth;
  if (kind === 'pay-cost') {
    const newest = month - paymentLag; // 原価が出た月に受けた注文
    if (isLong) roles['払った原価が出た月'] = roles['いちばん新しい注文'] = newest;
    else roles['払った売上'] = newest;
    const money = paid(newest);
    roles['払った分の代金が入る月'] = money <= month ? 'in' : isLong && money > 36 ? 'beyond' : money;
    if (money > month && !(isLong && money > 36)) roles['何か月早いか'] = money - month;
  }
  return roles;
}

const sorted = (roles: Roles): Roles => Object.fromEntries(Object.entries(roles).sort(([a], [b]) => (a < b ? -1 : 1)));
const COMPANIES: readonly Conditions[] = [...ENDS.filter((_, index) => index % 5 === 0), ...LONGS, ...LATES, ...EXPERIMENTS.map(({ conditions }) => conditions), FLAT];

it('どの会社の、どの取引でも、文の中の月が、役割ごとに、記録から求めたものと同じ。日本語と英語で別々に見る', () => {
  const seen = new Set<string>();
  for (const conditions of COMPANIES) {
    const run = createRun(conditions);
    run.records.forEach(({ month }, position) => {
      const [story, expected] = [explain(run, position, null), sorted(rolesOf(run, position))];
      for (const [role, value] of Object.entries(expected)) seen.add(typeof value === 'string' ? `${role} ${value}` : role);
      for (const language of LANGUAGES) check({ language, position, ...sorted(rolesIn(written(story, language), language, month)) }, { language, position, ...expected });
    });
  }
  // どの役割も、どこかで見ている
  expect([...seen].sort()).toEqual([...Object.keys(PLACES.ja), '払った分の代金が入る月 in', '払った分の代金が入る月 beyond', '納品する月 beyond'].sort());
  expect(Object.keys(PLACES.en)).toEqual(Object.keys(PLACES.ja));
});

it('「開発を進める」の内訳と、払った注文の数・まだ納品していない数が、注文ごとに別に求めたものと同じ（P40、BIZ-09・11）', () => {
  const counts = new Set<string>();
  for (const conditions of [...LONGS, ...LATES.filter(({ developmentMonths }) => developmentMonths > 1)]) {
    const run = createRun(conditions);
    const { developmentMonths: d, firstSales, growth, costRate, paymentLag } = conditions;
    /** その注文の、受けてから `n` か月目の原価 */
    const costOf = (deal: number, n: number): number => {
      const whole = ((firstSales + growth * (deal - 1)) * costRate) / 100;
      const each = whole / d - ((whole / d) % 100);
      return Math.round(n < d ? each : whole - each * (d - 1));
    };
    for (const { kind, month, amount, position } of run.records) {
      if (kind !== 'work' && kind !== 'pay-cost') continue;
      const cost = kind === 'work' ? month : month - paymentLag;
      const orders = Array.from({ length: Math.min(d, cost) }, (_, index) => Math.max(1, cost - d + 1) + index);
      const [ja, en] = LANGUAGES.map((language) => written(explain(run, position, null), language)) as [string, string];
      check(orders.reduce((sum, deal) => sum + costOf(deal, cost - deal + 1), 0), amount);
      if (kind === 'work') {
        const [line, other] = [/内訳は、(.+)。$/m.exec(ja)?.[1] ?? null, /by order: (.+)\.$/m.exec(en)?.[1] ?? null];
        const parts = orders.map((deal) => [deal, man(costOf(deal, cost - deal + 1))]);
        check([line?.split('、').map((each) => /^(\d+) か月目(?:の注文)?が (\S+)$/.exec(each)?.slice(1)), other?.split(', ').map((each) => /^(\S+) for (?:the order of )?month (\d+)$/.exec(each)?.slice(1).reverse())], orders.length === 1 ? [undefined, undefined] : [parts, parts].map((each) => each.map(([deal, yen]) => [String(deal), yen])));
        check([ja.includes(`作っている ${orders.length} 件の注文`), en.includes(`for ${orders.length} order${orders.length === 1 ? '' : 's'} in progress`), /spent/.test(en)], [true, true, false]);
        continue;
      }
      const open = orders.filter((deal) => deal + d - 1 > month).length;
      const state = open === 0 ? 'done' : open === orders.length ? 'open' : 'some';
      counts.add(state);
      const said = { done: ['もう納品している。', 'delivered already.'], open: ['まだ納品していない。', orders.length === 1 ? 'not delivered yet.' : 'none delivered yet.'], some: [`そのうち ${open} 件は、まだ納品していない。`, `${open} of them not delivered yet.`] }[state];
      check([ja.includes(`${orders.length} 件の注文の分で、`), en.includes(`They are for ${orders.length} order${orders.length === 1 ? '' : 's'}, `), ja.includes(said[0]!), en.includes(said[1]!)], [true, true, true, true]);
    }
  }
  expect([...counts].sort()).toEqual(['done', 'open', 'some']);
});
