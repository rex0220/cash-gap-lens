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
| 2F | 2C・2D・2E を反映した差分（`3a3916c..b875c41`。設計書 0.39、要件 0.16）。v1.1.0 の公開の直前 | 「直せば進んでよい」。Major 2・Minor 1。反映済み（設計書の付録 C.14） |

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）と Phase 1（画面）は終わり、2026-12-30 に v1.0.0 を公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは Phase 2「長い開発（仕掛品）」（v1.1.0）の実装の 1〜6 を終え、そのレビューの指摘を反映した所で、**公開しているのは、まだ v1.0.0 です**（手元の main が先に進んでいる）。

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

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 の設計は 2A・2B と差分の 2R、実装は 2C・2D・2E のレビューを受け、指摘を反映した（付録 C.11〜C.13）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.13）と、設計書 5.17・6.14・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れ、納品の遅れ、中間金、進み具合に応じて売上を数える方法など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0 は公開した。公開した共有 URL の約束（SHR-01）は始まっていて、`tests/urls/v1.0.0.txt`（167 件）と 7 つの実験の定義は、書き直さない。v1.0.0 の画面と文の、好みの直しは要らない。Phase 2 を足したせいで誤りになったものと、v1.0.0 から変わってしまったものは指摘する。
- **版 2 の共有 URL、足した 2 つの実験の定義、`tests/urls/v1.1.0.txt`（246 件）は、v1.1.0 のタグを付けるまでなら直せる**。タグの後は、書き直さない（SHR-01）。
- main に push すると、公開しているサイトが替わる。実装の 7（公開）までは、手元のコミットだけにする。
- Safari、読み上げ、本物のスマートフォン、英語を母語とする人の目では、まだ確かめていない（設計書の付録 B.18）。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。Chrome での並び・操作・時間は確かめた（付録 B.18・C.13）。
- インターネットには出られない。外部の仕様や基準は、知っていることで判断し、確かめられなければ「未確認」と書く。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えない。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 1,084 件（40 のファイル）、20 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/development.test.ts tests/records.test.ts tests/url.test.ts tests/urls.test.ts tests/story-months.test.ts   # 画面の無いもの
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

## Phase 2 の実装の差分の再レビュー（2F）

指摘の ID は `2F-01` からとする。対象は、2C・2D・2E の 14 件を反映した差分。これが終わると、公開（6.13 の 7）に進む。

```sh
git diff 3a3916c..b875c41 -- src README.md README.ja.md scripts
git diff 3a3916c..b875c41 -- tests prototypes/phase1
git diff 3a3916c..b875c41 -- docs CLAUDE.md
```

14 件の指摘と裁定、反映の途中で見つけて直したことは、設計書の付録 C.13 にある。前のファイルは `git show 3a3916c:src/text/story-ja.ts` のように読める。**見るのは、直しが足りているかと、直したせいで生まれた誤り**。差分に関わらない所の新しい指摘は、Critical か Major に当たるものだけを書く。エンジン（`src/engine/`）、共有 URL（`src/share/`）、実験の定義（`src/samples/`）、2 つの一覧（`tests/urls/`）は、この差分で変えていない。

確かめてほしいこと:

1. **14 件の直し**: 1 件ずつ、C.13 に書いた直し方が、書いた場所に本当に入り、元の問題が無くなったか。同じ種類の誤りが、ほかの所（解説、図の読み上げの名前、案内、README、設計書、要件）に残っていないか。とくに、英語の spent のように「もう払った」と読める言い方、「まだ納品していない」と「着いたことがない」の混ざり、「初めの月の売上」。
2. **注文ごとの原価の内訳**（2E-01、P40、UI-15、6.9、`story.ts` の `work`）: 開発 2〜6 か月、支払いの当月末と翌月末、36 か月の終わりの近く、足して続けた後で、内訳の月と額が、その月に出た原価と合い、合計が初めの文の額と合うか。`payables` から選ぶので、支払いの後や、同じ月の納品の注文で、抜けるもの・余るものが無いか。1 件だけのときに省くことと、納品する月の、最後の分の原価（この場面に出るか）を、案内の「注文ごとに読めます」と比べる。要件の「どの窓でも読める」が、これで満たされるか。
3. **入れ替わりの文**（2C-02、`crossing`・`turn`）: 「初めて差が付いた 2 か月目は」と「初めは」が、差の付く月と、そのとき多いほうについて、いつも正しいか。同じ額の月が、途中や、逆になる直前に挟まる組、3 か月目より後に差が付く組、「前」が多い組、片方が不足で止まる組を、でたらめに選んだ条件で探す。英語の “in month 2, when the two first differ”・“In month 2, when they first differed” が、日本語と同じ意味で、時制が前後の文と合うか。
4. **行の移り先の説明**（2D-02・2E-02）: 図の下の説明、案内、行の読み上げの名前、本当の動きの 4 つが、納品まで進んで戻ったとき、「前」と比べているとき、足して続けた後、共有 URL（`to` のある・無い）で開いたときも合うか。1 か月の会社の説明と案内の言い方も合うか。
5. **丸めと言葉**（2D-01・03・04）: 案内の「開発の月数で割って、100 円に満たない分は切り捨て、残りは、納品の月に足します」が、`dealOf` と合うか。万円で見る人に、100 円の話が伝わるか。README の対象外の一覧が、要件 2.2 と過不足なく合い、日英で同じか。「動く会社は 1 つで」「Only one company runs」が、「比べる」で 2 つの会社を見せることと、食い違って読めないか。
6. **月の役割ごとのテスト**（2E-04、`story-months.test.ts`、`story-long.test.ts` から移したもの）: 文から月を読み取る式が、文の一部を読み飛ばしていないか。製品の文の写しになっていないか（製品とテストが同じ考え違いを持つ所）。見ていない場面・条件・言語の組と、`story-long.test.ts` から消えて、どこにも移っていない確かめが無いか。具体的な誤り（役割の取り違え、`payMonth` の 1 か月ずれ、片方の言語だけの誤り）を挙げて、落ちるかどうかを `node` で示す。
7. **まとめた取引の額のテスト**（2C-01、`development.test.ts` の `lotFaultsOf`）: 額・符号・月の誤りを、36 か月目に出て払う記録の無い分も含めて、見つけるか。比べる相手（注文ごとの額）が、エンジンの関数から来ていて、同じ誤りを持つことが無いか。
8. **測る道具**（2E-03・05・06、`check-targets.mjs`・`check-screen.mjs`・`check-touch.mjs`・`check-hand.mjs`）: 縦横 3 本ずつの線の上で、0.25 ピクセル刻みに測るやり方で、24 ピクセルに足りないのに通る形、足りているのに断る形。低い行の境が、製品（`flow.ts`）と同じ値から来ているか、同じ誤りを持たないか。内訳を読めるかの確かめが、欄を送った後の、本当に見える所を見ているか。C.13 の「反映後の確かめ」に書いた結論を、道具が本当に確かめているか。
9. **式の欄の並び**（`layout.css`、6.8、C.13 の「レビューの外で見つけて直したもの」）: 直した 5 つが、CSS の詳しさ（specificity）と順番で、意図した窓だけに効くか。3 列にする幅（48〜64rem）、足した元手の内訳、名前と額の間、85〜87rem の英語、79rem までの短い説明、10.5rem までの字。縦長の窓（幅 1200 以上で縦のほうが長い）、作りかけが出たり消えたりするとき、文字 200%、幅が小数のときに、負ける所・二重に効く所・抜ける所が無いか。縮めた字（0.62〜0.68rem）が、読めないほど小さくなる所が無いか。5.5 と 6.8 に書いた決まりと合うか。3 列にしたこと自体の好みは問わない。
10. **公開の順**（2E-07、6.13 の 7、5.16「公開の順」）: 書き足した 4 つを合わせて、はじめから終わりまで読んだとき、抜け・順の逆・戻せない所が無いか。公開している v1.0.0 のページから見て、`3a3916c..b875c41` の分も含めた 13 個以上のコミットを、1 回で出すことの危うさ。
11. **v1.0.0 から変わったもの**: この差分で、1 か月の会社の画面と文に変わった所（式の欄の並び、README、案内）が、要件と 6.8・6.11 に書いたものだけか。版 1・版 2 の共有 URL を開いた結果が、変わらないこと。
12. **文書**: 要件 0.16・設計書 0.39・`CLAUDE.md`・この依頼文の、版・参照・変更履歴・章の番号。C.13 の数のうち、読み出し専用で確かめられるもの（テスト 1,083 件、39 のファイル、窓 40 通り、6,847 通り、17 の役割、246 件、22 件 × 3 つの窓など）。6.8 の長い段落が、いまの `layout.css` と合うか（境を変えた後に古くなった数が、ほかの章や付録、CSS の説明にも残っていないか。この依頼文と一緒に、6.8 の「768〜919」を 1 か所直した）。

添える写真は 4 枚。どれも、直した後の画面を Chrome で撮ったもの: 開発 6 か月の「開発を進めた」の内訳（日本語 390×844、解説の欄を送った後）、同じ所（英語 844×390、指で使う機械）、3 列にした式の欄（日本語 960×700）、足した元手の内訳が 2 行に折れた所（英語 768×680）。最後に、公開（6.13 の 7）に進んでよいかを判定する。

## Phase 2 の実装レビュー（済み。2C・2D・2E）

2026-12-31 に、`c47bcbf..a010101` を対象に行った。依頼文の全文は `3a3916c` にある。

- 2C（計算・記録・共有 URL）: 長い開発の取引、注文 1 件の額、記録の内訳、開発 1 か月が v1.0.0 と同じこと、場所・分かれ目・入れ替わり、伸びの上限、版 2 の共有 URL、一覧、足した 2 つの実験、テストの強さの 10 点。
- 2D（図・解説・案内・README と、会計の説明）: すき間の図、取引の流れ、解説の文、入れ替わりと分かれ目の文、初めの納品より前の不足、因果の説明、会計の言葉と売上を数える時期、案内、README、英語、言葉の決まり、1 か月の会社の文と図の 12 点。
- 2E（画面・操作・道具・要件の全体・文書・公開の順）: 「開発」のつまみ、不足のときのボタンと行、並び、測る道具、要件の全体、公開してよいか、前の版との間、公開の順、文書、テストの強さの 10 点。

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
