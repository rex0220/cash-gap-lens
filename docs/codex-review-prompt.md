# Codex レビュー依頼文

レビューのたびに、「共通の指示」と、その回の節を渡す。読み出し専用で動かす。

```sh
cd ~/Projects/cash-gap-lens
codex exec -s read-only -o /tmp/cash-gap-lens-（回）.md "docs/codex-review-prompt.md の「共通の指示」と「（その回の節の名前）」に従って、レビューしてください。"
```

写真を添える回は、`-i 写真1.png -i 写真2.png …` を足す。使い捨ての写しを見せる回は、頼む文の終わりに「写し（`SPIKE`）は（場所）にあります。」と足す。

| 回 | 対象 | 結果 |
|---|---|---|
| 0A・0B | Phase 0 の要件・設計・実装（`708b724`） | どちらも「直せば進んでよい」。0A は Major 3・Minor 3、0B は Major 5・Minor 4。反映済み（設計書の付録 C） |
| 0C | 0A・0B を反映した差分（`b2f3398..1e40e7b`） | 「直せば進んでよい」。Minor 4。反映済み（設計書の付録 C.4） |
| 1A・1B | Phase 1 の設計（`6297f2d`。設計書 0.13 の 4・5 章と付録 D、要件 0.9） | どちらも「直せば進んでよい」。1A は Major 5・Minor 4、1B は Critical 1・Major 9・Minor 5。反映済み（設計書の付録 C.5） |
| 1R | 1A・1B を反映した差分（`6297f2d..89e99be`。設計書 0.14、要件 0.10、見本と道具） | 「直せば進んでよい」。Major 5・Minor 3。反映済み（設計書の付録 C.6） |
| 1C・1D・1E | Phase 1 の実装の 1〜4（`3f394cb..27de55e`。設計書 0.19、要件 0.11） | 3 本とも「直せば進んでよい」。1C は Major 3・Minor 1、1D は Critical 1・Major 1・Minor 1、1E は Critical 1・Major 4・Minor 3。反映済み（設計書の付録 C.7） |
| 1F | 1C・1D・1E を反映した差分（`b0a5836..14e7ffa`。設計書 0.20、要件 0.11） | 「直せば進んでよい」。Major 2・Minor 1。反映済み（設計書の付録 C.8） |
| 1G・1H・1I | Phase 1 の実装の 5〜7（`1752f4b..79c22f5`。設計書 0.24、要件 0.11）。公開の前の、最後のレビュー | 3 本とも「直せば進んでよい」。1G は Major 1・Minor 1、1H は Major 3・Minor 2、1I は Major 3・Minor 3。反映済み（設計書の付録 C.9） |
| 1J | 1G・1H・1I を反映した差分（`4945ff1..3bf4ab2`。設計書 0.25、要件 0.12）。公開の直前 | 直せば進んでよい。Major 3・Minor 3。反映済み（付録 C.10） |
| 2A・2B | Phase 2「長い開発」の設計（`8fec34e`。設計書 0.30 の 6 章と付録 E、AD-23〜27、要件 0.14） | どちらも「直せば進んでよい」。2A は Critical 1・Major 5・Minor 2、2B は Critical 1・Major 6・Minor 3。反映済み（設計書の付録 C.11） |
| 2R | 2A・2B を反映した差分（`8fec34e..5e79eac`。設計書 0.31、要件 0.15） | 「直せば進んでよい」。Major 2・Minor 1。反映済み（設計書の付録 C.12） |
| 2C・2D・2E | Phase 2 の実装の 1〜6（`c47bcbf..a010101`。設計書 0.38、要件 0.15）。v1.1.0 の公開の前の、最後のレビュー | 3 本とも「直せば進んでよい」。2C は Major 1・Minor 2、2D は Major 2・Minor 2、2E は Critical 1・Major 3・Minor 3。反映済み（設計書の付録 C.13） |

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）と Phase 1（画面）は終わり、2026-12-30 に v1.0.0 を公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは Phase 2「長い開発（仕掛品）」（v1.1.0）の実装の 1〜6 を終えた所で、**公開しているのは、まだ v1.0.0 です**（手元の main が先に進んでいる）。

- ファイルを書き換えないでください。読むことと、コマンドで確かめることだけをしてください。一時ファイルも作れないので、自分の計算は `node --input-type=module -e '…'` で動かしてください。隣で、ほかの作品の検査が動いていることがあります。計算は 1 つずつ、1 分以内で終わる大きさにしてください（全数が大きすぎれば、でたらめに選んだ条件で見る）。
- 主張は、文書の文だけで判断せず、式の導き直し・計算・コードの実行で確かめてください。確かめられなかったことは「未確認」と書いてください。
- 推測で指摘を水増ししないでください。無ければ「指摘なし」と書いてください。好みの改善は書かないでください。
- 日本語で書いてください。

