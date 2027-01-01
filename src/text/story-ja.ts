// 解説の、日本語の文（UI-03・04・16・24・26、設計書 5.10・6.9・8.9）。金額の単位は、文の中に「万円」と書く。
// 専門の言葉には、初めて出る所で、かっこに短い説明を付ける（GEN-05）。良し悪しと、勧める言葉は書かない（GEN-04・EXP-01）。
import type { Kind } from '../engine';
import type { Managed, Pair, Scene, Split, Turn } from '../explain';
import { man } from './format';
import type { StoryText, Told } from './story';

const pair = ({ before, after }: Pair): string => `（前 ${man(before)}、後 ${man(after)}）`;
/** 月末の言い方。いまの月なら「この月」 */
const monthEnd = (month: number, now: number): string => `${month === now ? 'この月' : `${month} か月目`}の月末`;

/** 前金があれば、後から入るのは、代金の残り */
const money = (hasAdvance: boolean): string => `代金${hasAdvance ? 'の残り' : ''}`;
const grows = (growth: number): string => (growth === 0 ? 'その後も毎月同じ' : `毎月 ${man(growth)} 万円ずつ増える`);
/** 待ってもらっている額（EXP-01） */
const waits = (waiting: { readonly amount: number; readonly hasGap: boolean } | null): readonly string[] =>
  waiting === null ? [] : [`いま支払いを待ってもらっている ${man(waiting.amount)}（買掛金）の分だけ、${waiting.hasGap ? 'すき間は小さい。その分が取引先へ移っただけで、' : '現金が多い。その分、'}取引先の入金は 1 か月遅くなる。`];

