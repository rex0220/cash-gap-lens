// 解説の、英語の文（UI-03・04・06、設計書 5.10）。金額は日本語と同じ数で、単位（¥10,000）は「Profit ±」の行の端に書く。
// 書くことは story-ja.ts と同じ。専門の言葉には、初めて出る所で、かっこに短い説明を付ける（GEN-05）
import type { Kind } from '../engine';
import type { Pair, Scene, Split } from '../explain';
import { man } from './format';
import type { StoryText, Told } from './story';

const pair = ({ before, after }: Pair): string => ` (before ${man(before)}, after ${man(after)})`;
const monthEnd = (month: number, now: number): string => `the end of ${month === now ? 'this month' : `month ${month}`}`;

function scene(s: Scene): Told {
  switch (s.kind) {
    case 'start':
      return {
        title: 'The company starts',
        first: s.capital > 0 ? `It has ${man(s.capital)} of capital (money put into the company) in cash. Capital is not profit.` : 'Its capital (money put into the company) is 0. It has no cash.',
        rest: [
          `Sales are ${man(s.firstSales)} in month 1 and ${s.growth === 0 ? 'stay the same after that' : `grow by ${man(s.growth)} every month`}. Costs (paid to the suppliers) are ${s.costRate}% of sales, so every month makes a profit.`,
          'At the end of a month, money comes in before it goes out (an assumption).',
          'All numbers are made up. Fixed costs, taxes, interest and inventory are left out. They cannot forecast or diagnose your own company.',
        ],
      };
    case 'order':
      return { title: 'An order came in', first: `An order for ${man(s.sales)}. Nothing is delivered yet, so neither profit nor cash changes.`, rest: [] };
    case 'advance':
      return { title: 'A deposit came in. Only cash went up', first: `The customer paid ${s.rate}% of the order, ${man(s.amount)}, in advance. Nothing is delivered yet, so it is not a sale but unearned revenue (paid before delivery).`, rest: [] };
    case 'work': // 仮の文（設計書 6.13 の 4 で仕上げる）
      return { title: 'Work went on. Neither profit nor cash moved', first: `This month cost ${man(s.amount)} for ${s.orders === 1 ? 'the order' : `the ${s.orders} orders`} in progress. It goes out at ${monthEnd(s.payMonth, s.month)}.`, rest: ['Nothing of this is delivered yet, so it is not counted as cost. It is kept as work in progress (what was spent on unfinished orders).'] };
    case 'deliver':
      return {
        title: 'Delivered. Only profit went up',
        first: `Sales of ${man(s.sales)} minus costs of ${man(s.cost)} added ${man(s.profit)} to profit. Cash did not move.`,
        rest: [
          `The ${s.hasAdvance ? 'remaining ' : ''}${man(s.rest)} comes in at ${monthEnd(s.receiveMonth, s.month)}. Until then, it is accounts receivable (sales not yet paid for).`,
          `The cost of ${man(s.cost)} goes out at ${monthEnd(s.payMonth, s.month)}. Until then, it is accounts payable (costs not yet paid).`,
        ],
      };
    case 'receive': {
      const month = s.deal === s.month ? 'this month' : `month ${s.deal}`;
      return {
        title: `Received ${s.hasAdvance ? 'the rest' : 'payment'} for ${month}. Only cash went up`,
        first: `The customer paid ${man(s.amount)}. Profit did not change, because it was counted at the delivery ${s.deal === s.month ? month : `in ${month}`}.`,
        rest: [],
      };
    }
    case 'borrow':
      return { title: 'Borrowed money. Only cash went up', first: `The company borrowed ${man(s.amount)}. Borrowed money is not profit. It is repaid at the end of month ${s.repayMonth} (interest is left out).`, rest: [] };
    case 'pay-cost': {
      const { later, waiting } = s;
      return {
        title: 'Paid the costs. Only cash went down',
        first: `The company paid ${man(s.amount)}, the cost of the month ${s.deal} sales of ${man(s.sales)}.`,
        rest: [
          later === null ? 'The money for those sales has already come in.' : `The ${later.hasAdvance ? 'rest of the ' : ''}money for those sales comes in at the end of month ${later.receiveMonth}. The cost went out ${later.months} month${later.months === 1 ? '' : 's'} earlier.`,
          ...(waiting === null ? [] : [`The suppliers are now waiting for ${man(waiting.amount)} (accounts payable). ${waiting.hasGap ? 'The gap is smaller by only that much, and that part has just moved to them' : 'Cash is higher by only that much'}: they get their money one month later.`]),
        ],
      };
    }
    case 'repay':
      return { title: 'Repaid the loan. Only cash went down', first: `The company repaid ${man(s.amount)}. Repaying does not reduce profit.`, rest: [] };
    case 'shortage':
      return {
        title: `${man(s.short)} short. The company cannot ${s.payment === 'repay' ? 'repay the loan' : 'pay'}`,
        first: `It has to pay ${s.payment === 'repay' ? 'the lender' : 'the suppliers'} ${man(s.due)}, but has only ${man(s.cash)} in cash.`,
        rest: [`Its total profit so far is ${man(s.profit)}, so it is still profitable. Nothing was paid, so the books do not change.`],
      };
    case 'top-up':
      return { title: `Added capital for the ${s.payment === 'repay' ? 'repayment' : 'cost payment'}. Only cash went up`, first: `The missing ${man(s.amount)} was added as capital, to see what would have happened with enough cash. Added capital is not profit, and it is not paid back.`, rest: [] };
  }
}

const SAME = { always: ' Profit is the same all the way.', 'so-far': ' Profit is the same so far.', now: ' Total profit is the same now.' } as const;

function split({ what, kind, who, moved, profit, ...values }: Split, kinds: Readonly<Record<Kind, string>>): string {
  const same = typeof profit === 'string' ? SAME[profit] : '';
  if (kind === 'start') return `The starting capital differs from “before”${pair(values)}.${same}`;
  const event = kinds[kind].toLowerCase();
  const happened = moved === null ? `Only “${who}” had this: ${event}.` : `${what === 'cash' ? 'The amount moved' : 'The profit added'} at this step (${event}) differs${pair(moved)}.`;
  const more = typeof profit === 'object' && profit !== null ? ` Profit is higher${pair(profit)}, but the payment is larger too, so cash is lower.` : '';
  return `${what === 'cash' ? 'Cash' : 'Profit'} splits from “before” here${pair(values)}. ${happened}${same}${more}`;
}

export const storyEn: StoryText = {
  scene,
  split,
  heading: (month, title) => `${month === 0 ? 'Start' : `Month ${month}`}: ${title}`,
  unsure: 'This alone cannot tell which condition is the cause.',
  monthTotal: (month, profit, cash) => `Month ${month} in total: profit ${profit}, cash ${cash}.`,
  end: 'This is the end of the 36 months.',
};