読むもの:

| 文書 | 中身 |
|---|---|
| `docs/requirements.md` | **要件の正本** |
| `docs/architecture.md` | 設計と判断（`AD-`）。3 章が Phase 0、5 章が Phase 1、**6 章が Phase 2**。試作の記録（付録 A・D、**Phase 2 は付録 E**）、実装の記録（付録 B）、レビューの記録（付録 C） |
| `docs/cash-gap-lens-plan.md` | 企画書。出発点の文書で、書き換えない |
| `CLAUDE.md` | 作業の決まり |
| `README.ja.md`・`README.md` | 公開するリポジトリの説明（日本語と英語）。写真は `docs/images/` |
| `src/`・`tests/` | 製品のコードとテスト。計算は `src/engine/`、実験は `src/samples/`、解説の場面と結末の中身は `src/explain/`、見え方の値と共有 URL は `src/share/`、言葉と使い方の案内は `src/text/`、画面は `src/ui/`（`model/` は、React も DOM も使わない部分） |
| `scripts/`・`.github/workflows/ci.yml` | 共有 URL の一覧を作る道具、公開するもの（`dist/`）の確かめ、確かめと公開のワークフロー |
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは、`check-screen.mjs`（並び）、`check-hand.mjs`（本物の入力と時間）、`check-share.mjs`（共有 URL を開く・コピーする）、`check-help.mjs`・`check-guide.mjs`（案内の並びと、11 の手順）、`check-urls.mjs`・`check-touch.mjs`・`check-targets.mjs`（公開する形での、URL の一覧、指の操作、触れる所の大きさ）。README の写真を撮るのは `photos.mjs`。**Chrome が要るので、読み出し専用では動かない。読んで確かめる** |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章で「Array の 4.13 のとおり」と書いた所は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 の設計は、2A・2B と、その差分の 2R のレビューを受け、指摘を反映した（付録 C.11・C.12）。Phase 2 の**実装**が、レビューを受けるのは、今回が初めて。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.12）と、設計書 5.17・6.14・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れ、納品の遅れ、中間金、進み具合に応じて売上を数える方法など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0 は公開した。公開した共有 URL の約束（SHR-01）は始まっていて、`tests/urls/v1.0.0.txt`（167 件）と 7 つの実験の定義は、書き直さない。v1.0.0 の画面と文の、好みの直しは要らない。Phase 2 を足したせいで誤りになったものと、v1.0.0 から変わってしまったものは指摘する。
- **版 2 の共有 URL、足した 2 つの実験の定義、`tests/urls/v1.1.0.txt`（246 件）は、v1.1.0 のタグを付けるまでなら直せる**。タグの後は、書き直さない（SHR-01）。
- main に push すると、公開しているサイトが替わる。実装の 7（公開）までは、手元のコミットだけにする。
- Safari、読み上げ、本物のスマートフォン、英語を母語とする人の目では、まだ確かめていない（設計書の付録 B.18）。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。Chrome での並び・操作・時間は確かめた（同じ付録 B.18）。
- インターネットには出られない。外部の仕様や基準は、知っていることで判断し、確かめられなければ「未確認」と書く。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えない。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 1,080 件（38 のファイル）、20 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/development.test.ts tests/records.test.ts tests/url.test.ts tests/urls.test.ts tests/story-long.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/development.test.tsx tests/ui/share.test.tsx                                                           # 画面の部品（happy-dom）
```

計算は、次のように動かす。金額は、どこでも円で渡す。実験の名前は `flat-1`・`growing-1`・`limit-1`・`early-receipt-1`・`advance-1`・`late-payment-1`・`loan-1` と、足した `long-1`（開発が長い会社）・`long-advance-1`（長い開発で前金をもらう）。

```sh
node --input-type=module -e '
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { for (const end of s.startsWith(".") ? ["", ".ts", "/index.ts"] : []) try { return n(s + end, c); } catch {} return n(s, c); } });
const { parseConditions, STANDARD, createRun, statementsAt, outcomeOf, growthLimit, openSession, step, divergenceOf, crossingOf, placesOf } = await import("./src/engine/index.ts");
const { runInOrder, MONTH_ORDER } = await import("./src/engine/run.ts");   // 取引の順を変えて動かせる
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { naive } = await import("./tests/naive.ts");                        // 仕訳を使わずに書いた計算
const { faultsOf } = await import("./tests/faults.ts");                    // 記録の列の、帳簿と金額の誤りを探す
const { ENDS } = await import("./tests/helpers.ts");                       // 範囲の端の 672 通り（開発 1 か月）
const [flat, long] = ["flat-1", "long-1"].map((id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions));
const { shortage, state } = long.records[17];
console.log(long.records.length, shortage, state.works, state.payables, statementsAt(long, 17).balanceSheet);
console.log(naive(long.conditions).topUps, faultsOf(long), divergenceOf(long, flat, "cash"), crossingOf(long, flat), placesOf(long).slice(0, 5));
console.log(growthLimit({ ...STANDARD, developmentMonths: 3, costRate: 68, receiptLag: 1, advanceRate: 30, capital: 460000 }));   // 上にも足りる所がある
console.log(EXPERIMENTS.length, MONTH_ORDER, runInOrder(long.conditions, MONTH_ORDER).firstShortage, ENDS.length, parseConditions({ ...STANDARD, developmentMonths: 7 }));'
```

上から、「開発が長い会社」の記録の数 175、5 か月目の 80 万円の不足、作りかけの 3 件（60・40・20 万円）と払う前の 4 件、貸借対照表。足した合計 800000、誤りなし、現金の分かれ目（前 120、後 180 万円）、月末の現金が 4 か月目に逆になること（前 80、後 0 万円）。上限 10000（`isShortAbove: false` は、それより上にも足りる伸びがあるという意味）。実験の数 9、1 か月の順、初めの不足の番号 17、672、開発 7 か月を断る答え、を書き出す。

図と解説と画面は、次のように動かす。`hooks.mjs` は、拡張子の無い読み込みと TSX を、Node.js だけで読むための決まり。`stage.mjs` は、製品の画面を happy-dom の上で動かし、時計を手で進める道具。並びと見た目、フォーカスの本当の動きは、これでは分からない。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { explain } = await import("./src/explain/index.ts");
const { TEXTS, tellStory } = await import("./src/text/index.ts");
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { createRun, openSession } = await import("./src/engine/index.ts");
const { gapFigure } = await import("./src/ui/model/gap.ts");                // すき間の図の形
const { flowFigure } = await import("./src/ui/model/flow.ts");              // 取引の流れの形
const { FIRST_VIEW } = await import("./src/share/view.ts");
const [flat, long] = ["flat-1", "long-1"].map((id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions));
for (const position of [3, 13, 17]) console.log(position, tellStory(explain(long, position, flat), TEXTS.ja));
const size = { width: 720, height: 560, fontSize: 12, isSmall: false }, session = openSession(long.conditions, flat.conditions, { position: 17, reached: 17 });
console.log(gapFigure(session, flat, FIRST_VIEW, size, TEXTS.en).labels.map((label) => label.text), flowFigure(session, size, TEXTS.ja).rows.map(({ deal, bars }) => [deal, bars.length]));'
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, slide, choose, pass, see, slider } = await import("./prototypes/phase1/stage.mjs");   // 初めは「横ばいの会社」
await choose("long-1"); await press("足りなくなる直前へ"); await press("Step ▶"); console.log(await press("Step ▶"));          // 押せなければ、わけが返る
await press("比べる", "値の欄"); console.log(slider("履歴").value, see()["解説"], see()["値の欄"]);
await press("80 を元手に足して続ける"); await press("▶ Run"); await pass(3000); console.log(see()["解説"], slider("履歴").value);
await slide("開発", 2); await press("English"); console.log(slider("History").getAttribute("aria-valuetext"), see()["Values"]);'
```

