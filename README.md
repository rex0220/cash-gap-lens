# Cash Gap Lens

**Why can a profitable company run out of cash?** — [日本語](README.ja.md)

Cash Gap Lens will be a browser teaching tool. You step a small company forward and back, one transaction at a time, and see how a gap opens between its profit and its cash. A sale becomes profit when the goods are delivered, but the cash arrives later. If a payment comes due in between, the company can be short of cash while it is still making a profit. It is a sibling of [Z80 Lens](https://github.com/rex0220/z80-lens), which steps through a Z80 CPU one instruction at a time, [Watch Lens](https://github.com/rex0220/watch-lens), which steps through a mechanical watch one beat at a time, and [Engine Lens](https://github.com/rex0220/engine-lens), which steps through a gasoline engine.

> **Work in progress.** Only the calculation engine is finished. There is no page to open yet.

## What the engine does

- **One transaction at a time.** It records 36 months of orders, deliveries, receipts, cost payments, borrowing and repayment. Cash and profit change only through journal entries, the way transactions are written in the books.
- **Forward and back.** You move by one transaction or by one month. When you go back, the books are exactly as they were.
- **From the shortage back to the cause.** If there is not enough cash, the payment is not made and the company stops there. You can see how much is missing and which sales have not been paid yet, and go back to the delivery of each one.
- **One record for everything.** The income statement, the balance sheet, the cash flow, and the gap between profit and cash all come from the same records.
- **The limit on growth.** It finds how much sales can grow each month without a shortage of cash during the 36 months.

## Seven experiments

Every company here makes a profit every month. The standard company starts with 200 in cash. Its sales are 100 in the first month, and its costs are 80% of sales. Customers pay at the end of the second month after the sale, and the company pays its costs at the end of the same month. Amounts are in units of 10,000 yen.

| Experiment | What happens |
|---|---|
| Flat sales | Sales stay at 100 a month. Cash falls to 40 at the end of month 2 and then rises |
| Growing sales | Sales grow by 30 every month. **In month 3, the company is 12 short for a payment of 128.** Its total profit so far is 78, and 290 of its sales have not been paid yet |
| The limit on growth | With growth of 20 a month, cash is exactly 0 at the end of months 5 and 6, but every payment is made. With 21, the company is 5 short in month 5 |
| Getting paid sooner | Growth is 30 a month, but customers pay one month earlier. There is enough cash. The lowest month-end is 116 |
| Taking a deposit | Growth is 30 a month, but customers pay 30% in advance. There is enough cash. The lowest month-end is 71 |
| Paying later | Growth is 30 a month, but the company pays its costs one month later. There is enough cash, but the part of the gap that the suppliers wait for has only moved to them. This is not a recommendation |
| Borrowing | Growth is 30 a month. The company borrows 100 in month 3 and repays it in month 12, which leaves 6. If it repays in month 11, it is 20 short |

## How this differs from a real company

- All the numbers are **made up** for the explanation. They do not describe a real company.
- Fixed costs such as wages and rent, taxes, interest, inventory, capital investment and late payments are left out.
- At the end of each month, money is assumed to come in before it goes out. In the opposite order, even the company with flat sales runs short.
- After a shortage, you can see what would happen if the owner put in the missing amount. That money is never paid back.

This is not a tool for forecasting or judging the finances of your own company, and it does not give business or lending advice.

## Development

You need Node.js 22.12 or later (except 23 and 25).

```sh
npm install
npm run typecheck
npm run lint
npm test
```

The engine in `src/engine/` is TypeScript that uses neither the DOM nor any external package. Amounts are whole numbers of yen. The conditions of the seven experiments are in [`src/samples/`](src/samples/).

```ts
import { growthLimit, openSession, parseConditions, STANDARD, statementsAt, step, toFirstShortage } from './src/engine';

const parsed = parseConditions({ ...STANDARD, growth: 300_000 }); // sales grow by 300,000 yen every month
if (!parsed.ok) throw new Error(JSON.stringify(parsed.diagnostics));

const before = toFirstShortage(openSession(parsed.conditions)); // just before cash runs short
if (before.ok) {
  const next = step(before.session, 'transaction'); // move forward by one transaction
  if (next.ok) {
    const { run, position } = next.session;
    run.records[position]?.shortage?.short; // the missing amount (yen)
    run.records[position]?.state.receivables; // sales that have not been paid yet
    statementsAt(run, position).profitAndLoss.total.profit; // total profit so far (yen)
  }
}
growthLimit(parsed.conditions); // the largest growth without a shortage
```

The [requirements](docs/requirements.md) and the [design](docs/architecture.md) are written in Japanese.

## License

[MIT](LICENSE)
