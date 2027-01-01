// 解説の、英語の文（UI-03・04・06・16・24・26、設計書 5.10・6.9・8.9）。金額は日本語と同じ数で、単位（¥10,000）は「Profit ±」の行の端に書く。
// 書くことは story-ja.ts と同じ。専門の言葉には、初めて出る所で、かっこに短い説明を付ける（GEN-05）
import type { Kind } from '../engine';
import type { Managed, Pair, Scene, Split, Turn } from '../explain';
import { man } from './format';
import type { StoryText, Told } from './story';

const pair = ({ before, after }: Pair): string => ` (before ${man(before)}, after ${man(after)})`;
const monthEnd = (month: number, now: number): string => `the end of ${month === now ? 'this month' : `month ${month}`}`;

const counted = (orders: number): string => `${orders} order${orders === 1 ? '' : 's'}`;
const months = (count: number): string => `${count} month${count === 1 ? '' : 's'}`;
const grows = (growth: number): string => (growth === 0 ? 'stay the same after that' : `grow by ${man(growth)} every month`);
const waits = (waiting: { readonly amount: number; readonly hasGap: boolean } | null): readonly string[] =>
  waiting === null ? [] : [`The suppliers are now waiting for ${man(waiting.amount)} (accounts payable). ${waiting.hasGap ? 'The gap is smaller by only that much, and that part has just moved to them' : 'Cash is higher by only that much'}: they get their money one month later.`];