1 つめは、1 か月目・4 か月目・5 か月目の原価の支払いの解説（分かれ目、入れ替わり、不足）と、図に書く `Cash 0`・`✕ 80 short`・`Capital + profit 240`・`Gap 240`、取引の流れの 5 つの行を書き出す。2 つめは、押せないわけ、不足の解説と「比べる」の表、足して続けた後の 6 か月目の納品（記録の番号 22）、開発を 2 か月に替えた後の、英語の「比べる」の表を書き出す。

共有 URL と案内は、次のように動かす。`HASH_OF_PAGE` に `#` の後ろを書くと、それを開いて始める（`LANGUAGE_OF_PAGE=en` で英語）。`visit` は、開いたまま `#` の後ろを替える。「URL をコピー」は、クリップボードに書く代わりに、`copied` に足す。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { decodeShare, encodeShare } = await import("./src/share/url.ts");
const { readingsOf, asFirst } = await import("./tests/readings.ts");       // 一覧に書く読み出し。asFirst は、v1.0.0 の一覧の形にそろえる
const { readFileSync } = await import("node:fs");
const linesOf = (version) => readFileSync("tests/urls/" + version + ".txt", "utf8").trim().split("\n").slice(1).map((line) => line.split("\t"));
const differ = (version, shape) => linesOf(version).filter(([text, readings]) => { const { shared } = decodeShare(text); return encodeShare(shared) !== text || JSON.stringify(shape(readingsOf(shared))) !== readings; }).length;
const { shared } = decodeShare("v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17");
console.log(encodeShare(shared), readingsOf(shared).at, decodeShare("v=2&now=200.100.0.80.2.0.0.1&at=0"));
console.log(linesOf("v1.0.0").length, differ("v1.0.0", asFirst), linesOf("v1.1.0").length, differ("v1.1.0", (each) => each));'
HASH_OF_PAGE='v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17' node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, visit, copied, see, slider } = await import("./prototypes/phase1/stage.mjs");
const place = () => slider("履歴").getAttribute("aria-valuetext"), notice = () => document.querySelector(".notice")?.textContent;
console.log(place()); await visit("v=1&now=0.100.0.95.2.0.0.1.1.2&at=13"); await press("URL をコピー"); console.log(place(), copied);
await press("Step ▶"); console.log(place(), location.hash === ""); await visit("v=9"); console.log(place(), notice());
await press("使い方"); await press("この計算について"); console.log(see()["Cash Gap Lens の使い方"].slice(0, 120));'
```

1 つめは、書き直した同じ文字、5 か月目の不足の読み出し、両方とも開発 1 か月の版 2 を断る答え、2 つの一覧の行の数と、書き直しか読み出しが違うものの数（`167 0 246 0`）を書き出す。2 つめは、不足の所、版 1 の URL を開いてコピーした文字、進めると `#` が消えること、新しい版の URL の知らせ、案内の「この計算について」の初めを書き出す。

