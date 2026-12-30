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

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）と Phase 1（画面）は終わり、2026-12-30 に v1.0.0 を公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは Phase 2「長い開発（仕掛品）」（v1.1.0）の設計を終えた所で、**製品のコードは、まだ v1.0.0 のままです**。このレビューを反映してから、実装を始めます。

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
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは、`check-screen.mjs`（並び）、`check-hand.mjs`（本物の入力と時間）、`check-share.mjs`（共有 URL を開く・コピーする）、`check-help.mjs`・`check-guide.mjs`（案内の並びと、10 の手順）、`check-urls.mjs`・`check-touch.mjs`・`check-targets.mjs`（公開する形での、URL の一覧、指の操作、触れる所の大きさ）。README の写真を撮るのは `photos.mjs` |
| 写し（`$SPIKE`） | Phase 2 の案を、v1.0.0 の写しに入れて動かした、使い捨てのもの。リポジトリには無い。場所は、依頼の文に書く |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章で「Array の 4.13 のとおり」と書いた所は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 は、これが初めてのレビュー。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.11）と、設計書 5.17・6.14・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れ、納品の遅れ、中間金、進み具合に応じて売上を数える方法など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0 は公開した。公開した共有 URL の約束（SHR-01）は始まっていて、`tests/urls/v1.0.0.txt`（167 件）と 7 つの実験の定義は、書き直さない。v1.0.0 の画面と文の、好みの直しは要らない。Phase 2 を足すと誤りになるものは指摘する。
- main に push すると、公開しているサイトが替わる。実装の 7（公開）までは、手元のコミットだけにする。
- 39 通りの窓の並び、文字 200%、指、読み上げ、Safari、売上を数える時期の元の会計基準は、まだ確かめていない（設計書の付録 E.5）。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。
- インターネットには出られない。外部の仕様や基準は、知っていることで判断し、確かめられなければ「未確認」と書く。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えない。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 896 件、15 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/url.test.ts tests/urls.test.ts tests/help.test.ts tests/readme.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/share.test.tsx tests/ui/help.test.tsx                                  # 画面の部品（happy-dom）
node --input-type=module -e '
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { for (const end of s.startsWith(".") ? ["", ".ts", "/index.ts"] : []) try { return n(s + end, c); } catch {} return n(s, c); } });
const { parseConditions, STANDARD, createRun, statementsAt, outcomeOf, growthLimit, openSession, step } = await import("./src/engine/index.ts");
const { runInOrder, MONTH_ORDER } = await import("./src/engine/run.ts");   // 取引の順を変えて動かせる
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { naive } = await import("./tests/naive.ts");                        // 仕訳を使わずに書いた計算
const { ENDS } = await import("./tests/helpers.ts");                       // 範囲の端の 672 通り
const run = createRun(parseConditions({ ...STANDARD, growth: 300000 }).conditions);
console.log(outcomeOf(run).shortage, statementsAt(run, 10).balanceSheet, naive(run.conditions).topUps, growthLimit(STANDARD));
console.log(EXPERIMENTS.length, step(openSession(STANDARD), "month").session.position, runInOrder(STANDARD, MONTH_ORDER).firstShortage, ENDS.length);'
```

終わりの 2 行は、上から、記録 10 の 12 万円の不足・そのときの貸借対照表・足した合計 640000・上限 200000 と、`7 3 null 672` を書き出す。

画面の側は、次のように動かす。`hooks.mjs` は、拡張子の無い読み込みと TSX を、Node.js だけで読むための決まり。`stage.mjs` は、製品の画面を happy-dom の上で動かし、時計を手で進める道具。金額は、どこでも円で渡す。実験の名前は `flat-1`・`growing-1`・`limit-1`・`early-receipt-1`・`advance-1`・`late-payment-1`・`loan-1`。並びと見た目、フォーカスの本当の動きは、これでは分からない。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { explain } = await import("./src/explain/index.ts");
const { TEXTS, tellStory } = await import("./src/text/index.ts");
const player = await import("./src/ui/model/player.ts");                   // 再生と操作
const { gapFigure } = await import("./src/ui/model/gap.ts");                // すき間の図の形
const { FIRST_VIEW } = await import("./src/share/view.ts");
let p = player.change(player.step(player.createPlayer()), "costRate", 85);  // 「伸びる会社」で 1 件進め、原価の割合を 85% にする
p = player.toDivergence(p, "cash");
const { run, before, position } = p.session;
console.log(position, tellStory(explain(run, position, before), TEXTS.ja));
console.log(gapFigure(p.session, before, FIRST_VIEW, { width: 720, height: 560, fontSize: 12, isSmall: false }, TEXTS.en).labels.map((label) => label.text));'
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, slide, choose, pass, see, slider } = await import("./prototypes/phase1/stage.mjs");   // 初めは「伸びる会社」。choose("loan-1") で実験を選ぶ
await press("足りなくなる直前へ"); await press("Step ▶"); console.log(await press("Step ▶"));        // 押せなければ、わけが返る
await press("12 を元手に足して続ける"); await press("▶ Run"); await pass(3000); console.log(see()["解説"], slider("履歴").value);
await slide("伸び（月）", 200000); await press("比べる", "値の欄"); await press("English"); console.log(see()["Values"]);'
```

