# Cash Gap Lens

**黒字なのに、なぜ現金が尽きるのか** — [English](README.md)

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、利益と現金の間に「すき間」ができるしくみをのぞく、ブラウザー教材（になる予定のもの）です。売上は、納品したときに利益になりますが、現金は後から入ります。その間に支払いが来ると、黒字のままでも、現金が足りなくなることがあります。Z80 CPU を 1 命令ずつのぞく [Z80 Lens](https://github.com/rex0220/z80-lens)、機械式時計を 1 ビートずつのぞく [Watch Lens](https://github.com/rex0220/watch-lens)、ガソリンエンジンをのぞく [Engine Lens](https://github.com/rex0220/engine-lens) の姉妹作です。

> **作っている途中です。** できているのは、計算のエンジンだけです。開いて動かせるページは、まだありません。

## エンジンができること

- **取引を 1 件ずつ記録する。** 受注、納品、入金、原価の支払い、借入と返済を、36 か月ぶん記録します。現金と利益は、必ず仕訳（取引を帳簿に付ける書き方）を通って変わります。
- **進めて、戻す。** 取引 1 件ずつか、1 か月ずつ動きます。戻した所の帳簿は、前に見たときとすべて同じです。
- **足りなくなった所から、原因へ戻る。** 現金が足りなければ、支払わずにそこで止まります。足りない額と、まだ入金されていない売上が分かり、その売上の納品まで戻れます。
- **1 つの記録から全部を出す。** 損益計算書、貸借対照表、現金の動き、利益と現金のすき間を、どれも同じ記録から求めます。
- **伸びの上限を求める。** 売上が毎月いくらずつ増えるところまでなら、36 か月の間、現金が足りるかを調べます。

## 7 つの実験

どの会社も、毎月黒字です。標準の会社は、初めの元手が 200、初めの月の売上が 100、原価が売上の 80% で、売上は翌々月末に入金され、原価は当月末に払います。単位は万円です。

| 実験 | 起きること |
|---|---|
| 横ばいの会社 | 売上は毎月 100。現金は 2 か月目の月末に 40 まで減り、その後は増える |
| 伸びる会社 | 売上が毎月 30 ずつ増える。**3 か月目に、128 の支払いに 12 足りない。** そのときの利益の累計は 78 で、まだ入金されていない売上が 290 ある |
| 伸びの上限 | 毎月 20 ずつなら、5・6 か月目の月末の現金がちょうど 0 になるが、支払える。21 ずつだと、5 か月目に 5 足りない |
| 入金を早める | 毎月 30 ずつ増えても、翌月末に入金されれば足りる。いちばん少ない月末で 116 |
| 前金をもらう | 毎月 30 ずつ増えても、売上の 30% を先に受け取れば足りる。いちばん少ない月末で 71 |
| 支払いを遅らせる | 毎月 30 ずつ増えても、原価を翌月末に払えば足りる。ただし、支払いを待ってもらった分のすき間が、取引先へ移るだけで、勧める方法ではない |
| 借りてつなぐ | 毎月 30 ずつ増える会社が、3 か月目に 100 借りて、12 か月目に返す。返した月の現金は 6。11 か月目に返すと、20 足りない |

## 本物の会社と違うところ

- 会社の数値は、どれも説明のための**仮の値**です。実在の会社のものではありません。
- 給料や家賃などの固定費、税、利息、在庫、設備投資、入金の遅れは計算しません。
- 月末は、入金が先、支払いが後と決めています。順を逆にすると、横ばいの会社でも現金が足りなくなります。
- 現金が足りないときは、足りない分を元手として足した場合の続きを見られます。足した元手は返しません。

自分の会社の資金繰りを予測したり、診断したりする道具ではありません。経営や融資の助言もしません。

## 開発

Node.js 22.12 以上（23 と 25 を除く）が要ります。

```sh
npm install
npm run typecheck
npm run lint
npm test
```

`src/engine/` のエンジンは、DOM も外部の部品も使わない TypeScript です。金額は円の整数で計算します。7 つの実験の条件は [`src/samples/`](src/samples/) にあります。

```ts
import { growthLimit, openSession, parseConditions, STANDARD, statementsAt, step, toFirstShortage } from './src/engine';

const parsed = parseConditions({ ...STANDARD, growth: 300_000 }); // 売上が毎月 30 万円ずつ増える
if (!parsed.ok) throw new Error(JSON.stringify(parsed.diagnostics));

const before = toFirstShortage(openSession(parsed.conditions)); // 現金が足りなくなる直前へ
if (before.ok) {
  const next = step(before.session, 'transaction'); // 取引を 1 件だけ進める
  if (next.ok) {
    const { run, position } = next.session;
    run.records[position]?.shortage?.short; // 足りない額（円）
    run.records[position]?.state.receivables; // まだ入金されていない売上
    statementsAt(run, position).profitAndLoss.total.profit; // 利益の累計（円）
  }
}
growthLimit(parsed.conditions); // 現金が足りる、いちばん大きい伸び
```

要件は [docs/requirements.md](docs/requirements.md)、設計は [docs/architecture.md](docs/architecture.md) にあります。

## ライセンス

[MIT](LICENSE)