v1.0.0 のコードは `git show c4ff367:src/engine/run.ts` のように読める。ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 2 の実装レビュー C（計算・記録・共有 URL）

指摘の ID は `2C-01` からとする。D・E とは見る範囲が違い、同時に動かしてよい。対象は `c47bcbf..a010101` のうち、`src/engine/`、`src/samples/`、`src/share/`、`src/explain/differences.ts`、`src/ui/model/versus.ts`、`scripts/write-records.mjs`・`write-urls.mjs`、`tests/` の `development`・`records`・`compare`・`limit`・`ledger`・`naive`・`range`・`order`・`run`・`samples`・`statements`・`conditions`・`url`・`urls` の `.test.ts` と、`faults.ts`・`naive.ts`・`readings.ts`・`records.ts`・`records-v1.0.0.txt`・`urls/v1.1.0.txt`。設計は 2 章の AD-23〜27、6.1〜6.7・6.10・6.12、付録 B.13・B.17・B.18・E.1・E.2、要件は 4 章（4.1 も）、ACC、STP、DEF、CMP、ENG、SHR、EXP-04・05、TST。

確かめてほしいこと:

1. **長い開発の取引**（BIZ-01・08〜12、6.4）: コードを読む前に、要件だけから、開発 1〜6 か月の、月ごとの取引・仕訳・現金・利益を、自分で立てて計算する。それから製品と比べる。注文を重ねて受けること、原価の出る月と払う月、納品の月、入金の月、前金を受ける月と残りの額、36 か月の終わりに納品していない注文。1 か月ずれていないか。
2. **注文 1 件の額**（`dealOf`、AD-26）: 原価を月に分けるときの丸めと、余りを足す月、前金と残りの切り捨てで、合計が、いつも注文の額と原価に戻るか。伸び 0〜50・原価 50〜95%・前金 0〜50%・開発 1〜6 か月の組を広く動かす。100 円の倍数で、0 円の取引や `-0` が出ないか。36 か月より後に納品する注文の額も、同じ関数で正しいか。
3. **記録の内訳**（`works`・`payables`・`receivables`、ACC-04・05、6.5）: どの記録でも、内訳の合計が残高と合い、注文と月が正しいか。不足で止まった所、足して続けた所、納品と支払いが同じ月に重なる所、前の月までの原価と納品の月の原価がまとまって売上原価になる所。
4. **開発 1 か月が v1.0.0 と同じ**（TST-06、SHR-04、6.12）: `git diff c4ff367..a010101 -- src/engine src/share` を読み、1 か月の会社で結果が変わる道が無いか。控えの 688 通りで気づけない変え方が残っていないか（控えに無い種類の条件、`createRun` の外の関数）。控えを作る道具と、比べるテストが、同じ誤りを同時に持たないか。
5. **場所・分かれ目・入れ替わり**（`compare.ts`、AD-24、CMP-03・04、EXP-05、P35、6.6）: 開発の月数が違う 2 つの会社で、同じ場所の取引どうしを比べているか。`divergenceOf` と `crossingOf` を、総当たりで別に書いたものと比べる。同じ額の月、1 か月目の不足、片方だけの不足、足した後、一度も差が付かない組、2 回以上逆になる組。`first`（初めに多いほう）と `since` の意味が、使う側の文と合うか。
6. **伸びの上限**（`limit.ts`、DEF-03、6.7）: 0 から 1 ずつ上げて、初めて足りなくなる 1 つ手前を、いつも返すか。`isShortAbove` が、上に足りる伸びがあるときだけ `false` になるか。不足する伸びの数え方と、結末の 1 行の言い方が合うか。途中で調べるのをやめる所で、上にある足りる伸びを見逃さないか。
7. **版 2 の共有 URL**（`url.ts`、SHR-01・04、6.10。**公開した後は変えられないので、特に見る**）: 数の並びの順と個数、借入があるときの場所、版 1 に 8 個以上の数・版 2 に 7 個の数を渡したとき、両方とも開発 1 か月の版 2、「前」だけが 2 か月以上の組、`at`・`to` が記録の数の前後。画面で作れるすべての状態が、書いて開くと同じになるか。理由の種類（開けない・新しい版）が正しいか。後の版で条件や取引を足すとき、版 2 の `at` を読み違えずに移せるか（AD-22・23）。いまなら直せる、書き方のまずさが無いか。
8. **一覧**（`urls/v1.1.0.txt`、`write-urls.mjs`、`urls.test.ts`、TST-05）: 246 行が、6.12 に書いたものを覆うか。エンジンの順・丸め・月の数え方、URL の並びを変えたとき、一覧のどれかの行が必ず違うか。誤った式を `node` で入れて確かめる。覆っていない、後で壊れやすい所。`asFirst` が、v1.0.0 の一覧との違いを隠さないか。
9. **足した 2 つの実験**（`samples/index.ts`、7 章、EXP-04、6.3）: 条件、比べる相手、名前。要件の表の数値（80 の不足、最少 70、上限 0 でも不足・30、記録の数）を、自分で計算して比べる。タグの後は変えられない定義として、足りないものが無いか。
10. **テストの強さ**: `naive.ts` が、エンジンと同じ考え違いをしていないか（別の道筋で計算しているか）。`faults.ts` が見ない誤り。範囲の端の 4,032 通りで見つからず、端でない条件でだけ起きる誤りが無いか、でたらめに選んだ条件で探す。

