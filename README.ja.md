# Cash Gap Lens

**黒字なのに、なぜ現金が尽きるのか** — [English](README.md)

Cash Gap Lens は、ブラウザーで動く、会社のお金の教材です。小さな会社の取引を 1 件ずつ進めて・戻して、利益と現金の間に「すき間」ができるしくみをのぞけます。利益は、納品したときに、売上から原価を引いて数えますが、代金が入るのは、後になることがあります。その間に支払いが来ると、黒字のままでも、現金が足りなくなることがあります。Z80 CPU を 1 命令ずつのぞく [Z80 Lens](https://github.com/rex0220/z80-lens)、機械式時計を 1 ビートずつのぞく [Watch Lens](https://github.com/rex0220/watch-lens)、エンジンをクランクの角度でのぞく [Engine Lens](https://github.com/rex0220/engine-lens)、原子炉をのぞく [Reactor Lens](https://github.com/rex0220/reactor-lens)、弦と管の音をのぞく [Acoustic Lens](https://github.com/rex0220/acoustic-lens)、アンテナのビームをのぞく [Array Lens](https://github.com/rex0220/array-lens) の姉妹作です。

**動かす:** <https://rex0220.github.io/cash-gap-lens/>

![「伸びる会社」が、3 か月目に、現金が足りなくなって止まった画面。左のすき間の図では、元手と利益を足した線が 278 まで上がり、現金の線は 116 で、✕ に「12 足りない」とある。右に、黒字のまま支払えないという解説と、まだ入金されていない売上の納品へ戻るボタン、取引の流れ、3 つの表が並ぶ](docs/images/short-ja.png)

## できること

- **進めて、戻す。** `Step ▶` で、取引を 1 件ずつか 1 か月ずつ進め、`◀ Step Back` で戻します。戻した所の額は、前に見たときとすべて同じです。`▶ Run` で、動かし続けることもできます。
- **すき間を見る。** `すき間の図` では、元手と利益を足した線と、現金の線の間が、すき間です。間の塗りの色と模様で、まだ入金されていない売上や、まだ払っていない代金が、いくらあるかが分かります。
- **足りなくなった所から、原因へ戻る。** 現金が足りなければ、支払わずに、そこで止まります。まだ入金されていない売上のボタンを押すと、その売上を納品した所へ戻ります。足りない分を元手に足したら、その後がどうなるかも見られます。
- **条件を変えて、比べる。** 売上の伸び、入金と支払いの時期、前金、借入などを変えると、変える前の線が、点線で重なります。`現金の分かれ目へ` を押すと、現金に違いが出た、最初の取引へ移ります。
- **伸びの上限を見る。** いまの条件で、売上が毎月いくらずつ増えるところまでなら現金が足りるかを、いつも出します。
- **注文ごとに見る。** `取引の流れ` では、注文 1 件が 1 行です。代金が入るのが遅いほど、すき間は大きくなります。原価を払うのが遅いほど、取引先に待ってもらう分だけ、小さくなります。
- **帳簿を読む。** `損益計算書`・`貸借対照表`・`現金の動き` と、仕訳（取引を帳簿に付ける書き方）が、いつも図と同じ所の額を出します。
- **眺める。** `⛶ 眺める` を押すと、窓いっぱいの図で、7 つの実験が順に進みます。
- **見せる。** `URL をコピー` で作ったリンクを開くと、同じ条件が、同じ所の、同じ見え方で出ます。
- **使い方を読む。** 右上の `?` で、使い方の案内が開きます。はじめの手順、画面の見かた、ことば、何を計算しているかを読めます。開いている間も、動きは止まりません。

画面の文は、日本語と英語を切り替えられます。

## 7 つの実験

どの会社も、毎月黒字です。標準の会社は、初めの元手が 200、初めの月の売上が 100、原価が売上の 80% で、代金は翌々月末に入り、原価は当月末に払います。単位は万円です。

| 実験 | 見どころ |
|---|---|
| 横ばいの会社 | 売上は毎月 100。現金は 2 か月目の月末に 40 まで減り、その後は増える |
| 伸びる会社 | 売上が毎月 30 ずつ増える。**3 か月目に、128 の支払いに 12 足りない。** そのときの利益の累計は 78 で、まだ入金されていない売上が 290 ある |
| 伸びの上限 | 毎月 20 ずつなら、5・6 か月目の月末の現金がちょうど 0 になるが、支払える。21 ずつだと、5 か月目に 5 足りない |
| 入金を早める | 毎月 30 ずつ増えても、代金が翌月末に入れば足りる。月末の現金は、いちばん少ないときで 116 |
| 前金をもらう | 毎月 30 ずつ増えても、売上の 30% を先に受け取れば足りる。月末の現金は、いちばん少ないときで 71 |
| 支払いを遅らせる | 毎月 30 ずつ増えても、原価を翌月末に払えば足りる。ただし、支払いを待ってもらった分のすき間が、取引先へ移るだけで、勧める方法ではない |
| 借りてつなぐ | 毎月 30 ずつ増える会社が、3 か月目に 100 を借りて、12 か月目に返す。返した後の現金は 6。11 か月目に返すと、20 足りない |

![「入金を早める」を、6 か月目の終わりまで進めて、「伸びる会社」と比べている画面。左のすき間の図では、点線の「前」が 3 か月目に丸の付いた ✕ で止まり、「後」の現金の線は 160 で続いている。右の表に、最少の現金は「前」が「12 足りない」、「後」が 116 とある](docs/images/compare-ja.png)

## 本物の会社と違うところ

- 会社の数字は、どれも説明のために決めた**仮の値**です。実在の会社のものではありません。
- 給料や家賃などの固定費、税、利息、在庫、設備投資、手形、入金の遅れや貸し倒れは、計算しません。取引先の会社の現金も、計算しません。
- 月末は、入金が先、支払いが後と決めています。順を逆にすると、横ばいの会社でも、現金が足りなくなります。
- 足りなくなった後の続きは、足りない分を元手に足したとしたら、という仮の話です。足した元手は、返しません。
- 足りるかどうかは、36 か月の中だけで調べています。
- 現金が足りずに支払えないことと、倒産は、同じではありません。ここで計算しているのは、支払えるかどうかだけです。

自分の会社の資金繰りを予測したり、診断したりする道具ではありません。経営や融資の助言もしません。画面の図と数字は、どれも、同じ 1 つの計算の結果です。

すべてブラウザーの中で動きます。条件も、サーバーに送りません。言語の選択だけを、ブラウザーに覚えておきます。動作を確かめたのは、macOS の Chrome です。

## 開発

Node.js 22.12 以上（23 と 25 を除く）が要ります。

```sh
npm install
npm run dev        # 開発用の画面
npm run typecheck
npm run lint
npm test
npm run build
```

`src/engine/` の計算は、DOM も外部の部品も使わない TypeScript で、Node.js でも動きます。金額は円の整数で計算し、画面に出す所だけで万円に直します。7 つの実験の条件は [`src/samples/`](src/samples/) にあります。

```ts
import { growthLimit, openSession, parseConditions, STANDARD, statementsAt, step, toFirstShortage } from './src/engine';

const parsed = parseConditions({ ...STANDARD, growth: 300_000 }); // 売上が、毎月 30 万円ずつ増える
if (!parsed.ok) throw new Error(JSON.stringify(parsed.diagnostics));

const before = toFirstShortage(openSession(parsed.conditions)); // 現金が足りなくなる、すぐ前へ
if (!before.ok) throw new Error(before.reason);
const next = step(before.session, 'transaction'); // 取引を 1 件だけ進める
if (!next.ok) throw new Error(next.reason);

const { run, position } = next.session;
const { shortage, state } = run.records[position]!;
console.log(shortage); // 払う額 due、現金 cash、足りない額 short（円）
console.log(state.receivables); // まだ入金されていない売上。deal は、何か月目の注文か
console.log(statementsAt(run, position).profitAndLoss.total.profit); // 780000。利益の累計（円）
console.log(growthLimit(parsed.conditions)); // 現金が足りる、いちばん大きい伸び
```

`npm install` の後、この例を `example.ts` に書いて、`package.json` と同じフォルダーに置くと、Node.js 24 で動かせます。`src/` の中の読み込みは、拡張子を省いて書いてあるので、それを補う `hooks.mjs` を付けます。

```sh
node --import ./prototypes/phase1/hooks.mjs example.ts
```

要件は [docs/requirements.md](docs/requirements.md)、設計は [docs/architecture.md](docs/architecture.md) にあります。

## ライセンス

[MIT](LICENSE)。同梱しているライブラリのライセンスは、サイトに置いてあります（[React](https://rex0220.github.io/cash-gap-lens/third-party-licenses.md)、[Tailwind CSS](https://rex0220.github.io/cash-gap-lens/tailwindcss-license.txt)）。