1 つめは、記録 3（1 か月目の原価の支払い）の解説（現金が「前」と分かれた。前 120、後 115）と、図に書く `Cash 115`・`Capital + profit 215`・`Gap 100` を書き出す。2 つめは、押せないわけ、4 か月目の入金の解説と記録の番号 15、英語の「比べる」の表を書き出す。

共有 URL と案内は、次のように動かす。`HASH_OF_PAGE` に `#` の後ろを書くと、それを開いて始める（`LANGUAGE_OF_PAGE=en` で英語）。`visit` は、開いたまま `#` の後ろを替える。「URL をコピー」は、クリップボードに書く代わりに、`copied` に足す。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { decodeShare, encodeShare } = await import("./src/share/url.ts");
const { readingsOf } = await import("./tests/readings.ts");                // 一覧に書く読み出し
const { readFileSync } = await import("node:fs");
const lines = readFileSync("tests/urls/v1.0.0.txt", "utf8").trim().split("\n").slice(1).map((line) => line.split("\t"));
const { shared } = decodeShare("v=1&now=0.100.0.95.2.0.0.1.1.2&at=13");
console.log(encodeShare(shared), readingsOf(shared).at, decodeShare("v=1&now=200.100.0.80.2.0.0&at=007"));
console.log(lines.length, lines.filter(([text, readings]) => JSON.stringify(readingsOf(decodeShare(text).shared)) !== readings).length);'
HASH_OF_PAGE='v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10' node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, visit, copied, see, slider } = await import("./prototypes/phase1/stage.mjs");
const place = () => slider("履歴").getAttribute("aria-valuetext"), notice = () => document.querySelector(".notice")?.textContent;
console.log(place()); await visit("v=1&now=0.100.0.95.2.0.0.1.1.2&at=13"); await press("URL をコピー"); console.log(place(), copied);
await press("Step ▶"); console.log(place(), location.hash === ""); await visit("v=9"); console.log(place(), notice());
await press("使い方"); await press("動かし方"); console.log(see()["Cash Gap Lens の使い方"].slice(0, 60));'
```

1 つめは、書き直した同じ文字、2 か月目の 2 つめの「足した元手」（返済のため。番号 13）の読み出し、`007` を断る答え、一覧の行の数と違うものの数（`167 0`）を書き出す。2 つめは、不足の所、コピーした URL、進めると `#` が消えること、新しい版の URL の知らせ、案内の「動かし方」の初めを書き出す。

ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 写しの動かし方（Phase 2）

設計の案を、v1.0.0 の写しに入れて動かしたもの。設計書の付録 E の数は、これと、別に書いた計算で求めた。**先に自分で式を立てて計算し、それから写しと比べてください。** 写しは製品ではないので、コードの書き方の指摘は要らない。写しと設計書が違えば、設計書が正しい。