写真は添えない。最後に、この計算・実験・URL の書き方のまま、v1.1.0 を公開してよいかを判定する。

## Phase 2 の実装レビュー D（図・解説・案内・README と、会計の説明）

指摘の ID は `2D-01` からとする。C・E とは見る範囲が違い、同時に動かしてよい。対象は `c47bcbf..a010101` のうち、`src/explain/`、`src/text/`、`src/ui/model/` の `gap`・`flow`・`equation`・`versus`・`gaze`、`src/ui/panels/` の `GapChart`・`FlowChart`・`Fills`・`FigurePanel`・`StoryPanel`・`EquationPanel`・`StatementsTab`・`VersusTab`・`LimitTab`・`OutcomeLine`・`Gaze`、`README.ja.md`・`README.md`、`docs/images/`、`tests/` の `story`・`story-long`・`story-split`・`text`・`gap`・`flow`・`versus`・`help`・`readme` の `.test.ts` と `stories.ts`。設計は 6.8・6.9・6.11、付録 B.14〜B.16・B.18、要件は 0.1・2.2・4.1・8.1、ACC-05、STP-04、GEN、EXP、BIZ-07・10、UI-02〜04・06・11・14〜17、HLP、REL-02。

確かめてほしいこと:

1. **すき間の図**（UI-02・14、6.8、P32・P39）: 作りかけの塗りの高さと向き、売掛金・買掛金・前受金との重なり、0 より下、納品したときの動き。塗りの合計が、「元手 ＋ 利益」と現金の差になるか。図の下の説明が、いつ出て、いつ出ないか。塗りの一部が隠れることで、誤解が起きないか。
2. **取引の流れ**（UI-15、6.8、P38）: 上の段（作りかけ → 売掛金）と下の段（まだ払っていない原価がある間）が、記録の `works`・`receivables`・`payables` と、いつも合うか。払った・いま待っている・これから、の描き分け。36 か月より後の分、不足で止まった所、足して続けた後、前金。省いた字（入らない額、間をあけた月の字）のせいで、違う行や月に読める所が無いか。
3. **解説の文**（UI-03・04、GEN-04・05、6.9）: 開発 1〜6 か月、入金と支払いの時期、前金、借入、伸び、足した後、比べる・比べない、「前」だけが長い、をでたらめに組み合わせ、`tellStory` の文を、記録の値と突き合わせる。注文の数、まだ納品していない数、月、額、「何か月早い」、「その月の合計」。同じ場面で 2 つの文が食い違わないか。2 つの言語で、同じことを書いているか。
4. **入れ替わりと分かれ目の文**（EXP-05、P35、6.9）: 「初めは、開発の長いほうの現金が多い」「原価を分けて払うため」「納品が遅い分、入金も遅い」が、ほかの条件（元手・伸び・入金・支払い・前金・借入）も違う組で、うそにならないか。原価が分かれたせいで足りなくなる、と読めないか。出すはずの組で出ないこと、出さないはずの組で出ることが無いか。
5. **初めの納品より前の不足**と、作りかけの注文（BIZ-10、STP-04、6.9）: 利益がまだ 0 の会社に、「黒字のまま」と書かないか。戻る先のボタンの名前と、本当に移る所が合うか。
6. **因果の説明**（「必ず見る 4 点」の 4）: 簿記を知らない人が読んで、次のように誤解しないか。長い開発そのものが損になる、原価を後で払えば安全、前金をもらえば足りなくならない、仕掛品は現金の代わりになる、利益は納品まで無いのに会社は損をしている。前金を、だれでももらえるように書いていないか（EXP-06）。
7. **会計の言葉と、売上を数える時期**（BIZ-10、REL-02、6.11）: 仕掛品、売上原価、前受金、費用にする時、の説明が正しいか。案内と README の「契約や作るものによって、進み具合に応じて数えることもある」と、出典の項（企業会計基準第 29 号の 38・39・41 項、IFRS 15 の 35・38・39 項）が、知っている範囲で合うか。言い過ぎや、足りないただし書き。
8. **案内**（HLP-04、6.11）: 11 の手順を、`stage.mjs` で、2 つの言語で、書いたとおりに動かす。とくに足した 10（開発が長い会社）。別の実験、比べていない、取引の流れ、単位「1 件」、共有 URL で開いた所から始めても、書いたとおりになるか。「画面の見かた」「動かし方」「ことば」「この計算について」の文に、開発が 2 か月以上の会社で、または 1 か月の会社で、誤りになるものが残っていないか。
9. **README**（日英）: 機能・条件・数・制限・コードの例（実行する）・写真の説明（写真を開いて見る）が合うか。2 つの言語で、書いてあることが違わないか。省いたもの（要件 2.2）が、漏れなく書いてあるか。
10. **英語**: 足した文と名前（Long projects、“Long, with a deposit”、work in progress、“pre-delivery costs”、「眺める」の 2 つの文）が、意味が正しく、自然か。会計の言い方として、おかしくないか。
11. **言葉の決まり**（CLAUDE.md の「題材」「言葉」、BIZ-07、EXP-01）: 助言、「倒産」との言い切り、「初めて」「唯一」、出典の無い統計や制度。説明の無い専門の言葉。同じ物の、違う呼び方。
12. **開発 1 か月の会社の文と図**: v1.0.0（`git show c4ff367:…`）から、意味が変わったもの。要件と 6.11 が変えると決めたもののほかに、変わっていないか。

