import { expect, it } from 'vitest';
import { type Conditions, createRun, type Run } from '../src/engine';
import { explain } from '../src/explain';
import { EXPERIMENTS } from '../src/samples';
import { type Language, man } from '../src/text';
import { ENDS } from './helpers';
import { check, FLAT, LANGUAGES, LATES, LONGS, written } from './stories';

// 解説の文の中の金額と、前金があるときの「代金の残り」を、役割ごとに読み取り、条件から別に求めたものと比べる（UI-03・04・16・24・26、BIZ-08・09・11・13、設計書 6.12・8.12）。
// 2 つの言語で別々に、すべての記録で見る。2 つの言語の数がそろうことだけを見ると、両方が同じだけ誤ったときに見逃す（2F-01）

type Roles = Readonly<Record<string, string>>;

/** 役割と、その金額を書いた所。同じ役割は、2 つの言語で同じ名前にする */
const PLACES: Readonly<Record<Language, Readonly<Record<string, RegExp>>>> = {
  ja: {
    元手: /^元手（[^）]+）(?:は )?(\S+?)(?: 万円を、現金で用意した|。現金は無い)。/m,
    初めの額: /^(?:売上|注文)は、1 か月目が (\S+) 万円で、/m,
    受注の額: /^(\S+) 万円の注文。/m,
    前金の額: /% の (\S+) 万円を、先に受け取った。/,
    開発の額: /この月は (\S+) 万円の原価がかかった。/,
    納品の売上: /^売上 (\S+) から原価/m,
    納品の原価: /から原価 (\S+) を引いた/,
    納品の利益: /を引いた (\S+) 万円が、利益になった。/,
    納品の後に入る代金: /^代金(?:の残り)? (\S+) が入る(?:のは|予定は)、/m,
    納品した分の原価: /^原価 (\S+) (?:は、これまで仕掛品|を払うのは、)/m,
    入金の額: /^(\S+) 万円が入金された。/m,
    借りた額: /^(\S+) 万円を借りた。/m,
    返した額: /^(\S+) 万円を返した。/m,
    払った分の売上: /か月目の売上 (\S+) の原価/,
    払った額: /(?:の原価|に出た原価) (\S+) 万円を払った。/,
    待ってもらっている額: /待ってもらっている (\S+)（買掛金）/,
    足りない額: /現金が (\S+) 足りず、/,
    払うはずの額: /(?:貸し手に返す|仕入れ先に払う) (\S+) 万円に対し、/,
    足りないときの現金: /万円に対し、現金は (\S+?)。/,
    足りないときの利益: /ここまでの利益の累計は (\S+) で、黒字のまま。/,
    足した元手: /^足りない (\S+) 万円を、元手に足した。/m,
    入らない額: /^(\S+) 万円は、遅れて、/m,
    不足のときの入っていない代金: /か月目に入る予定の (\S+) が、まだ入っていない。/,
    支払えた月の入っていない代金: /^\d+ か月目の代金(?:の残り)? (\S+) は、まだ入っていない。/m,
    支払えたわけの借りた額: /この月に (\S+) を借りたので、支払えた。/,
  },
  en: {
    元手: /^(?:It has|Its capital \([^)]+\) is) (\S+?)(?: of capital \([^)]+\) in cash|\. It has no cash)\./m,
    初めの額: /^(?:Sales|Orders) are (\S+) in month 1 and /m,
    受注の額: /^An order for (\S+)\. /m,
    前金の額: /% of the order, (\S+), in advance\./,
    開発の額: /^This month cost (\S+) for /m,
    納品の売上: /^Sales of (\S+) minus costs/m,
    納品の原価: /minus costs of (\S+) added/,
    納品の利益: / added (\S+) to profit\./,
    納品の後に入る代金: /^The (?:remaining )?(\S+) (?:comes in|is due) at /m,
    納品した分の原価: /^The cost of (\S+) (?:was kept as work in progress|goes out at) /m,
    入金の額: /^The customer paid (\S+)\. /m,
    借りた額: /^The company borrowed (\S+)\. /m,
    返した額: /^The company repaid (\S+)\. /m,
    払った分の売上: / sales of (\S+)\./,
    払った額: /^The company paid (\S+), the costs? of /m,
    待ってもらっている額: /now waiting for (\S+) \(accounts payable\)\./,
    足りない額: /^(?:Month \d+: )?(\S+) short\. /m,
    払うはずの額: /^It has to pay (?:the lender|the suppliers) (\S+), but /m,
    足りないときの現金: /, but has only (\S+) in cash\./,
    足りないときの利益: /Its total profit so far is (\S+), so it is still profitable\./,
    足した元手: /^The missing (\S+) was added as capital, /m,
    入らない額: /^The (\S+) comes in late, /m,
    不足のときの入っていない代金: /^(\S+), due in month \d+, has not come in yet\./m,
    支払えた月の入っていない代金: /^The (?:remaining )?(\S+) for month \d+ has not come in yet\./m,
    支払えたわけの借りた額: /because it borrowed (\S+) this month\./,
  },
};
/** 「代金の残り」か、ただの「代金」かを書いた所 */
const RESTS: Readonly<Record<Language, Readonly<Record<string, RegExp>>>> = {
  ja: {
    納品の残り: /^代金(の残り)? \S+ が入る(?:のは|予定は)、/m,
    入金の残り: /代金(の残り)?が入った。/,
    支払いの残り: /^(?:その|\d+ か月目の売上の).*代金(の残り)?(?:が入るのは|は)、/m,
    始まりの残り: /代金(の残り)?だけは、予定より/,
    入らない残り: /代金(の残り)?が入らない。/,
    支払えた月の残り: /^\d+ か月目の代金(の残り)? \S+ は、まだ入っていない。/m,
  },
  en: {
    納品の残り: /^The (remaining )?\S+ (?:comes in|is due) at /m,
    入金の残り: /Received (?:(the rest)|payment) for /,
    支払いの残り: /^The (rest of the )?money for /m,
    始まりの残り: /^Only the (rest of the )?money for /m,
    入らない残り: /: The (rest of the )?money for .+ did not come in\./,
    支払えた月の残り: /^The (remaining )?\S+ for month \d+ has not come in yet\./m,
  },
};