function scene(s: Scene): Told {
  switch (s.kind) {
    case 'start':
      return {
        title: 'The company starts',
        first: s.capital > 0 ? `It has ${man(s.capital)} of capital (money put into the company) in cash. Capital is not profit.` : 'Its capital (money put into the company) is 0. It has no cash.',
        rest: [
          ...(s.developmentMonths === 1
            ? [`Sales are ${man(s.firstSales)} in month 1 and ${grows(s.growth)}. Costs (paid to the suppliers) are ${s.costRate}% of sales, so every month makes a profit.`]
            : [
                `Orders are ${man(s.firstSales)} in month 1 and ${grows(s.growth)}. Each takes ${s.developmentMonths} months from the order to the delivery, so the first delivery is in month ${s.developmentMonths}.`,
                `Costs (paid to the suppliers) are ${s.costRate}% of an order, spread over the ${s.developmentMonths} months. Every order makes a profit, but it is counted in the month of the delivery, so profit is 0 before month ${s.developmentMonths}.`,
                'Sales and profit are counted all at once at the delivery (an assumption). In real accounting, they are sometimes counted as the work goes on.',
              ]),
          'At the end of a month, money comes in before it goes out (an assumption).',
          ...(s.late === null ? [] : [`Only the ${s.late.hasAdvance ? 'rest of the ' : ''}money for ${s.developmentMonths === 1 ? '' : 'the order of '}month ${s.late.deal} comes in ${months(s.late.months)} later than planned.`]),
          `All numbers are made up. Fixed costs, taxes, interest and inventory${s.developmentMonths === 1 ? '' : ' of finished goods'} are left out. They cannot forecast or diagnose your own company.`,
        ],
      };
    case 'order':
      return { title: 'An order came in', first: `An order for ${man(s.sales)}. Nothing is delivered yet, so neither profit nor cash changes.`, rest: !s.isLong ? [] : [s.deliverMonth === null ? 'It is not delivered within the 36 months, but costs come up every month from now on.' : `It will be delivered in month ${s.deliverMonth}. Until then, costs come up every month.`] };
    case 'advance':
      return { title: 'A deposit came in. Only cash went up', first: `The customer paid ${s.rate}% of the order, ${man(s.amount)}, in advance. Nothing is delivered yet, so it is not a sale but unearned revenue (paid before delivery).`, rest: [] };
    case 'work':
      return { title: 'Work went on. Neither profit nor cash moved', first: `This month cost ${man(s.amount)} for ${counted(s.parts.length)} in progress. It goes out at ${monthEnd(s.payMonth, s.month)}.`, rest: ['The work is not delivered yet, so this is not counted as an expense. It is kept as work in progress (the cost of unfinished orders).', ...(s.parts.length === 1 ? [] : [`This month’s costs by order: ${s.parts.map(({ deal, amount }, index) => `${man(amount)} for ${index === 0 ? 'the order of ' : ''}month ${deal}`).join(', ')}.`])] };
    case 'deliver':
      return {
        title: `Delivered${s.isLong ? ` the month ${s.deal} order` : ''}. Only profit went up`,
        first: `Sales of ${man(s.sales)} minus costs of ${man(s.cost)} added ${man(s.profit)} to profit. Cash did not move.`,
        rest: [
          `The ${s.hasAdvance ? 'remaining ' : ''}${man(s.rest)} ${s.late === 0 ? `comes in at ${monthEnd(s.receiveMonth, s.month)}` : `is due at ${monthEnd(s.receiveMonth - s.late, s.month)}, but it comes ${months(s.late)} late, at the end of month ${s.receiveMonth}`}. Until then, it is accounts receivable (sales not yet paid for).`,
          s.isLong ? `The cost of ${man(s.cost)} was kept as work in progress (the cost of unfinished orders) until now. With the delivery, it became an expense (cost of goods sold).` : `The cost of ${man(s.cost)} goes out at ${monthEnd(s.payMonth, s.month)}. Until then, it is accounts payable (costs not yet paid).`,
        ],
      };
    case 'late':
      return {
        title: `The ${s.hasAdvance ? 'rest of the ' : ''}money for ${s.deal === s.month ? 'this month' : `${s.isLong ? 'the ' : ''}month ${s.deal}${s.isLong ? ' order' : ''}`} did not come in. Profit and cash did not move`,
        first: `The ${man(s.amount)} comes in late, at the end of month ${s.receiveMonth}.`,
        rest: [
          `It was due at the end of this month. Sales and profit stay as they were counted at the delivery ${s.deliverMonth === s.month ? 'this month' : `in month ${s.deliverMonth}`}. Until the money comes in, it stays in accounts receivable (sales not yet paid for).`,
          'The money always comes in later, in full (an assumption). In real accounting, part of it may be counted as an expense if it might never be paid.',
        ],
      };
    case 'receive-late':
    case 'receive': {
      const named = (month: number): string => (month === s.month ? 'this month' : `month ${month}`);
      return {
        title: `Received ${s.hasAdvance ? 'the rest' : 'payment'} for ${s.isLong ? `the ${named(s.deal)} order` : named(s.deal)}. Only cash went up`,
        first: `The customer paid ${man(s.amount)}. Profit did not change, because it was counted at the delivery ${s.deliverMonth === s.month ? '' : 'in '}${named(s.deliverMonth)}.`,
        rest: s.late === 0 ? [] : [`It was due in month ${s.month - s.late}, and came ${months(s.late)} late.`],
      };
    }
    case 'borrow':
      return { title: 'Borrowed money. Only cash went up', first: `The company borrowed ${man(s.amount)}. Borrowed money is not profit. It is repaid at the end of month ${s.repayMonth} (interest is left out).`, rest: [] };
    case 'pay-cost': {
      const { later, waiting } = s;
      const sales = s.isApart ? `the month ${s.deal} sales` : 'those sales';
      return {
        title: 'Paid the costs. Only cash went down',
        first: `The company paid ${man(s.amount)}, the cost of the month ${s.deal} sales of ${man(s.sales)}.`,
        rest: [
          later === null ? `The money for ${sales} has already come in.` : `The ${later.hasAdvance ? 'rest of the ' : ''}money for ${sales} comes in at the end of month ${later.receiveMonth}. The cost went out ${months(later.months)} earlier.`,
          ...waits(waiting),
        ],
      };
    }
    case 'pay-work': {
      const { orders, undelivered, newest } = s;
      const money = `The ${newest.hasAdvance ? 'rest of the ' : ''}money for ${orders === 1 ? '' : 'the newest of them, '}the month ${newest.deal} order${orders === 1 ? '' : ','}`;
      return {
        title: 'Paid the costs. Only cash went down',
        first: `The company paid ${man(s.amount)}, the costs of ${s.costMonth === s.month ? 'this month' : `month ${s.costMonth}`}. They are for ${counted(orders)}, ${undelivered === 0 ? `${orders === 1 ? '' : 'all '}delivered already` : undelivered === orders ? `${orders === 1 ? 'not' : 'none'} delivered yet` : `${undelivered} of them not delivered yet`}.`,
        rest: [
          newest.receiveMonth === 'in' ? `${money} has already come in.` : newest.receiveMonth === 'beyond' ? `${money} does not come in within the 36 months.` : `${money} comes in at the end of month ${newest.receiveMonth}. The costs went out ${months(newest.receiveMonth - s.month)} earlier.`,
          ...waits(s.waiting),
        ],
      };
    }
    case 'repay':
      return { title: 'Repaid the loan. Only cash went down', first: `The company repaid ${man(s.amount)}. Repaying does not reduce profit.`, rest: [] };
    case 'shortage':
      return {
        title: `${man(s.short)} short. The company cannot ${s.payment === 'repay' ? 'repay the loan' : 'pay'}`,
        first: `It has to pay ${s.payment === 'repay' ? 'the lender' : 'the suppliers'} ${man(s.due)}, but has only ${man(s.cash)} in cash.`,
        rest: [...(s.overdue === null ? [] : [`${man(s.overdue.amount)}, due in month ${s.overdue.dueMonth}, has not come in yet. It comes in later, at the end of month ${s.overdue.receiveMonth}.`]), `${s.profit === 0 ? 'Not even 1 order has been delivered yet, so sales and profit are both 0' : `Its total profit so far is ${man(s.profit)}, so it is still profitable`}. Nothing was paid, so the books do not change.`],
      };
    case 'top-up':
      return { title: `Added capital for the ${s.payment === 'repay' ? 'repayment' : 'cost payment'}. Only cash went up`, first: `The missing ${man(s.amount)} was added as capital, to see what would have happened with enough cash. Added capital is not profit, and it is not paid back.`, rest: [] };
  }
}