function scene(s: Scene): Told {
  switch (s.kind) {
    case 'start':
      return {
        title: '会社を始めた',
        first: s.capital > 0 ? `元手（会社に入れたお金）${man(s.capital)} 万円を、現金で用意した。元手は、利益ではない。` : '元手（会社に入れたお金）は 0。現金は無い。',
        rest: [
          ...(s.developmentMonths === 1
            ? [`売上は、1 か月目が ${man(s.firstSales)} 万円で、${grows(s.growth)}。原価（仕入れ先に払う代金）は売上の ${s.costRate}% なので、毎月、必ず利益が出る。`]
            : [
                `注文は、1 か月目が ${man(s.firstSales)} 万円で、${grows(s.growth)}。受けてから納品まで ${s.developmentMonths} か月かかるので、初めの納品は ${s.developmentMonths} か月目。`,
                `原価（仕入れ先に払う代金）は注文の額の ${s.costRate}% で、${s.developmentMonths} か月に分けて出る。どの注文にも必ず利益が出るが、数えるのは納品した月なので、${s.developmentMonths} か月目より前の月の利益は 0。`,
                '売上と利益は、納品したときに、一度に数える（仮の決まり）。実際の会計では、進み具合に応じて数えることもある。',
              ]),
          '月末は、入金を先、支払いを後にする（仮の決まり）。',
          ...(s.late === null ? [] : [`${s.late.deal} か月目の${s.developmentMonths === 1 ? '' : '注文の'}${money(s.late.hasAdvance)}だけは、予定より ${s.late.months} か月遅れて入る。`]),
          `数字は、すべて仮のもの。固定費・税・利息・${s.developmentMonths === 1 ? '在庫' : 'できあがった品物の在庫'}は入れていない。自分の会社の予測や診断には使えない。`,
        ],
      };
    case 'order':
      return { title: '注文を受けた', first: `${man(s.sales)} 万円の注文。まだ納品していないので、利益も現金も変わらない。`, rest: !s.isLong ? [] : [s.deliverMonth === null ? '36 か月の中では、納品しない。それでも、この月から毎月、原価が出る。' : `納品するのは、${s.deliverMonth} か月目。それまで毎月、原価が出る。`] };
    case 'advance':
      return { title: '前金が入った。現金だけが増えた', first: `注文の ${s.rate}% の ${man(s.amount)} 万円を、先に受け取った。まだ納品していないので、売上ではなく、前受金（納品の前に受け取った代金）になる。`, rest: [] };
    case 'work':
      return { title: '開発を進めた。利益も現金も動かない', first: `作っている ${s.parts.length} 件の注文に、この月は ${man(s.amount)} 万円の原価がかかった。払うのは、${monthEnd(s.payMonth, s.month)}。`, rest: ['まだ納品していないので、費用には数えない。仕掛品（作りかけのものに、かけた原価）とする。', ...(s.parts.length === 1 ? [] : [`この月の原価の内訳は、${s.parts.map(({ deal, amount }, index) => `${deal} か月目${index === 0 ? 'の注文' : ''}が ${man(amount)}`).join('、')}。`])] };
    case 'deliver':
      return {
        title: `${s.isLong ? `${s.deal} か月目の注文を` : ''}納品した。利益だけが増えた`,
        first: `売上 ${man(s.sales)} から原価 ${man(s.cost)} を引いた ${man(s.profit)} 万円が、利益になった。現金は動いていない。`,
        rest: [
          `${money(s.hasAdvance)} ${man(s.rest)} が入る${s.late === 0 ? `のは、${monthEnd(s.receiveMonth, s.month)}` : `予定は、${monthEnd(s.receiveMonth - s.late, s.month)}。でも ${s.late} か月遅れて、${s.receiveMonth} か月目の月末に入る`}。それまでは、売掛金（まだ入金されていない売上）。`,
          s.isLong ? `原価 ${man(s.cost)} は、これまで仕掛品（作りかけのものに、かけた原価）として持っていた分。納品したので、費用（売上原価）になった。` : `原価 ${man(s.cost)} を払うのは、${monthEnd(s.payMonth, s.month)}。それまでは、買掛金（まだ払っていない代金）。`,
        ],
      };
    case 'late':
      return {
        title: `${s.deal === s.month ? 'この月' : `${s.deal} か月目`}の${s.isLong ? '注文の' : ''}${money(s.hasAdvance)}が入らない。利益も現金も動かない`,
        first: `${man(s.amount)} 万円は、遅れて、${s.receiveMonth} か月目の月末に入る。`,
        rest: [
          `予定は、この月の月末だった。売上と利益は、${s.deliverMonth === s.month ? 'この月' : `${s.deliverMonth} か月目`}に納品したときに数えたまま、変わらない。代金が入るまで、売掛金（まだ入金されていない売上）として残る。`,
          '代金は、後で必ず全部入る（仮の決まり）。実際の会計では、入らないおそれのある分を、見積もって費用にすることもある。',
        ],
      };
    case 'receive-late':
    case 'receive': {
      const named = (month: number): string => (month === s.month ? 'この月' : `${month} か月目`);
      return {
        title: `${named(s.deal)}の${s.isLong ? '注文の' : ''}${money(s.hasAdvance)}が入った。現金だけが増えた`,
        first: `${man(s.amount)} 万円が入金された。利益が増えないのは、${named(s.deliverMonth)}に納品したときに、もう数えたため。`,
        rest: s.late === 0 ? [] : [`予定の ${s.month - s.late} か月目から、${s.late} か月遅れて入った。`],
      };
    }
    case 'borrow':
      return { title: '借りた。現金だけが増えた', first: `${man(s.amount)} 万円を借りた。借りたお金は、利益ではない。${s.repayMonth} か月目の月末に返す（利息は、計算に入れていない）。`, rest: [] };
    case 'pay-cost': {
      const { later, waiting } = s;
      const sales = s.isApart ? `${s.deal} か月目の売上` : 'その売上';
      return {
        title: '原価を払った。現金だけが減った',
        first: `${s.deal} か月目の売上 ${man(s.sales)} の原価 ${man(s.amount)} 万円を払った。`,
        rest: [
          later === null ? `${sales}の代金は、もう入っている。` : `${sales}の${money(later.hasAdvance)}が入るのは、${later.receiveMonth} か月目の月末。払うほうが、${later.months} か月早い。`,
          ...waits(waiting),
        ],
      };
    }
    case 'pay-work': {
      const { orders, undelivered, newest } = s;
      const all = orders === 1 ? '' : 'どれも、';
      const its = `${orders === 1 ? 'その' : 'その中でいちばん新しい'} ${newest.deal} か月目の注文の${money(newest.hasAdvance)}`;
      return {
        title: '原価を払った。現金だけが減った',
        first: `${s.costMonth === s.month ? 'この月' : `${s.costMonth} か月目`}に出た原価 ${man(s.amount)} 万円を払った。${orders} 件の注文の分で、${undelivered === 0 ? `${all}もう納品している` : undelivered === orders ? `${all}まだ納品していない` : `そのうち ${undelivered} 件は、まだ納品していない`}。`,
        rest: [
          newest.receiveMonth === 'in' ? `${its}は、もう入っている。` : newest.receiveMonth === 'beyond' ? `${its}は、36 か月の中では、入らない。` : `${its}が入るのは、${newest.receiveMonth} か月目の月末。払うほうが、${newest.receiveMonth - s.month} か月早い。`,
          ...waits(s.waiting),
        ],
      };
    }
    case 'repay':
      return { title: '借りたお金を返した。現金だけが減った', first: `${man(s.amount)} 万円を返した。返しても、利益は減らない。`, rest: [] };
    case 'shortage':
      return {
        title: `現金が ${man(s.short)} 足りず、${s.payment === 'repay' ? '借りたお金を返せない' : '支払えない'}`,
        first: `${s.payment === 'repay' ? '貸し手に返す' : '仕入れ先に払う'} ${man(s.due)} 万円に対し、現金は ${man(s.cash)}。`,
        rest: [...(s.overdue === null ? [] : [`${s.overdue.dueMonth} か月目に入る予定の ${man(s.overdue.amount)} が、まだ入っていない。入るのは、この後の ${s.overdue.receiveMonth} か月目の月末。`]), `${s.profit === 0 ? 'まだ 1 件も納品していないので、売上も利益も 0' : `ここまでの利益の累計は ${man(s.profit)} で、黒字のまま`}。支払っていないので、帳簿は動かない。`],
      };
    case 'top-up':
      return { title: `${s.payment === 'repay' ? '返済' : '原価の支払い'}のために、元手を足した。現金だけが増えた`, first: `足りない ${man(s.amount)} 万円を、元手に足した。足りていたらどうなったかを見るための、仮の続き。足した元手は利益ではなく、返さない。`, rest: [] };
  }
}