添える写真は 9 枚: README の写真 6 枚（`docs/images/` の `short`・`compare`・`long` の、日本語と英語）、「開発が長い会社」の不足の所の取引の流れ（日本語 1366×768）、同じ会社の支払いを翌月末にして、7 か月目の注文を受けた所の取引の流れ（英語 1366×768）、「眺める」の「開発が長い会社」（日本語 1366×768）。最後に、この図と文のまま、v1.1.0 を公開してよいかを判定する。

## Phase 2 の実装レビュー E（画面・操作・道具・要件の全体・文書・公開の順）

指摘の ID は `2E-01` からとする。C・D とは見る範囲が違い、同時に動かしてよい。対象は `c47bcbf..a010101` のうち、`src/ui/`（`model/` の図の形は D が見る）、`tests/ui/`・`layout.test.ts`、`prototypes/phase1/` の `check-*.mjs`・`photos.mjs`、文書のすべて。**5〜8 は、差分に限らず、リポジトリの全体を見る**。設計は 6.2・6.8・6.12〜6.14 と、5.4・5.5・5.14〜5.16、付録 B.13〜B.18・C.11・C.12、要件はすべて。

確かめてほしいこと:

1. **「開発」のつまみと操作**（UI-14〜16、STP-01〜06、5.4）: つまみを変えたときに、始まりに戻る・「前」が移り変わる・続けて変えているかの区切り・履歴の長さが、ほかのつまみと同じ決まりで動くか。36 か月の途中や、不足の所、足した後、動いている間、「眺める」の後で変えたとき。取引の数が変わった後に、位置が範囲の外を指さないか。
2. **不足のときのボタンと、取引の流れの行**（STP-04、UI-13・15・16）: 入金を待つ注文と作りかけの注文の 2 つの組で、押した後のフォーカス、読み上げの名前、並ぶ順、数が多いとき。行を押せなくする 3 つの場合（移り先が無い、指の機械で 24 ピクセルより低い、小さい図で 8 ピクセルより低い）に、同じ所へ移る別の道が、本当にあるか。キーボードと読み上げの人だけが困る所が無いか。
3. **並び**（`layout.css`、UI-01・12、6.8）: 境の書き方（5.5 の決まり）、`.has-work` と `:not(.has-work)`、`:lang(en)` の詳しさ（specificity）で、負ける所や、意図しない窓に効く所。作りかけが出たり消えたりするとき（実験を替える、比べるのを切る）に、並びが飛ばないか。文字を大きくしたとき。
4. **測る道具**: 付録 B.18 の表に「0 件」「すべて」と書いた結論を、道具が本当に確かめているか。何も見ていないのに合格と出る所、許す幅を広げた所（`check-screen.mjs` の `edge`、`check-targets.mjs` の 1 ピクセルのずれ、`check-touch.mjs` の行の数）で見逃すもの、見ていない場面を、具体的な例で示す。描き替えの時間の書き方が、測ったものと合うか。
5. **要件の全体**: 要件書の要件を、はじめから終わりまで 1 つずつ、満たしているか、確かめるテストか記録があるかを調べる。Phase 2 で足した・書き足したもの（BIZ-08〜12、ACC-05、EXP-04〜06、UI-14〜17、SHR-04、TST-06 ほか）は、特にくわしく。**満たしていないもの・確かめるものが無いもの・「まだ」のまま忘れられているもの**を挙げる。スコープ（2.2）に無いものを、足していないか。調べた ID を、まとまりごとに終わりに並べる。
6. **公開してよいか**: ファイルと、`c4ff367..a010101` の履歴（コミットの文も）に、出してはいけないもの（鍵、手元の場所、他人の文やコード、出典の無い統計）が無いか。`check-dist.mjs` と `ci.yml` が、足したもの（一覧、写真、出典のリンク）で落ちたり、見逃したりしないか。`package.json` の説明や `index.html` の文に、v1.1.0 で誤りになるものが無いか。
7. **前の版との間**: v1.0.0 のページを開いたままの人、v1.0.0 の URL を持っている人、v1.1.0 で作った URL を v1.0.0 のページで開いた人に、起きること。覚えている言語。公開している v1.0.0 のコードは `git show c4ff367:src/share/url.ts` で読める。
8. **公開の順**（6.13 の 7、5.16「公開の順」の 2 から後）: 書いてある順を v1.1.0 に読み替えて行ったとき、足りない確かめ、順が逆の所、戻せなくなる所が無いか。main には、公開していないコミットが 11 個以上たまっていて、1 回の push でサイトが替わる。版の番号を上げるコミット、一覧と 2 つの実験を書き直せなくなる時、オーナーが見る所。
9. **文書**: 要件・設計書・`CLAUDE.md`・README・この依頼文の食い違い。版・変更履歴・章の番号・参照。設計書の 6 章に書いた決まりで、実装と違うもの。付録 B.13〜B.18 の数のうち、読み出し専用で確かめられるもの（テストの数、一覧の行の数、記録の数など）。
10. **テストの強さ**: 6.12 の表の 1 行ずつに、本当に確かめるテストがあるか。名前だけで、中身が弱いもの。