const sorted = (roles: Roles): Roles => Object.fromEntries(Object.entries(roles).sort(([a], [b]) => (a < b ? -1 : 1)));

function rolesIn(text: string, language: Language): Roles {
  const roles: Record<string, string> = {};
  for (const [role, place] of Object.entries(PLACES[language])) {
    const said = place.exec(text)?.[1];
    if (said !== undefined) roles[role] = said;
  }
  for (const [role, place] of Object.entries(RESTS[language])) {
    const found = place.exec(text);
    if (found !== null) roles[role] = found[1] === undefined ? '代金' : '残り';
  }
  return sorted(roles);
}

/** 取引の種類と月から、条件だけを使って求めた、役割ごとの金額。帳簿から取るのは、足りないときの、払う前の現金だけ */
function rolesOf({ conditions, records }: Run, position: number): Roles {
  const { capital, firstSales, growth, costRate, advanceRate, developmentMonths: d, receiptLag, paymentLag, loan, delay } = conditions;
  const { month, kind, shortage } = records[position]!;
  const isLong = d > 1;
  const sales = (order: number): number => firstSales + growth * (order - 1);
  const cost = (order: number): number => (sales(order) * costRate) / 100;
  const advance = (order: number): number => (sales(order) * advanceRate) / 100;
  /** その月に出た原価。作っている注文の、1 か月分の合計。端数は、注文ごとに、最後の月に入れる */
  const costIn = (when: number): number => {
    let sum = 0;
    for (let order = Math.max(1, when - d + 1); order <= when; order += 1) {
      const each = Math.floor(cost(order) / d / 100) * 100;
      sum += order + d - 1 === when ? cost(order) - each * (d - 1) : each;
    }
    return sum;
  };
  const delivered = month - d + 1; // この月に納品する注文を受けた月
  const paid = month - receiptLag - d + 1; // この月に入金される注文を受けた月
  const rest = (order: number): number => sales(order) - advance(order); // 後から入る代金
  const dueMonth = delay && delay.deal + d - 1 + receiptLag; // 遅れる代金の、予定の月
  const word = advanceRate > 0 ? '残り' : '代金';
  const yen = (amounts: Readonly<Record<string, number>>): Roles => Object.fromEntries(Object.entries(amounts).map(([role, amount]) => [role, man(amount)]));
  /** 遅れた月を、足さずに支払えたときに、最後の支払いに書くもの（P64）。借りなければ足りなかったかは、借りる前の現金から、この月の支払いを引いて見る */
  const managed = (): Roles => {
    const mine = records.filter((each) => each.month === month);
    if (month !== dueMonth || mine.at(-1)!.position !== position || mine.some((each) => each.kind === 'shortage')) return {};
    const borrowed = mine.find((each) => each.kind === 'borrow');
    const payments = mine.filter((each) => each.kind === 'pay-cost' || each.kind === 'repay').reduce((sum, { amount }) => sum + amount, 0);
    const needed = borrowed !== undefined && records[borrowed.position - 1]!.state.balances.cash < payments;
    return { ...yen({ 支払えた月の入っていない代金: rest(delay!.deal), ...(needed ? { 支払えたわけの借りた額: loan!.amount } : {}) }), 支払えた月の残り: word };
  };
  switch (kind) {
    case 'start':
      return { ...yen({ 元手: capital, 初めの額: firstSales }), ...(delay === null ? {} : { 始まりの残り: word }) };
    case 'order':
      return yen({ 受注の額: sales(month) });
    case 'advance':
      return yen({ 前金の額: advance(month) });
    case 'work':
      return yen({ 開発の額: costIn(month) });
    case 'deliver':
      return { ...yen({ 納品の売上: sales(delivered), 納品の原価: cost(delivered), 納品の利益: sales(delivered) - cost(delivered), 納品の後に入る代金: rest(delivered), 納品した分の原価: cost(delivered) }), 納品の残り: word };
    case 'receive':
      return { ...yen({ 入金の額: rest(paid) }), 入金の残り: word };
    case 'receive-late':
      return { ...yen({ 入金の額: rest(delay!.deal) }), 入金の残り: word };
    case 'late':
      return { ...yen({ 入らない額: rest(delay!.deal) }), 入らない残り: word };
    case 'borrow':
      return yen({ 借りた額: loan!.amount });
    case 'repay':
      return { ...yen({ 返した額: loan!.amount }), ...managed() };
    case 'pay-cost': {
      const newest = month - paymentLag; // 原価が出た月に受けた注文
      const isIn = newest + receiptLag + (newest === delay?.deal ? delay.months : 0) <= month; // 代金が、もう入っている。1 か月の会社では、「の残り」を付けない
      return { ...yen({ 払った額: costIn(month - paymentLag), ...(isLong ? {} : { 払った分の売上: sales(month - paymentLag) }), ...(paymentLag === 0 ? {} : { 待ってもらっている額: costIn(month) }) }), 支払いの残り: isLong || !isIn ? word : '代金', ...managed() };
    }
    case 'shortage':
    case 'top-up': {
      const at = kind === 'shortage' ? position : position - 1;
      const [cash, due] = [records[at - 1]!.state.balances.cash, (shortage ?? records[at]!.shortage)!.payment === 'repay' ? loan!.amount : costIn(month - paymentLag)];
      if (kind === 'top-up') return yen({ 足した元手: due - cash });
      let profit = 0;
      for (let order = 1; order <= delivered; order += 1) profit += sales(order) - cost(order);
      return yen({ 足りない額: due - cash, 払うはずの額: due, 足りないときの現金: cash, ...(profit === 0 ? {} : { 足りないときの利益: profit }), ...(dueMonth !== null && dueMonth <= month && month < dueMonth + delay!.months ? { 不足のときの入っていない代金: rest(delay!.deal) } : {}) });
    }
  }
}