const SAME = { always: '利益は、ずっと同じ。', 'so-far': '利益は、ここまで同じ。', now: 'いまの利益の累計は、同じ。' } as const;

/** 分かれ目で、実際に起きたことだけを書く。利益が多いから現金が減った、とは書かない（付録 D.1） */
function split({ what, kind, who, moved, received, profit, isSpread, ...values }: Split, kinds: Readonly<Record<Kind, string>>): string {
  const same = typeof profit === 'string' ? SAME[profit] : '';
  if (kind === 'start') return `初めの元手が「前」と違う${pair(values)}。${same}`;
  /** 代金が、片方だけに入った所（8.9） */
  const isIn = received && `「${received.who === 'before' ? '前' : '後'}」には、ここで${money(received.hasAdvance)} ${man(received.amount)} が入った。「${received.who === 'before' ? '後' : '前'}」は、まだ入っていない。`;
  const happened = isIn ?? (moved === null ? `「${who === 'after' ? '後' : '前'}」だけに、${kinds[kind]}があった。` : `${kinds[kind]}で${what === 'cash' ? '動いた額' : '増えた利益'}が違う${pair(moved)}。`);
  const more = typeof profit === 'object' && profit !== null ? `利益は多い${pair(profit)}のに、払う額も多いので、現金は少ない。` : '';
  return `${what === 'cash' ? '現金' : '利益'}が「前」と分かれた${pair(values)}。${happened}${same}${more}${isSpread ? '原価が後の月に分かれるので、初めは、開発の長いほうの現金が多い。' : ''}`;
}

/** 入れ替わり（EXP-05）。原価を分けたせいで足りなくなる、と読める書き方をしない。代金が入るのも遅いことを、必ず一緒に書く（P35） */
function turn({ since, first, reason, ...values }: Turn): string {
  const who = `「${first === 'before' ? '前' : '後'}」`;
  const reversed = `月末の現金は、ここで「前」と逆になった${pair(values)}。${since === 1 ? '初めは' : `初めて差が付いた ${since} か月目は`}、`;
  if (reason.kind === 'unsure') return `${reversed}${who}が多かった。`;
  return `${reversed}開発の長い${who}が多かった。原価を、何か月かに分けて払うため。でも、納品が遅い分、${money(reason.hasAdvance)}が入るのも遅い。`;
}

/** 代金の入る予定だった月を、支払えたわけ。「残っていた現金で」とは書かない。同じ月に入った前金で足りた会社もある（P64） */
function managed({ deal, amount, hasAdvance, borrowed }: Managed): string {
  const waiting = `${deal} か月目の${money(hasAdvance)} ${man(amount)} は、まだ入っていない。`;
  return waiting + (borrowed === null ? 'それでも、手元にあった現金で支払えた。同じ額、同じ長さの遅れでも、足りるかどうかは、そのときの現金で変わる。' : `この月に ${man(borrowed)} を借りたので、支払えた。`);
}

export const storyJa: StoryText = {
  scene,
  split,
  managed,
  turn,
  heading: (month, title) => `${month === 0 ? '始まり' : `${month} か月目`}・${title}`,
  unsure: 'どの条件のせいかは、ここでは決められない。',
  monthTotal: (month, profit, cash) => `${month} か月目の合計: 利益 ${profit}、現金 ${cash}。`,
  end: '36 か月の終わり。',
};