添える写真は 5 枚: 「開発が長い会社」の不足の所を、英語 768×680、日本語 390×844、日本語 844×390（指で使う機械）、英語 1200×600、日本語 320×568 で開いた画面。最後に、公開（6.13 の 7）に進んでよいかを判定する。

## Phase 2 の設計の差分の再レビュー（済み。2R）

2026-12-30 に、`8fec34e..5e79eac` の差分を対象に行った。依頼文の全文は `a010101` にある。18 件の直し、1 か月の取引の表、累計の式、入れ替わりの決まり、納品のときの塗りの底、取引の流れの下の段、原価の支払いの文、文を出す条件の表、伸びの上限、v1.0.0 の記録の控え、実装の順、文書の 12 点。

## Phase 2 の設計レビュー（済み。2A・2B）

2026-12-30 に、`8fec34e` を対象に行った。依頼文の全文は、同じ `8fec34e` にある（使い捨ての写しの動かし方も）。

- 2A（計算・記録・「比べる」・共有 URL・テスト・進め方）: 1 か月の取引と仕訳、記録と状態、場所と分かれ目、入れ替わり、v1.0.0 と同じこと、伸びの上限、共有 URL の版 2、条件が増える響き、テスト、実装の順、数値、文書の 12 点。
- 2B（図・文・画面・案内）: すき間の図、取引の流れの行と月、その読み方、条件・式の欄・表・「比べる」、解説の場面、初めの納品より前の不足と入れ替わりと分かれ目、いまの文で誤りになるもの、因果の説明と会計の言葉、英語、色と模様、眺める・案内・README、売上を数える時期、文書の 13 点。

## Phase 1 の実装の差分の再レビュー（済み。1J）

