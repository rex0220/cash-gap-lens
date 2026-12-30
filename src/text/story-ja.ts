// 解説の、日本語の文（UI-03・04、設計書 5.10）。金額の単位は、文の中に「万円」と書く。
// 専門の言葉には、初めて出る所で、かっこに短い説明を付ける（GEN-05）。良し悪しと、勧める言葉は書かない（GEN-04・EXP-01）。
import type { Kind } from '../engine';
import type { Pair, Scene, Split } from '../explain';
import { man } from './format';
import type { StoryText, Told } from './story';

const pair = ({ before, after }: Pair): string => `（前 ${man(before)}、後 ${man(after)}）`;
/** 月末の言い方。いまの月なら「この月」 */
const monthEnd = (month: number, now: number): string => `${month === now ? 'この月' : `${month} か月目`}の月末`;

function scene(s: Scene): Told {
  switch (s.kind) {
    case 'start':
      return {
        title: '会社を始めた',
        first: s.capital > 0 ? `元手（会社に入れたお金）${man(s.capital)} 万円を、現金で用意した。元手は、利益ではない。` : '元手（会社に入れたお金）は 0。現金は無い。',
        rest: [
          `売上は、1 か月目が ${man(s.firstSales)} 万円で、${s.growth === 0 ? 'その後も毎月同じ' : `毎月 ${man(s.growth)} 万円ずつ増える`}。原価（仕入れ先に払う代金）は売上の ${s.costRate}% なので、毎月、必ず利益が出る。`,
          '月末は、入金を先、支払いを後にする（仮の決まり）。',
          '数字は、すべて仮のもの。固定費・税・利息・在庫は入れていない。自分の会社の予測や診断には使えない。',
        ],
      };
    case 'order':
      return { title: '注文を受けた', first: `${man(s.sales)} 万円の注文。まだ納品していないので、利益も現金も変わらない。`, rest: [] };
    case 'advance':
      return { title: '前金が入った。現金だけが増えた', first: `注文の ${s.rate}% の ${man(s.amount)} 万円を、先に受け取った。まだ納品していないので、売上ではなく、前受金（納品の前に受け取った代金）になる。`, rest: [] };
    case 'work': // 仮の文。長い会社を選べるようにする前に、ほかの文と一緒に仕上げる（設計書 6.13 の 4）
      return { title: '開発を進めた。利益も現金も動かない', first: `作っている ${s.orders} 件の注文に、この月は ${man(s.amount)} 万円の原価がかかった。払うのは、${monthEnd(s.payMonth, s.month)}。`, rest: ['まだ納品していないので、費用には数えない。仕掛品（作りかけのものに、かけた原価）とする。'] };
    case 'deliver':
      return {
        title: '納品した。利益だけが増えた',
        first: `売上 ${man(s.sales)} から原価 ${man(s.cost)} を引いた ${man(s.profit)} 万円が、利益になった。現金は動いていない。`,
        rest: [
          `代金${s.hasAdvance ? 'の残り' : ''} ${man(s.rest)} が入るのは、${monthEnd(s.receiveMonth, s.month)}。それまでは、売掛金（まだ入金されていない売上）。`,
          `原価 ${man(s.cost)} を払うのは、${monthEnd(s.payMonth, s.month)}。それまでは、買掛金（まだ払っていない代金）。`,
        ],
      };
    case 'receive': {
      const isThisMonth = s.deal === s.month;
      return {
        title: `${isThisMonth ? 'この月' : `${s.deal} か月目`}の代金${s.hasAdvance ? 'の残り' : ''}が入った。現金だけが増えた`,
        first: `${man(s.amount)} 万円が入金された。利益が増えないのは、${isThisMonth ? 'この月' : `${s.deal} か月目`}に納品したときに、もう数えたため。`,
        rest: [],
      };
    }
    case 'borrow':
      return { title: '借りた。現金だけが増えた', first: `${man(s.amount)} 万円を借りた。借りたお金は、利益ではない。${s.repayMonth} か月目の月末に返す（利息は、計算に入れていない）。`, rest: [] };
    case 'pay-cost': {
      const { later, waiting } = s;
      return {
        title: '原価を払った。現金だけが減った',
        first: `${s.deal} か月目の売上 ${man(s.sales)} の原価 ${man(s.amount)} 万円を払った。`,
        rest: [
          later === null ? 'その売上の代金は、もう入っている。' : `その売上の代金${later.hasAdvance ? 'の残り' : ''}が入るのは、${later.receiveMonth} か月目の月末。払うほうが、${later.months} か月早い。`,
          ...(waiting === null ? [] : [`いま支払いを待ってもらっている ${man(waiting.amount)}（買掛金）の分だけ、${waiting.hasGap ? 'すき間は小さい。その分が取引先へ移っただけで、' : '現金が多い。その分、'}取引先の入金は 1 か月遅くなる。`]),
        ],
      };
    }
    case 'repay':
      return { title: '借りたお金を返した。現金だけが減った', first: `${man(s.amount)} 万円を返した。返しても、利益は減らない。`, rest: [] };
    case 'shortage':
      return {
        title: `現金が ${man(s.short)} 足りず、${s.payment === 'repay' ? '借りたお金を返せない' : '支払えない'}`,
        first: `${s.payment === 'repay' ? '貸し手に返す' : '仕入れ先に払う'} ${man(s.due)} 万円に対し、現金は ${man(s.cash)}。`,
        rest: [`ここまでの利益の累計は ${man(s.profit)} で、黒字のまま。支払っていないので、帳簿は動かない。`],
      };
    case 'top-up':
      return { title: `${s.payment === 'repay' ? '返済' : '原価の支払い'}のために、元手を足した。現金だけが増えた`, first: `足りない ${man(s.amount)} 万円を、元手に足した。足りていたらどうなったかを見るための、仮の続き。足した元手は利益ではなく、返さない。`, rest: [] };
  }
}

const SAME = { always: '利益は、ずっと同じ。', 'so-far': '利益は、ここまで同じ。', now: 'いまの利益の累計は、同じ。' } as const;

/** 分かれ目で、実際に起きたことだけを書く。利益が多いから現金が減った、とは書かない（付録 D.1） */
function split({ what, kind, who, moved, profit, ...values }: Split, kinds: Readonly<Record<Kind, string>>): string {
  const same = typeof profit === 'string' ? SAME[profit] : '';
  if (kind === 'start') return `初めの元手が「前」と違う${pair(values)}。${same}`;
  const happened = moved === null ? `「${who === 'after' ? '後' : '前'}」だけに、${kinds[kind]}があった。` : `${kinds[kind]}で${what === 'cash' ? '動いた額' : '増えた利益'}が違う${pair(moved)}。`;
  const more = typeof profit === 'object' && profit !== null ? `利益は多い${pair(profit)}のに、払う額も多いので、現金は少ない。` : '';
  return `${what === 'cash' ? '現金' : '利益'}が「前」と分かれた${pair(values)}。${happened}${same}${more}`;
}

export const storyJa: StoryText = {
  scene,
  split,
  heading: (month, title) => `${month === 0 ? '始まり' : `${month} か月目`}・${title}`,
  unsure: 'どの条件のせいかは、ここでは決められない。',
  monthTotal: (month, profit, cash) => `${month} か月目の合計: 利益 ${profit}、現金 ${cash}。`,
  end: '36 か月の終わり。',
};