```sh
SPIKE=…    # 依頼の文に書いた場所
cd "$SPIKE" && node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { createRun, growthLimit, divergenceOf, placesOf, STANDARD } = await import("./src/engine/index.ts");
const { EXPERIMENTS } = await import("./src/samples/index.ts");            // 9 つ。long-1 と long-advance-1 が足したもの
const { explain } = await import("./src/explain/index.ts");
const { TEXTS, tellStory } = await import("./src/text/index.ts");
const { decodeShare, encodeShare } = await import("./src/share/url.ts");
const [flat, long] = ["flat-1", "long-1"].map((id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions));
console.log(long.records.length, long.records[17].shortage, long.records[17].state.works, divergenceOf(long, flat, "cash"), placesOf(long).slice(0, 5));
console.log(growthLimit({ ...STANDARD, developmentMonths: 3, costRate: 68, receiptLag: 1, advanceRate: 30, capital: 460000 }));   // isClean が false なら、上にも足りる所がある
console.log(tellStory(explain(long, 11, flat), TEXTS.ja));
console.log(encodeShare(decodeShare("v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17").shared), decodeShare("v=2&now=200.100.0.80.2.0.0.1&at=0"));'
cd "$SPIKE" && node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, choose, see, slider } = await import("./prototypes/phase1/stage.mjs");
await choose("long-1"); await press("足りなくなる直前へ"); await press("Step ▶"); await press("比べる", "値の欄");
console.log(slider("履歴").value, see()["解説"], see()["値の欄"]);'
```

1 つめは、記録 175 件、5 か月目の 80 の不足と作りかけの 3 件（60・40・20 万円）、1 か月目の原価の支払いで分かれること（前 120、後 180 万円）、`isClean: false`、4 か月目の「開発を進めた」の解説、書き直した同じ URL、`unreadable` を書き出す。2 つめは、記録の番号 17 と、不足の解説、「比べる」の表を書き出す。

写しが、設計書のとおりになっていない所（写しの誤りとしては、指摘しない）:

- 入れ替わり（6.6）は、写しに無い。「比べる」の 1 行も、解説の文も出ない。
- 解説は、一部だけを直した。始まりと入金の文、不足のときの売上のボタン、取引の流れの読み方は、v1.0.0 の文のまま。英語の、図の下の「違う条件」は、終わりが “4 mo..” になる。
- 1200×600 の英語の、条件の名前の詰まりと、768×680 の英語の、5 ピクセルのはみ出し（付録 E.4）。
- 案内と README は、v1.0.0 のまま。テストも、v1.0.0 のもので、いくつかは通らない。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 2 の設計レビュー（2A）

計算・記録・「比べる」・共有 URL・テスト・進め方を見る。指摘の ID は `2A-01` からとする。画面と文は 2B が見るので、書かなくてよい。

対象は、設計書 0.30 の 6.1〜6.7・6.10・6.12〜6.14、AD-23〜27、付録 E.1・E.2 と、要件 0.14 の 4.1・5 章・7 章・SHR-04・TST-06・付録 A.10・A.11。v1.0.0 との差は `git diff c4ff367 -- docs` で読める。

確かめてほしいこと:

1. **1 か月の取引と仕訳**（6.4、BIZ-08〜12、ACC-01・02・05）: 納品・入金・支払いの月が、開発の月数 1〜6 で、1 か月もずれないか。36 か月の終わりの前後、初めの納品より前の月、借入と重なる月。100 円単位の切り捨てと、納品の月に足す残り（1 件の合計が BIZ-03 と同じ、どの額も 0 より大きく、100 円の倍数）。納品する月の原価も、先に仕掛品へ入れる順でよいか。
2. **記録と状態**（6.5、AD-25）: `works` と `payables` だけで、画面・解説・「比べる」・共有 URL に要ることが、すべて求まるか。原価の支払いの `deal` が `null` になると、`deal` があるとみなしている、いまのコード（`src/engine/session.ts`・`src/explain/`・`src/ui/model/`）のどこが困るか。6 章に書いていないものがあれば指摘する。例の表の 8 行と、理屈の上限 291 件の数え方。
3. **場所と分かれ目**（6.6、AD-24、5.3、CMP-03・04）: 7 の場所で、どの条件でも場所が必ず増えるか。開発の月数の違う 2 つを、同じ「右の端」の決まりで比べて、CMP-03・04 と TST-04 の約束（入れ替えても同じ取引、分かれ目より前は同じ値、移った所で値が違う）が守られるか。EXP-04 の表。
4. **入れ替わり**（6.6、EXP-05）: 決め方に、抜けが無いか。月末の現金が、初めの何か月か同じ・途中で同じになる・逆になった後でまた戻る・どちらかが 1 か月目に不足する・足して続けた後・前金や伸びも違う組。「月末の現金は、どちらかが不足するまで、逆にならない」「初めは『後』が多く」が、うそになる組を探す。
5. **v1.0.0 と同じこと**（AD-23、6.3、6.10、6.12、TST-06）: 開発 1 か月の会社で、記録・番号・場所・文・図・URL のどれかが、v1.0.0 と変わる道が無いか。`tests/records-v1.0.0.txt` の控えと比べ方（足した項目を外してから要約を比べる）で、見逃すもの。控えを作る条件（範囲の端の 672 通り）は十分か。
6. **伸びの上限**（6.7、DEF-03、付録 A.2・E.2）: 「開発が 1 か月では、いつも、すべて不足するので、文は変わらない」は、調べていない借入（6 通りの外）でも言えるか。言えないなら、v1.0.0 の画面と文が変わる条件の例を示す。上限を求める時間（つまみを動かすたびに、最大 51 回）と、結果の形を変えたときに、いまの使い手が困らないか。
7. **共有 URL の版 2**（6.10、AD-22、SHR-01〜04）: 数の並べ方（8 か 11 個）、書くときと読むときの決まりが、1 つの状態に 1 つの文字になるか。`was` だけが長い組、比べていない「前」が長い組、片方だけに借入がある組、`to` と足した元手。壊れた URL の理由が、いまの 5.12 の分け方と合うか。後の版で取引を足すとき、版 2 の番号を読み替えられるだけの手がかりがあるか（`deal` の無い支払いも含めて）。
8. **条件が 1 つ増えることの、ほかへの響き**: 6 章に書いていない所で、決めておくべきこと。続けて変えている間の数え方（STP-05、5.4）、「違う条件」の数（CMP-06）、要る初めの元手（DEF-04）、「足りなくなる直前へ」、借入の月との組み合わせ。
9. **テスト**（6.12、TST-06）: 要件のどれかに、確かめるテストが無いか。誤った実装（納品が 1 か月ずれる、残りを初めの月に足す、入れ替わりを 1 か月遅く返すなど）が通ってしまう書き方が無いか。`tests/naive.ts` に足す計算は、エンジンと別の考えで書けるか。`tests/urls/v1.1.0.txt` に入れる行は、公開の後に壊れやすい所を覆うか。
10. **実装の順**（6.13）: 段ごとに、型検査とテストが通る状態で終われるか。途中の段で、うその画面や URL ができる所（2 で開発を変えられるようになり、共有 URL の版 2 は 5 で入る、など）。レビューを、この設計と、6 の後の 2 回にすることで、見つけるのが遅くなりすぎるもの。
11. **数値**: 要件 7.1 の足した 2 つの実験、開発 2〜6 か月の不足、EXP-04・05 の表、W1・W2 の数、付録 E.1・E.2 の表。自分で書いた計算で確かめる。全数の数（約 1,160 万通り）は、選んだ条件と、挙げた例だけでよい。
12. **文書**: 要件と設計書の 6 章、5 章のうち、合わない所。消し忘れた古い決まり。

最後に、実装の 1（エンジン）に進んでよいかを判定する。

## Phase 2 の設計レビュー（2B）

図・文・画面・案内を見る。指摘の ID は `2B-01` からとする。計算の決まりとテストの形は 2A が見るので、書かなくてよい。

対象は、設計書 0.30 の 6.1・6.8・6.9・6.11 と、6.12 のうち画面と文のテスト、AD-26・27、付録 E.3〜E.5 と、要件 0.14 の 0.1・4.1・7.1（EXP-04〜06）・8.1・REL-02・付録 A.10・A.11。

確かめてほしいこと:

1. **すき間の図**（6.8、UI-02・14）: 塗りの順で、どの条件・どの取引でも、塗りの端が現金の線とつながり、0 より下の意味（いま買掛金などをすべて返すとしたら）が正しいか。「納品のときに底が動かない」は、前金・借入・翌月末の支払いでも言えるか。縦軸の範囲。いまの会社が 1 か月で、「前」だけが長いとき、何を出すか（AD-27）が、図・式の欄・表・「比べる」で困らないか。
2. **取引の流れの行と月**（6.8、UI-15、P30）: 「まだ納品していない注文と、まだ入金されていない売上が、すべて入り、いちばん新しい注文の入金までが見える」が、開発 2〜6 か月・入金と支払いの時期・36 か月の始めと終わりの、すべてで成り立つか。計算で確かめる。翌月末の支払いで、終わりの支払いの丸が図の外に出ないか。
3. **取引の流れの読み方**: 作りかけ・入金待ち・買掛金・払った丸・まだの丸・納品の丸・前金の丸を、初めて見る人が見分けられるか。下の段の棒は「初めの原価が出てから、終わりの原価を払うまで」だが、途中で払い終えた分も買掛金の色で塗ると、まだ払っていないように見えないか。丸の額と、右の端の合計の額の関係。行を押したときの移り先が 2 通りあることは、伝わるか。
4. **条件・式の欄・表・「比べる」**（6.8）: 1 段に 6 つ、9 つの場所、3 段という並びが、約束した窓（UI-01、幅 320 まで）と、触れる所の大きさ（UI-13）に収まる見込みか。図の高さの約束に響く所。「比べる」の行と、入れ替わりの 1 行を足した高さ。
5. **解説の場面**（6.9）: 始まりを含む 11 種類の記録の、すべての場面で、書く中身が正しいか。注文を受けた月・納品した月・代金が入る月・払う月を、取り違えて読めないか。36 か月より後に納品・入金する注文、当月末の入金、翌月末の支払い、前金、借入。1 件の支払いが、納品した注文と、まだの注文の両方の分であるとき。
6. **初めの納品より前の不足、入れ替わり、分かれ目**（6.9、P28・P31、EXP-05）: 「まだ 1 件も納品していないので、売上も利益も 0」の後に、読む人が「では、なぜ足りないのか」を分かるか。入れ替わりの理由の文（原価が後の月に分かれて、出るのが遅かったため）は、「前」のほうが長い組、両方が 2 か月以上の組、翌月末の支払いでも正しいか。後から少なくなる理由（代金の入るのが遅い）が、抜けていないか。
7. **いまの文で、誤りになるもの**（6.9 の一覧、6.11 の一覧）: `src/text/`（`story-ja.ts`・`story-en.ts`・`ja.ts`・`en.ts`・`help-ja.ts`・`help-en.ts`）と 2 つの README を、開発が 2 か月以上の会社のつもりで全部読み、一覧に**まだ無い**ものを探す。写しで、開発 2〜6 か月の、すべての場面の文を書き出して読むと早い。
8. **因果の説明と、会計の言葉**（GEN-04・05、BIZ-10、EXP-06）: 仕掛品を「費用に数えず、持っておく」という説明で、簿記を知らない人が「お金は出ていない」「もうけになる」と誤解しないか。「作りかけ」と「仕掛品（作りかけ）」の使い分け（P27）。売上を納品で一度に数えるという仮の決まりと、実際の会計の添え書き。前金を、どの会社でももらえる・勧めているように読めないか。「長いほうが、初めは現金が多い」が、良いことに読めないか。
9. **英語**（UI-06）: work in progress、“Project”、“4 mo.” が、英語の会計と、画面のほかの言葉（Order、Delivered、Costs）に合い、意味が日本語と同じか。
10. **色と模様**（6.8、付録 E.3）: `#c0a800` の格子が、売掛金（橙の斜線）、選んだボタン（黄）、いまの位置の縦線（黄）、不足の赤と紛らわしくないか。写真で見る。
11. **眺める・案内・README**（6.8、6.11、HLP-01〜04）: 「眺める」の 2 つの文、足す手順の数（3 か月目まで多い、4 か月目に逆、5 か月目に 80 足りない）、案内に足すもの・直すものの抜け。
12. **売上を数える時期の決まり**（REL-02、6.11）: 「進み具合に応じて売上を数えることもある」は、言えるか。確かめる元として、何を読めばよいか（日本の収益認識の会計基準、IFRS 15 など）。知っていることで答え、「未確認」と書いてよい。
13. **文書**: 要件 8.1 と設計書 6.8・6.9 の合わない所。5 章に残る、合わなくなった決まり。

添える写真は 6 枚。どれも、写しを Chrome で撮ったもの: 「開発が長い会社」の不足のすき間の図（日本語 1366×768）、同じ所の取引の流れ（同じ窓）、「長い開発で前金をもらう」の 7 か月目（同じ窓）、開発 6 か月の取引の流れ（同じ窓）、同じ会社の、狭い窓の取引の流れ（日本語 390×844）、「開発が長い会社」の不足（英語 1200×600）。「写しが、設計書のとおりになっていない所」は、写真にもそのまま写っている。最後に、実装の 1（エンジン）に進んでよいかを判定する。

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