2026-12-30 に、`4945ff1..3bf4ab2` の差分を対象に行った。依頼文の全文は `c4ff367` にある。13 件の直し、共有 URL の一覧、利益とすき間の言い方、案内の手順、README と案内のテスト、`dist/` の確かめ、重なった ◇、知らせが出ている間の高さ、道具、公開の順、時間の測り方、文書の 12 点。

## Phase 1 の実装レビュー（済み。1G・1H・1I）

2026-12-30 に、`1752f4b..79c22f5` を対象に行った。依頼文の全文は `4945ff1` にある。

- 1G（共有 URL）: 形と検査、往復、足したかどうかの決め方、開く・替わる・消す・コピーする、操作の区切り、公開した後は変えられなくなる決まり、一覧とテスト、知らせとフォーカスの 8 点。
- 1H（使い方の案内・README・ライセンスの表示）: 案内の手順、会計の説明、省いたものと仮の決まり、勧めない・言い切らない、言葉、ダイアログ、README、ライセンスの表示、テストの強さの 9 点。
- 1I（公開のしくみ・測る道具・要件の全体・文書）: 公開のしくみ、`dist/` の確かめ、触れる所の大きさと狭い窓、測る道具、要件の全体、公開してよいか、文書、公開の順の 8 点。

## Phase 1 の実装の差分の再レビュー（済み。1F）

2026-12-30 に、`b0a5836..14e7ffa` の差分を対象に行った。依頼文の全文は `79c22f5` にある。15 件の直し、利益の「ここまで同じ」と「いまは同じ」、「前」の線のつなぎ、帯と縦の線と数の字、Run と Pause、借入のつまみとフォーカス、言葉の説明、どの支払いの不足か、幅の境と狭い窓、並びの検査、テストの強さ、文書の 12 点。

## Phase 1 の実装レビュー（済み。1C・1D・1E）

2026-12-30 に、`3f394cb..27de55e` を対象に行った。依頼文の全文は `b0a5836` にある。

- 1C（図・値・「比べる」と、解説の中身）: すき間の図、印と字、取引の流れ、表・式の欄・履歴・結末、「比べる」、解説の場面と値、分かれ目の段落、因果の説明、眺める、テストの強さの 10 点。
- 1D（再生・操作・眺める・言語の状態と、React の部品）: 操作の表、続けて変えているかの区切り、借入の月、不足と足した後、時計、つまみの作り直しとフォーカス、眺める、言語、押せないボタン、React の使い方、テストの強さの 11 点。
- 1E（文と 2 つの言語・並び・読み上げ・境界・テスト・文書）: 日本語の文、英語の文、単位と数、画面の並び、並びの検査、読み上げとキーボード、境界と部品、要件とテスト、文書の 9 点。

## Phase 1 の設計の差分の再レビュー（済み。1R）

2026-12-29 に、`6297f2d..89e99be` の差分を対象に行った。依頼文の全文は `3f394cb` にある。24 件の直し、帯の右の端で比べる、分かれ目の書き分け、続けて変えているかの区切り、借入の月、つまみの作り直し、不足と足した後、0 より下・印・文字、支払いが翌月末の説明、「いつも出す」もの、共有 URL、案内の手順、テストと道具、要件 0.10 の 14 点。

## Phase 1 の設計レビュー（済み。1A・1B）

2026-12-29 に行った。依頼文の全文は `89e99be` にある。

- 1A（見えるもの）: 場所と「前」のそろえ方、分かれ目、すき間の図の塗り、軸と範囲、印と文字、取引の流れ、結末の 1 行と要る初めの元手、解説、実験ごとの見え方、言葉、眺める、案内の手順、付録 D.1・D.3 の 13 点。
- 1B（操作・画面・URL・テスト・進め方）: 操作の重なり、続けて変えたときの数え方、「前」の移り変わり、エンジンに足す API、共有 URL、画面、眺める、境界、要件とテスト、進め方、文書、付録 D.4・D.5 の測り方の 12 点。

## Phase 0 のレビュー（済み。0A・0B・0C）

2026-12-27 に行った。依頼文の全文は `6297f2d` にある。

- 0A（帳簿と計算）: 仕訳と 3 つの表、順番と時期、不足と足した元手、金額、伸びの上限、要件 7.1 の数値、別に書いた計算、テストの強さ、因果の説明、記録の 10 点。
- 0B（条件・操作・API・テスト）: 条件の検査、位置の移動、使う人から見た動き、変わらないことの約束、公開 API、7 つの実験、要件とテスト、境界と道具、文書の 9 点。
- 0C（0A・0B を反映した差分）: 15 件の直し、言葉、戻る動き、条件の検査、凍結、足したテスト、Phase 1 への申し送り、付録 A に足した値の 8 点。