const SAME = { always: ' Profit is the same all the way.', 'so-far': ' Profit is the same so far.', now: ' Total profit is the same now.' } as const;

function split({ what, kind, who, moved, received, profit, isSpread, ...values }: Split, kinds: Readonly<Record<Kind, string>>): string {
  const same = typeof profit === 'string' ? SAME[profit] : '';
  if (kind === 'start') return `The starting capital differs from “before”${pair(values)}.${same}`;
  const event = kinds[kind].toLowerCase();
  const isIn = received && `“${received.who === 'before' ? 'Before' : 'After'}” received ${received.hasAdvance ? 'the remaining ' : ''}${man(received.amount)} here. “${received.who === 'before' ? 'After' : 'Before'}” is still waiting for it.`;
  const happened = isIn ?? (moved === null ? `Only “${who}” had this: ${event}.` : `${what === 'cash' ? 'The amount moved' : 'The profit added'} at this step (${event}) differs${pair(moved)}.`);
  const more = typeof profit === 'object' && profit !== null ? ` Profit is higher${pair(profit)}, but the payment is larger too, so cash is lower.` : '';
  return `${what === 'cash' ? 'Cash' : 'Profit'} splits from “before” here${pair(values)}. ${happened}${same}${more}${isSpread ? ' The longer project spreads its costs over later months, so at first that company has more cash.' : ''}`;
}

function turn({ since, first, reason, ...values }: Turn): string {
  const reversed = `At this month end, the one with more cash has changed${pair(values)}. ${since === 1 ? 'At first' : `In month ${since}, when they first differed`}, “${first}”`;
  if (reason.kind === 'unsure') return `${reversed} had more.`;
  return `${reversed}, with the longer project, had more, because its costs are paid over several months. But it also delivers later, so the ${reason.hasAdvance ? 'rest of the ' : ''}money comes in later too.`;
}

function managed({ deal, amount, hasAdvance, borrowed }: Managed): string {
  const waiting = `The ${hasAdvance ? 'remaining ' : ''}${man(amount)} for month ${deal} has not come in yet. `;
  return waiting + (borrowed === null ? 'Even so, the cash on hand was enough. For the same amount and delay, that depends on the cash at the time.' : `The company could pay because it borrowed ${man(borrowed)} this month.`);
}

export const storyEn: StoryText = {
  scene,
  split,
  managed,
  turn,
  heading: (month, title) => `${month === 0 ? 'Start' : `Month ${month}`}: ${title}`,
  unsure: 'This alone cannot tell which condition is the cause.',
  monthTotal: (month, profit, cash) => `Month ${month} in total: profit ${profit}, cash ${cash}.`,
  end: 'This is the end of the 36 months.',
};