const COMPANIES: readonly Conditions[] = [...ENDS.filter((_, index) => index % 5 === 0), ...LONGS, ...LATES, ...EXPERIMENTS.map(({ conditions }) => conditions), FLAT];

it('どの会社の、どの取引でも、文の中の金額と「代金の残り」が、役割ごとに、条件から求めたものと同じ。日本語と英語で別々に見る', () => {
  const seen = new Set<string>();
  for (const conditions of COMPANIES) {
    const run = createRun(conditions);
    const size = conditions.developmentMonths > 1 ? '長い' : '1 か月';
    run.records.forEach((_, position) => {
      const [story, expected] = [explain(run, position, null), sorted(rolesOf(run, position))];
      for (const [role, value] of Object.entries(expected)) seen.add(role in RESTS.ja ? `${size} ${role} ${value}` : `${size} ${role}`);
      for (const language of LANGUAGES) check({ language, position, ...rolesIn(written(story, language), language) }, { language, position, ...expected });
    });
  }
  // どの役割も、1 か月の会社と長い会社の、どちらでも見ている。開発の額は長い会社だけ、払った分の売上は 1 か月の会社だけに出る
  const sizes = (roles: readonly string[]): readonly string[] => roles.flatMap((role) => [`1 か月 ${role}`, `長い ${role}`]);
  const all = [...sizes(Object.keys(PLACES.ja)), ...sizes(Object.keys(RESTS.ja).flatMap((role) => [`${role} 残り`, `${role} 代金`]))];
  expect([...seen].sort()).toEqual(all.filter((each) => each !== '1 か月 開発の額' && each !== '長い 払った分の売上').sort());
  expect([Object.keys(PLACES.en), Object.keys(RESTS.en)]).toEqual([Object.keys(PLACES.ja), Object.keys(RESTS.ja)]);
});
