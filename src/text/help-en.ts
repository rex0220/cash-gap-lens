import type { HelpTexts } from './help';

// 使い方の案内（英語）。項目と、印の決まりは、日本語（help-ja.ts）と同じ。

export const helpEn: HelpTexts = {
  open: 'Guide',
  title: 'Guide to Cash Gap Lens',
  close: 'Close',
  tabList: 'Guide topics',
  tabs: { start: 'First steps', screen: 'The screen', moving: 'Controls', words: 'Terms', about: 'What is calculated' },
  readme: 'More details (README)',
  newTab: '(opens in a new tab)',
  start: {
    intro: 'Cash Gap Lens is a teaching tool. You step a small company forward and back, one event at a time, and see why it can run short of cash while it is still making a profit. All the numbers are made up for the explanation, so they cannot forecast or diagnose your own company. It gives no business or lending advice.',
    before: 'You can start these steps from any screen. They begin by choosing two experiments in a row, so that everyone starts from the same place. All amounts are in units of ¥10,000.',
    steps: [
      ['Above the figure, choose [The gap]. To the right of [Step ▶] at the top, choose [1 event]. In the Experiment menu next to the title, choose [Flat sales] and then [Growing sales]. Then press [Step ▶] 2 times.', 'The company takes an order and delivers it in month 1. Sales of 100 minus costs of 80 make a profit of 20, and only profit goes up. The customer pays at the end of month 3, so cash does not move.'],
      ['Press [Step ▶] 1 more time.', 'The company pays the cost of 80, and only cash goes down. The profit was already counted at the delivery. The money for those sales comes in 2 months later. In the figure, a gap of 100 opens between the two lines.'],
      ['To the right of [Step ▶] at the top, choose [1 month], and press [Step ▶] 2 times.', 'The company stops at the cost payment in month 3. It has to pay 128 but has only 116 in cash, so it is 12 short. Its total profit is 78, so it is still profitable.'],
      ['Under [What happened], press [To the month 2 delivery (130)].', 'This goes from the payment that could not be made back to sales that have not been paid for yet. Here, sales of 130 minus costs of 104 were counted as a profit of 26. But the 130 comes in at the end of month 4, too late for the payment in month 3.'],
      ['Press [Just before shortage].', 'This goes to just before the payment, when the 100 for month 1 has come in. In the figure, the fill reaches 12 below 0. If the company now tries to pay 128, it is 12 short.'],
      ['To the right of [Statements], choose [Compare], and press [To the cash split].', 'This goes to where cash splits from the company with the same sales every month (“before”). It is just after the cost payment of month 2. Total profit is 46, more than the 40 of “before”. But the payment is larger too, so cash is 16, less than the 40 of “before”.'],
      ['Move the [Growth / month] slider down to 20, where the ▼ is.', 'The ▼ marks the limit on growth. The company goes back to its start, and now it has enough cash for 36 months. Its lowest month-end cash is exactly 0, in months 5 and 6. With growth of 21, it runs short in month 5.'],
      ['In the Experiment menu next to the title, choose [Getting paid sooner], and move the [Growth / month] slider up to 50. Then, in the same menu, choose [Borrowing], and press [Show the outcome].', 'When customers pay 1 month sooner, the company does not run short even with growth of 50. For the company that borrows 100, the limit on growth goes up from 20 to 30.'],
      ['In the Experiment menu next to the title, choose [Paying later], and press [Show the outcome].', 'When the company pays its costs 1 month later, it has enough cash. But the part of the gap that the suppliers wait for has only moved to them. They get their money 1 month later. This is not a recommendation.'],
      ['In the Experiment menu next to the title, choose [Long projects]. To the right of [Step ▶] at the top, choose [1 month]. Then press [Step ▶] 5 times.', 'For this company, each order takes 4 months from the order to the delivery. Up to month 3, its month-end cash is higher than the dashed “before”, but it is the other way round in month 4. Orders in progress pile up, and the cost payments keep growing up to month 4, while no money comes in until month 6. In month 5, the company stops, 80 short for a payment of 80. Its total profit is 40, so it is still profitable.'],
      ['In the Experiment menu next to the title, choose [Month 1 paid late], and press [Step ▶] 3 times.', 'Sales are the same every month, and only the money for month 1 comes in 1 month late. In month 3, the company stops, 40 short for a payment of 80. Its total profit is 60, the same as for “before”.'],
      ['To the right of [Statements], choose [Compare] again, and press [To the cash split].', 'This goes to “Receipt overdue” in month 3. It is the end of the planned month, but the 100 for month 1 does not come in. Profit is the same as for “before”, yet cash is 40, less than the 140 of “before”. All of the late 100 comes in at the end of month 4, too late for the payment in month 3.'],
      ['Above the figure, press [⛶ Watch].', 'The figure fills the whole page, and the 11 experiments play in turn. [Back (Esc)] returns to the screen you left.'],
    ],
    notes: [
      'Nothing stops while this guide is open. Close it, try something, and open it again to read on from where you were.',
      'In a narrow window, press [More controls] to see [Speed], [Reset], [Just before shortage], the [History] slider, [Starting capital], [Cost ratio], [Deposit], [Project], [Late receipt], [Pay costs in] and [Loan].',
    ],
    experiments: {
      heading: 'What the 11 experiments show',
      lead: 'This list also gives the results. To find out for yourself, leave it for later: choose an experiment, and follow the “Look for” text under [What happened].',
      rows: [
        ['[Flat sales]', 'Sales are 100 every month.', 'What it shows: cash falls to 40 at the end of month 2, but money starts to come in from month 3, and cash grows after that. The gap at the end of each month stays at 200 from month 2, and does not widen.'],
        ['[Growing sales]', 'Sales grow by 30 every month.', 'What it shows: in month 3, the company is 12 short for a payment of 128. Its total profit is 78 at that point, and 290 of its sales have not been paid for yet.'],
        ['[The limit on growth]', 'Sales grow by 20 every month. This is the fastest growth that still has enough cash.', 'What it shows: cash is exactly 0 at the end of months 5 and 6, but every payment is made.'],
        ['[Getting paid sooner]', 'Sales grow by 30 every month, and customers pay 1 month sooner, at the end of the next month.', 'What it shows: profit is the same, yet now there is enough cash. The lowest month-end cash is 116, in month 2.'],
        ['[Taking a deposit]', 'Sales grow by 30 every month, and customers pay 30% in the month they order.', 'What it shows: the gap is smaller by the amount received early. The lowest month-end cash is 71, in month 4.'],
        ['[Paying later]', 'Sales grow by 30 every month, and the company pays its costs 1 month later, at the end of the next month.', 'What it shows: the lowest month-end cash is 116, in month 3. But the part of the gap that the suppliers wait for has only moved to them. This is not a recommendation.'],
        ['[Borrowing]', 'Sales grow by 30 every month. The company borrows 100 in month 3 and repays it in month 12.', 'What it shows: 6 of cash is left after the repayment. If it repays 1 month sooner, in month 11, it is 20 short.'],
        ['[Long projects]', 'Orders stay at 100 a month, and each takes 4 months from the order to the delivery.', 'What it shows: month-end cash is higher than for [Flat sales] up to month 3, but it is the other way round in month 4. No money comes in until month 6, so in month 5 the company is 80 short for a payment of 80. Its total profit is 40 at that point.'],
        ['[Long, with a deposit]', 'Each order takes the same 4 months, and customers pay 30% in the month they order.', 'What it shows: a deposit is money received early from customers who are still waiting for the delivery. The gap is smaller by that amount, and now there is enough cash. The lowest month-end cash is 70, in month 5.'],
        ['[Month 1 paid late]', 'Sales are 100 every month. Only the money for month 1 comes in 1 month later than planned.', 'What it shows: in month 3, the company is 40 short for a payment of 80. Its sales and profit are the same as for [Flat sales], and its total profit is 60 at that point. All of the late 100 comes in, in month 4, but the payment is due before that.'],
        ['[Month 6 paid late]', 'Sales are 100 every month. Only the money for month 6 comes in 1 month later than planned.', 'What it shows: cash at the end of month 8 falls to 60, against 160 for [Flat sales], but every payment is made. At the end of month 9, both have 180. A delay of the same length is covered because more cash is left at that time. It does not mean that there is always enough cash when the money for month 6 is late.'],
      ],
      note: 'Choosing an experiment goes back to the start of the company. [Growing sales], [Long projects], [Month 1 paid late] and [Month 6 paid late] open compared with [Flat sales]. [Getting paid sooner], [Taking a deposit], [Paying later] and [Borrowing] open compared with [Growing sales]. [Long, with a deposit] opens compared with [Long projects].',
    },
  },
  screen: [
    {
      heading: 'The last line of the controls',
      rows: [
        ['How it ends with these conditions', 'It shows when and by how much the company runs short within 36 months (or, if it does not, its lowest month-end cash), and the limit on growth. Stepping forward, or adding the missing amount as capital, does not change it.'],
        ['While the outcome is hidden', 'On the opening screen, and after you choose an experiment, the outcome and the limit on growth are hidden, so that you can find out for yourself. They appear when you reach the shortage, or the end of the 36 months. To see them right away, press [Show the outcome]. They also appear when you change a condition, or press [Show ahead], [Just before shortage] or [Use the current conditions as “before”].', 'After that, they stay, even when you go back to the start. To hide them again for the current experiment, choose another experiment and then come back to it. They are not hidden when you open a shared URL.'],
      ],
    },
    {
      heading: 'The explanation and the figures',
      rows: [
        ['[What happened]', 'At each step, it tells you what happened, and how much [Profit] and [Cash] moved. The [Journal entry (what is recorded)] for the event is shown with it. At the start of an experiment, a “Look for” text also tells you what to check as you go. It disappears when you move on or change a condition, and comes back when you return to where you were.', 'When cash runs short, the journal entry gives way to a button that goes on, and buttons that go back to the deliveries in [Sales not yet paid for]. If there are orders in progress, there are also buttons that go back to where they came in. In a narrow window, [Step ▶] and [◀ Step Back] (shown as just “◀”) are also at the top right of this panel. They do the same as the buttons at the top.'],
        ['[The gap]', 'The pale purple line is capital plus total profit, and the thick white line is cash. In between, accounts receivable and work in progress are filled in the direction that lowers cash. Accounts payable, unearned revenue and loans are filled in the direction that raises it. Work in progress appears only for a company with projects of 2 months or more. The colors and patterns are the same as the marks in the equation.', 'If the fill reaches below 0, that is what would be missing if everything owed, such as accounts payable, were paid back now. A ✕ marks a payment that really cannot be made.'],
        ['[Show ahead]', 'Draws faint lines for what is still to come, up to the next shortage.', 'It is off while the outcome is hidden. Pressing it shows the outcome too.'],
        ['6, 12, 24, 36 [months]', 'The range shown in [The gap]. It widens by itself when the current month no longer fits.'],
        ['[Flow of deals]', 'Each order is drawn as one row. The upper bar runs until the customer pays, and the lower bar until the cost is paid. Money still owed by customers for delivered orders, and the costs of orders in progress, make the gap larger. Costs that the company has not paid yet make it smaller. Select a row that has been delivered to go to just after its delivery. For an order whose money is late, the upper bar runs on to the month when it really comes in, and a white vertical line marks the end of the planned month.', 'With projects of 2 months or more, the upper bar also shows the time in progress, and the lower bar is filled only while some of the cost is unpaid. Select a row whose delivery you have not reached yet to go to where the order came in. Where the monthly costs do not fit in the figure, they are left out. You can read them order by order in [What happened], at “Work went on”. A [Loan] does not belong to any order, so it is not shown here.'],
      ],
      note: 'Choose one figure to see large. The other one is shown small (but not in a narrow window).',
    },
    {
      heading: 'The equation',
      rows: [['What cash is made of', '[Cash] = [Capital] + [Total profit] − [Accounts receivable] − [Work in progress] + [Accounts payable] + [Unearned revenue] + [Loans payable]. This holds after every event. A number with + or − beside a name is the amount moved by the current event.', 'When no company on the screen has projects of 2 months or more, work in progress is always 0, so it is left out of the equation, the figures and the tables.']],
    },
    {
      heading: 'The values',
      rows: [
        ['[Statements]', '[Income statement]: how much the company earned. [Balance sheet]: what it has now, and how that was funded. [Cash flow]: how much came in, and how much went out.'],
        ['[Compare]', 'Shows [Cash], [Total profit], [Accounts receivable] and [Work in progress] for “before” and “after”, with the [Lowest cash] and the [Limit on growth] over 36 months.', 'When the projects of the companies differ in length, a line above the table also tells in which month the one with more month-end cash changes. While the outcome is hidden, this line is left out, and the [Lowest cash] and the [Limit on growth] of “after” say “hidden”.'],
        ['[History]', 'Lists the events reached so far, one per row. Select a row to go to that event.'],
        ['[Outcome and limit]', 'How it ends with the current conditions, the starting capital it takes to have enough cash for 36 months, and the limit on growth.', 'While the outcome is hidden, the [Show the outcome] button is here instead.'],
      ],
    },
    {
      heading: 'The mark at the bottom of a panel',
      rows: [['[▼ more]', 'There is more in the panel than you can see without scrolling. The mark goes away when you scroll to the end. It can appear in [What happened], in the text below the figure, in the values, and in this guide.']],
    },
  ],
  moving: [
    {
      heading: 'Moving forward and back',
      rows: [
        ['[▶ Run], [⏸ Pause]', 'Start moving, and stop. They take turns in the same place. The company stops by itself when cash runs short, and at the end of the 36 months.'],
        ['[Speed]', 'How many steps are made per second. Choose [½], [1] or [2].'],
        ['[Step ▶]', 'Moves forward by [1 event] or [1 month], whichever is chosen, and stops.'],
        ['[1 event], [1 month]', 'How far one step goes. [1 month] goes to the end of the month. If cash runs short on the way, it stops there.'],
        ['[◀ Step Back]', 'Goes back by the same amount. Every amount is exactly what you saw on the way forward.'],
        ['The [History] slider', 'Goes straight to any point you have reached.'],
        ['[Reset]', 'Goes back to the start of the company, with the same conditions.'],
        ['[Just before shortage]', 'Goes to just before the earliest payment that cannot be made, even if you have not come that far yet. It cannot be pressed if cash does not run short with these conditions.', 'While the outcome is hidden, it can be pressed with any conditions. If cash does not run short, you stay where you are, and the line of the outcome tells you that there is enough cash.'],
      ],
    },
    {
      heading: 'When cash runs short',
      rows: [
        ['It stops', 'If there is less cash than the amount to pay, nothing is paid, and the company stops there.'],
        ['[Sales not yet paid for]', 'Press a button below it to go back to just after that delivery. This lets you trace sales whose profit was counted at the delivery but whose money has not come in yet.', 'With projects of 2 months or more, the buttons are in two groups: [Orders waiting for payment (to the delivery)] and [Orders in progress (to where they came in)]. The button of an order in progress goes back to just after that order came in.'],
        ['[Add 12 as capital and go on]', 'Shows what would happen next if the missing amount were added as capital. The number is the missing amount. The company stops at every shortage, and you choose each time.', 'After that, the total added is shown at the top, as in [What if (12 added)].'],
      ],
    },
    {
      heading: 'Changing the conditions',
      rows: [
        ['[Growth / month]', 'How much larger the order of each month is than the order of the month before. Choose from 0 to 50. The ▼ marks the limit on growth. It is not shown while the outcome is hidden.'],
        ['[Starting capital]', 'The cash the company starts with. Choose from 0 to 1,000.'],
        ['[Cost ratio]', 'The part of the order that is paid to the suppliers. Choose from 50 to 95%.'],
        ['[Deposit]', 'The part of the order that is received in the month it comes in. Choose from 0 to 50%, in steps of 10%.'],
        ['[Project]', 'How many months it takes from the order to the delivery. Choose from 1 to 6. With 1, the delivery is in the month of the order. With 2 or more, the same amount of cost arises every month until the delivery.'],
        ['[Paid in]', 'When the money for a delivery is planned to come in: [0 mo], [1 mo] or [2 mo] after the end of the month of the delivery. Only for the order chosen in [Late receipt], it comes in later than that.'],
        ['[Late receipt] (in some window widths, [Late])', 'Choose the one order whose money comes in later than planned. Choose an order from month 1 to 12, or [None].'],
        ['Months late (the box just to the right of [Late receipt])', 'Choose how many months after the planned month the money comes in, from 1 to 3. While [Late receipt] is [None], you cannot choose it.'],
        ['[Pay costs in]', 'When the costs are paid: [0 mo] or [1 mo] after the end of the month in which they arise.'],
        ['[Loan]', 'Choose [Yes] to show the [Loan amount], [Borrow in] and [Repay in] sliders. The loan can be from 1 to 300. The month of repayment is always later than the month of borrowing.'],
      ],
      note: 'Changing a condition goes back to the start of the company, and the result before the change becomes “before”. While you compare, “before” stays the same. If you keep moving the same slider and return it to its earlier value, you return to where you were.',
    },
    {
      heading: 'Comparing',
      rows: [
        ['[Compare] above the figure', 'When it is on, the lines of “before” are drawn over the figure, dashed, and the amounts of “before” are added to the equation. “Before” is kept when you turn it off.'],
        ['[To the profit split], [To the cash split]', 'They are under [Compare], to the right of [Statements]. They go to the earliest event where the amount differs from “before”. You can also press a ◇ in the figure.'],
        ['[Use the current conditions as “before”]', 'It is in the same place. The result of the current conditions becomes the one to compare with.'],
        ['Different conditions', 'The conditions that differ from “before” are written below the figure. With 2 or more differences, this comparison alone cannot tell which condition is the cause.'],
      ],
    },
    {
      heading: 'Just watching',
      rows: [['[⛶ Watch]', '[The gap] fills the whole page, and the 11 experiments play in turn, 1 month at a time, over and over. Each is a short tour, up to month 12. It uses the [Speed] you had chosen.', '[Back (Esc)] fades out when you do nothing, and comes back when you move the mouse or touch the screen. Press it to return to what you left, stopped.']],
    },
    {
      heading: 'Showing it to others',
      rows: [['[Copy URL]', 'Copies a URL that opens the same conditions and the same “before”, at the same point, with the same view of the figures. In a narrow window, it is the button with a chain on it. The page opens stopped. The language and the [Speed] stay as they are for the person who opens it.', 'Even if the outcome is hidden when you copy, it is shown when the URL is opened. The lines of [Show ahead] are missing only if you had turned them off before the outcome was hidden.']],
    },
    {
      heading: 'What reloading clears',
      rows: [
        ['When you reload', 'If you close or reload the page, you are back at the start of [Growing sales]. If you opened a shared URL and have not moved or changed anything since, you are back at that URL. To keep what you have, press [Copy URL].'],
        ['What is kept without a URL', 'Whether you chose Japanese or English. It is remembered if your browser allows it.'],
      ],
    },
  ],
  words: [
    {
      heading: 'Earning and money',
      rows: [
        ['Capital', 'Money put into the company: the [Starting capital], plus anything added when cash ran short. It is not profit.'],
        ['Sales', 'The price of the goods, counted when they are delivered, not when the money comes in.'],
        ['Costs', 'What is paid to the suppliers for the goods of an order. With projects of 2 months or more, the same amount arises every month until the delivery.'],
        ['Cost of goods sold', 'The costs of the orders that have been delivered, counted as an expense together with the sales, not when they are paid.'],
        ['Work in progress', 'The costs of orders that are not delivered yet, including costs that the company has not paid yet. It is not counted as an expense. At the delivery, it turns into cost of goods sold.'],
        ['Profit, profitable', 'Profit is what is left when costs are taken from sales. A company with a profit is profitable. All the profit since the start, added up, is the total profit.'],
        ['Growth', 'How much larger the order of each month is than the order of the month before.'],
        ['Length of a project', 'The number of months from the order to the delivery, counting the month of the order.'],
        ['Gap', 'The difference between “capital + total profit” and cash.'],
        ['Short (shortage)', 'The amount to pay is more than the cash, so the payment cannot be made.'],
        ['Lowest cash', 'The smallest amount of cash at the end of any month.'],
        ['Limit on growth', 'Growth is raised from 0 in steps of 1. The limit is the last growth before the company runs short within 36 months.'],
      ],
    },
    {
      heading: 'Money still to come or go',
      rows: [
        ['Accounts receivable', 'Sales that have been delivered but not yet paid for. Money that is late also stays here until it comes in.'],
        ['Planned month', 'The month in which the money for an order is planned to come in. It depends on the month of the delivery and on [Paid in]. If it comes in as planned, it comes in at the end of that month. Only the money for the order chosen in [Late receipt] comes in at the end of a later month.'],
        ['Receipt overdue, late receipt', 'A receipt is overdue when the planned month ends and the money has not come in. This moves neither the books nor the cash, but it is counted as an event. When that money comes in, at the end of a later month, it is a late receipt.'],
        ['Accounts payable', 'Costs not yet paid to the suppliers.'],
        ['Deposit, unearned revenue', 'A deposit is money received before the delivery. Until the delivery, the books call it unearned revenue. At the delivery, it turns into sales.'],
        ['Loans payable', 'Money borrowed and not yet repaid.'],
        ['0 mo, 1 mo, 2 mo', 'The end of the same month, the end of the next month, and the end of the month after that. [Paid in] counts from the month of the delivery, and [Pay costs in] from the month in which the cost arises.'],
      ],
    },
    {
      heading: 'The books',
      rows: [
        ['Event', 'One thing that moves the books or the cash. An order and an overdue receipt move neither, but they are counted as events.'],
        ['Journal entry', 'The way an event is written in the books. It has a left side and a right side, and the totals of the two sides are always the same.'],
        ['Debit, credit', 'The left side of a journal entry is the debit, and the right side is the credit. Here they are only names for the two sides.'],
        ['Income statement', 'A table of how much was earned in a period.'],
        ['Balance sheet', 'A table of what the company has at one moment, and where the money for it came from.'],
        ['Cash flow', 'A table of how much cash came in, how much went out, and for what.'],
      ],
    },
    {
      heading: 'Comparing, and going on',
      rows: [
        ['“Before” and “after”', '“Before” is the company before a condition was changed. “After” is the company with the current conditions.'],
        ['Split', 'The earliest event where the amounts of “before” and “after” differ.'],
        ['What if', 'What comes next, as if the missing amount had been added as capital.'],
      ],
    },
  ],
  about: [
    {
      heading: 'How the company works (all assumptions)',
      rows: [
        ['The numbers', 'The sales, the costs and the timing are all made up, so that the way it works is easy to see. The order in month 1 is always 100. With any conditions you can choose, every order makes a profit.'],
        ['Orders', 'The company takes one order every month, without waiting until earlier orders are finished. The amount of the order goes up every month by the growth. The cost is the amount of the order times the [Cost ratio].'],
        ['Length of a project', 'With 1 month, the company delivers within the month of the order. With 4 months, the order of month 1 is delivered in month 4. The same amount of cost arises every month until the delivery. The cost is divided by the number of months, rounded down to a multiple of ¥100, and the remainder is added in the month of the delivery. Orders that are not delivered by the end of month 36 stay in progress.'],
        ['When sales are counted', 'Sales and profit are counted all at once, at the delivery. Until then, the costs are not an expense but work in progress. In real accounting, depending on the contract and on what is made, sales can also be counted in line with progress.', 'Sources: IFRS 15 “Revenue from Contracts with Customers”, paragraphs 35, 38 and 39, and in Japan, ASBJ Statement No. 29 “Accounting Standard for Revenue Recognition”, paragraphs 38, 39 and 41.'],
        ['The order of events in a month', 'Order, deposit received, work done (only with projects of 2 months or more), delivery, late receipt (only when an order is chosen in [Late receipt]), month-end cash receipt, borrowing, cost payment, loan repayment. In the planned month of the late order, an overdue receipt is recorded in place of the month-end cash receipt. Events with an amount of 0 are skipped.'],
        ['Money comes in before it goes out', 'At the end of a month, money comes in before any payment is made. In the opposite order, even [Flat sales] would run short.'],
        ['Deposit', 'It is received only once, in the month of the order. The rest is planned to come in at the time chosen in [Paid in]. Only for the order chosen in [Late receipt], the rest comes in later than that.'],
        ['Late money', 'Only the money for the order chosen in [Late receipt] is late. A deposit is never late. The late money always comes in later, in full, and no interest is added. Sales and profit stay as they were counted at the delivery. In real accounting, the part that may never come in can also be estimated, taken off accounts receivable, and counted as an expense.', 'Sources: IFRS 9 “Financial Instruments”, paragraphs 5.5.1, 5.5.8 and 5.5.15, and in Japan, ASBJ Statement No. 10 “Accounting Standard for Financial Instruments”, paragraphs 14 and 28.'],
        ['When cash runs short', 'The company never pays only a part. Capital that was added is not paid back later.'],
      ],
    },
    {
      heading: 'What is not calculated',
      rows: [
        ['Fixed costs, taxes, interest', 'Costs that do not depend on sales, such as wages and rent, taxes, and interest on the loan are left out.'],
        ['Inventory of finished goods, capital investment', 'There are no unsold goods, and no machines or buildings are bought.'],
        ['Promissory notes, transfer fees', 'Neither promissory notes nor bank transfer fees are included.'],
        ['Bad debts, partial payments', 'Even when money is late, all of it comes in later. It is never lost (bad debts), and it never comes in only in part. At most 1 order is late. It never happens to 2 or more orders, and late money earns no interest.'],
        ['Late deliveries, payments along the way', 'Every order is delivered in the planned month. Apart from the deposit, customers pay nothing before the delivery. Sales are never counted in line with progress.'],
        ['The cash of the suppliers', 'The cash of other companies is not calculated. It cannot tell whether the suppliers can carry the gap that moves to them in [Paying later].'],
        ['Other companies, real companies', 'Only one company runs, and there is no score or ranking. You cannot load the data of a real company or export the books. It does not reproduce any real company or bankruptcy.'],
      ],
    },
    {
      heading: 'Below 0 in the figure',
      rows: [
        ['What the fill means', 'It is what would be missing if all accounts payable, unearned revenue and loans were paid back now. That includes giving back deposits. The company does not really pay everything back at once.'],
        ['How it differs from a real shortage', 'In month 3 of [Growing sales], the fill reaches 112 below 0 just after the delivery. But 100 comes in at the end of the month before the payment, so the company is really 12 short. Even a company with enough cash can reach below 0.'],
      ],
    },
    {
      heading: 'Reading the results',
      rows: [
        ['“Cannot pay” and bankruptcy', 'Being unable to pay because cash is short is not the same as bankruptcy. All that is calculated here is whether a payment can be made.'],
        ['Within 36 months only', 'The outcome, the limit on growth and the starting capital it takes are all results checked over 36 months. They do not tell whether there is enough cash after that.'],
        ['Everything from one set of rules', 'The figures, the tables and the numbers in the explanation all come from the same rules of calculation, and so do the planned amounts of events still to come. Amounts are calculated as whole numbers of yen, and shown in units of ¥10,000.'],
      ],
    },
  ],
};
