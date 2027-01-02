# Cash Gap Lens

**Why can a profitable company run out of cash?** — [日本語](README.ja.md)

Cash Gap Lens is a browser teaching tool about the money of a company. You step a small company forward and back, one event at a time, and see how a “gap” opens between its profit and its cash. Profit is counted when the goods are delivered, as sales minus costs, but the money may come in later. If a payment comes due in between, the company can be short of cash while it is still making a profit. It is a sibling of [Z80 Lens](https://github.com/rex0220/z80-lens), which steps through a Z80 CPU one instruction at a time, [Watch Lens](https://github.com/rex0220/watch-lens), which steps through a mechanical watch one beat at a time, [Engine Lens](https://github.com/rex0220/engine-lens), which steps through an engine by crank angle, [Reactor Lens](https://github.com/rex0220/reactor-lens), which looks into a nuclear reactor, [Acoustic Lens](https://github.com/rex0220/acoustic-lens), which looks into the sound of strings and pipes, and [Array Lens](https://github.com/rex0220/array-lens), which looks into the beam of an antenna.

**Try it:** <https://rex0220.github.io/cash-gap-lens/>

![The screen of “Growing sales”, stopped in month 3 because cash has run short. In the figure of the gap on the left, the line of capital plus profit has risen to 278, the cash line is at 116, and a ✕ is marked “12 short”. On the right are an explanation that the company cannot pay although it is still profitable, buttons that go back to the deliveries of sales not yet paid for, the flow of deals, and the three statements](docs/images/short-en.png)

## What you can do

- **Step forward and back.** `Step ▶` moves on by one event or by one month, and `◀ Step Back` goes back, with every amount exactly as it was. `▶ Run` keeps it moving.
- **Find out how it ends.** When you open the page or choose an experiment, a “Look for” text tells you what to check as you step, and the outcome and the limit on growth are hidden. The outcome appears when you reach the shortage, or the end of the 36 months. To see it right away, press `Show the outcome`. It also appears when you change a condition.
- **See the gap.** In `The gap`, the space between the line of capital plus profit and the line of cash is the gap. The colors and patterns that fill it show how much of the sales has not been paid for yet, and how much the company still has to pay.
- **Go from the shortage back to its cause.** If there is not enough cash, the payment is not made and the company stops there. Press the button of a sale that has not been paid for yet to go back to its delivery. You can also see what would happen next if the missing amount were added as capital.
- **Change the conditions and compare.** Change the growth of the monthly order, the length of a project, when customers pay, which money comes in late, when costs are paid, the deposit or the loan, and the lines from before the change are drawn over the figure, dashed. `To the cash split` goes to the first event where cash differs.
- **See the limit on growth.** The screen shows how much the monthly order can grow, under the current conditions, without running short of cash. While the outcome is hidden, this is hidden too.
- **Follow each order.** In `Flow of deals`, each order is one row. Money still owed by customers for delivered orders, and the costs of orders in progress, make the gap larger. Costs that the company has not paid yet make it smaller.
- **Read the books.** The `Income statement`, the `Balance sheet`, the `Cash flow` and the journal entry (how an event is recorded in the books) always show the amounts at the same point as the figure.
- **Watch.** Press `⛶ Watch`, and the figure fills the whole page while the eleven experiments play in turn.
- **Share it.** A link made with `Copy URL` opens the same conditions at the same point, with the same view. The outcome is not hidden there, even if it was hidden when you made the link.
- **Read the guide.** The `?` at the top right opens a guide with first steps, the parts of the screen, the terms, and what is calculated. Nothing stops while it is open.

You can switch the screen between English and Japanese.

## Eleven experiments

Every company here makes a profit on every order. The standard company starts with 200 of capital in cash. Its sales are 100 in the first month, and its costs are 80% of sales. It delivers in the month of the order. Customers pay at the end of the second month after the delivery, and the company pays its costs at the end of the same month. Amounts are in units of ¥10,000.

| Experiment | What it shows |
|---|---|
| Flat sales | Sales stay at 100 a month. Cash falls to 40 at the end of month 2 and grows after that |
| Growing sales | Sales grow by 30 every month. **In month 3, the company is 12 short for a payment of 128.** Its total profit is 78 at that point, and 290 of its sales have not been paid for yet |
| The limit on growth | With growth of 20 a month, cash is exactly 0 at the end of months 5 and 6, but every payment is made. With growth of 21, the company is 5 short in month 5 |
| Getting paid sooner | Sales grow by 30 every month, but there is enough cash when customers pay at the end of the next month. The lowest month-end cash is 116 |
| Taking a deposit | Sales grow by 30 every month, but there is enough cash when customers pay 30% in advance. The lowest month-end cash is 71 |
| Paying later | Sales grow by 30 every month, but there is enough cash when the company pays its costs at the end of the next month. But the part of the gap that the suppliers wait for has only moved to them. This is not a recommendation |
| Borrowing | Sales grow by 30 every month. The company borrows 100 in month 3 and repays it in month 12, which leaves 6 of cash. If it repays in month 11, it is 20 short |
| Long projects | Orders stay at 100 a month, and each takes 4 months from the order to the delivery. Month-end cash is higher than with flat sales up to month 3. **In month 5, the company is 80 short for a payment of 80.** Its total profit is 40 at that point, and 120 of its costs belong to orders that are still in progress |
| Long, with a deposit | Each order takes the same 4 months, but there is enough cash when customers pay 30% with the order. The lowest month-end cash is 70 |
| Month 1 paid late | Sales stay at 100 a month, and only the money for month 1 comes in a month late. **In month 3, the company is 40 short for a payment of 80.** Its total profit is 60 at that point, the same as with flat sales. All of the late 100 comes in, in month 4 |
| Month 6 paid late | Only the money for month 6 comes in a month late. Cash at the end of month 8 falls to 60, against 160 with flat sales, but there is enough. At the end of month 9, both have 180. There is enough because more cash is left at that time |

![The screen of “Getting paid sooner”, at the end of month 6, compared with “Growing sales”. In the figure of the gap on the left, the dashed lines of “before” stop at a circled ✕ in month 3, while the cash line of “after” goes on at 160. In the table on the right, the lowest cash is “12 short” for “before” and 116 for “after”](docs/images/compare-en.png)

![The screen of “Long projects”, stopped in month 5 because cash has run short. In the figure of the gap on the left, the line of capital plus profit has risen to 240, the cash line has fallen to 0, and a ✕ is marked “80 short”. The explanation on the right has buttons that go back to the deliveries of orders waiting for payment, and to where the orders in progress came in](docs/images/long-en.png)

![The screen of “Month 1 paid late”, stopped in month 3 because cash has run short. In the flow of deals on the left, the bar for the order of month 1 runs past the white vertical line at the end of the planned month and on to month 4, and is marked “+100 late”. In the table at the lower right, total profit is 60 for both “before” and “after”, while cash is 140 for “before” and 40 for “after”](docs/images/late-en.png)

## How this differs from a real company

- All the numbers of the company are **made up** for the explanation. They do not describe a real company.
- Fixed costs such as wages and rent, taxes, interest, inventory of finished goods, capital investment, promissory notes, bank transfer fees, late deliveries, payments along the way and bad debts are left out. The cash of the suppliers and customers is not calculated either.
- Only one company runs, with no score or ranking. You cannot load the data of a real company or export the books.
- Sales and profit are counted all at once, at the delivery. In real accounting, depending on the contract and on what is made, sales can also be counted in line with progress ([ASBJ Statement No. 29](https://www.asb-j.jp/jp/wp-content/uploads/sites/4/lease_20240913_12.pdf) in Japan, paragraphs 38, 39 and 41, and [IFRS 15](https://eur-lex.europa.eu/eli/reg/2016/1905/oj), paragraphs 35, 38 and 39).
- Only the money for 1 order that you choose can be late. It is assumed that all of it comes in later, with no interest. Delays of 2 or more orders and partial payments are not calculated. Even when money is late, sales and profit stay as they were counted at the delivery. In real accounting, the part that may never come in can also be estimated, taken off the sales not yet paid for, and counted as an expense ([ASBJ Statement No. 10](https://www.asb-j.jp/jp/wp-content/uploads/sites/4/ecl20261016_02.pdf) in Japan, paragraphs 14 and 28, and [IFRS 9](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/), paragraphs 5.5.1, 5.5.8 and 5.5.15).
- At the end of each month, money is assumed to come in before it goes out. In the opposite order, even the company with flat sales runs short.
- What follows a shortage is a “what if”: it assumes that the missing amount was added as capital. That money is never paid back.
- Whether there is enough cash is checked over 36 months only.
- Being unable to pay because cash is short is not the same as bankruptcy. Only whether the company can pay is calculated here.

This is not a tool for forecasting or diagnosing the finances of your own company, and it gives no business or lending advice. The figures and all the numbers on the screen come from one and the same calculation.

Everything runs in your browser, and your conditions are not sent to a server. Only your choice of language is remembered in the browser. It has been tested in Chrome 159 and Safari 27 on macOS 27. It has not been tested on an actual phone yet.

## Development

You need Node.js 22.12 or later (except 23 and 25).

```sh
npm install
npm run dev        # the screen, for development
npm run typecheck
npm run lint
npm test
npm run build
```

The calculation in `src/engine/` is TypeScript that uses neither the DOM nor any outside library, so it also runs in Node.js. Amounts are whole numbers of yen, and are turned into units of ¥10,000 only where they are shown. The conditions of the eleven experiments are in [`src/samples/`](src/samples/).

```ts
import { growthLimit, openSession, parseConditions, STANDARD, statementsAt, step, toFirstShortage } from './src/engine';

const parsed = parseConditions({ ...STANDARD, growth: 300_000 }); // sales grow by ¥300,000 every month
if (!parsed.ok) throw new Error(JSON.stringify(parsed.diagnostics));

const before = toFirstShortage(openSession(parsed.conditions)); // just before cash runs short
if (!before.ok) throw new Error(before.reason);
const next = step(before.session, 'transaction'); // move forward by one event
if (!next.ok) throw new Error(next.reason);

const { run, position } = next.session;
const { shortage, state } = run.records[position]!;
console.log(shortage); // due: the payment, cash: the cash on hand, short: the missing amount (yen)
console.log(state.receivables); // sales not yet paid for. deal: the month of the order
console.log(statementsAt(run, position).profitAndLoss.total.profit); // 780000, the total profit (yen)
console.log(growthLimit(parsed.conditions)); // the limit on growth: as growth goes up, the last one before cash runs short
```

After `npm install`, save this example as `example.ts` next to `package.json` to run it with Node.js 24. The imports inside `src/` leave out file extensions, so `hooks.mjs` is needed to fill them in.

```sh
node --import ./prototypes/phase1/hooks.mjs example.ts
```

The requirements are in [docs/requirements.md](docs/requirements.md) and the design is in [docs/architecture.md](docs/architecture.md). They are both in Japanese.

## License

[MIT](LICENSE). The licenses of the bundled libraries are on the site ([React](https://rex0220.github.io/cash-gap-lens/third-party-licenses.md), [Tailwind CSS](https://rex0220.github.io/cash-gap-lens/tailwindcss-license.txt)).
