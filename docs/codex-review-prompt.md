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

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）と Phase 1（画面）は終わり、2026-12-30 に v1.0.0 を公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは Phase 2「長い開発（仕掛品）」（v1.1.0）の設計を、1 度目のレビュー（2A・2B）で直した所で、**製品のコードは、まだ v1.0.0 のままです**。このレビューを反映してから、実装を始めます。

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

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 の設計は、2A・2B のレビューを受け、指摘を反映した（付録 C.11）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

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
- 取引の流れの下の段は、まだ払っていない間だけの棒（P38）にしてある。図の下の説明の、下の段の文は、前の案のまま。原価の支払いの解説も、6.9 の新しい決まりになっていない。
- 写しの中の `docs/` は古い。文書は、リポジトリのものを読む。
- 1200×600 の英語の、条件の名前の詰まりと、768×680 の英語の、5 ピクセルのはみ出し（付録 E.4）。
- 案内と README は、v1.0.0 のまま。テストも、v1.0.0 のもので、いくつかは通らない。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 2 の設計の差分の再レビュー（2R）

指摘の ID は `2R-01` からとする。対象は、2A・2B の 18 件と P34〜P38 を反映した差分。文書だけの変更で、製品のコードは変わっていない。これが終わると、実装の 1（エンジン）に進む。

```sh
git diff 8fec34e..5e79eac -- docs/requirements.md
git diff 8fec34e..5e79eac -- docs/architecture.md CLAUDE.md
```

18 件の指摘と裁定は、設計書の付録 C.11 にある。前の文書は `git show 8fec34e:docs/architecture.md` で読める。**見るのは、直しが足りているかと、直したせいで生まれた誤り**。差分に関わらない所の新しい指摘は、Critical か Major に当たるものだけを書く。オーナーが決めたこと（P27〜P38、2B-05 の一部を採らないこと）は、好みでは蒸し返さず、誤りになる条件が見つかったときだけ書く。

確かめてほしいこと:

1. **18 件の直し**: 1 件ずつ、C.11 に書いた直し方が、書いた場所に本当に入り、元の問題が無くなったか。同じ種類の誤りが、要件・設計書（2 章の AD-23〜27、5 章、6 章）のほかの所に残っていないか。
2. **1 か月の取引の表**（6.4）: `receive` と `pay-cost` の行の月と `deal` が、BIZ-08〜12 と合い、開発が 1 か月なら 3.3 の表と同じになるか。`work`・`deliver` と合わせて、この表だけを読んで実装しても正しくなるか。
3. **累計の式**（6.5、TST-06）: `works` と `payables` の決まりが、支払いの直前・直後、納品の月、36 か月の終わりで、件数まで 1 つに決まるか。開発が 1 か月のとき（`works` はいつも空）と食い違わないか。
4. **入れ替わりの 5 つの決まり**（6.6・6.8・6.9、EXP-05、P35）: どの組でも、答えが 1 つに決まるか。同じ額の月を飛ばす、一度も差が付かない、1 か月目に不足する、片方だけが不足する、足して続けた後、の組で、「比べる」の 1 行（「初めは」「2 か月目からは」「どちらかが不足するまで、逆にならない」）が、うそにならないか。要件 EXP-05 と、設計書の 3 か所の書き方が同じか。「入れ替わるときは、いつも、開発の長いほうが、初めに多い」は、開発だけが違う組のすべてで言えるか（反例を探す）。
5. **納品のときの塗りの底**（6.1・6.8・6.14 の P32、2B-01）: 「2 か月以上では、前金の分だけ上がる」「底の高さは、売掛金と仕掛品の上下に関係ない」が正しいか。直した理由（売掛金の場所が v1.0.0 と同じになる）は、伸び・前金・当月末の入金でも言えるか。
6. **取引の流れの下の段**（6.8・6.12、P38、2B-03）: 「その注文に、まだ払っていない原価がある間だけ」が、`payables` にその注文がある間と、いつも同じか。支払いの時期、同じ月の中の順（開発を進める → 原価の支払い）、不足して止まった所、足して続けた後、まだ起きていない月（点線）で、描き方が決まるか。写真の 3 枚で、払った・いま待っている・これから、が見分けられるか。幅 320 では、払い終えた棒が丸に隠れる（付録 E.4）。それで誤解が起きるか。
7. **原価の支払いの文**（6.9、2B-04）: 開発 2〜6 か月、入金と支払いの時期、前金、借入のすべての組で、書いた決まり（いま払った分に入っている注文の数、まだ納品していない数、いちばん新しい注文の代金が入る月）だけで、正しい文が 1 つに決まるか。「代金がもう入っているのは、開発 2 か月・当月末の入金・翌月末の支払いのときだけ」を、自分で計算して確かめる。
8. **文を出す条件の表**（6.9、2B-07）: 開発が 1 か月と 2 か月以上、「前」といまの会社、比べる・比べない、ほかの条件も違う、のすべての組に、表が答えを出すか。初めの納品より前の不足、現金の分かれ目の文と、食い違わないか。
9. **伸びの上限が v1.0.0 と同じになる理由**（6.7）: 「開発が 1 か月では、どの支払いの後の現金も、伸びの一次式になるので、足りる伸びの範囲がひと続きになる」は、前金と残りの切り捨て、原価の丸め、借入を含めて正しいか。正しくても、「0 では不足し、もっと伸びると足りる」（付録 E.2 の右の列）との関係が、読む人に伝わるか。
10. **v1.0.0 の記録の控え**（6.12、2A-03）: 端の 672 通りと、公開した URL の条件を合わせて 688 通り、という数が正しいか。`now` と `was` の両方を拾っているか。
11. **実装の順**（6.13、P37、2A-05・06）: 1 から 7 の、どの段の終わりでも、型検査・テスト・ビルドが通り、使う人の画面が止まらず、うその URL ができないか。段 1 に挙げた「一緒に直す使い手」に抜けが無いか（`rg` で、`Conditions`・`payables`・`GrowthLimit`・`kind` の一覧の使い手を、`src`・`tests`・`scripts`・`prototypes` から探す）。段 2〜4 で、長い会社を画面に出さずに確かめる、という方法で足りるか。
12. **文書**: 要件 0.15・設計書 0.31・`CLAUDE.md`・この依頼文の版・参照・変更履歴。付録 C.11 と E.1 に足した数（5,020 組、3,722 組、1,721 組、784,864 記録、135,072 回の納品、688 通り、約 6,960 万通りのうち 13 通り）のうち、読み出し専用で確かめられるもの。全数が大きければ、選んだ条件でよい。

写し（`SPIKE`）は、下の段を短い棒にしたほうのもの。添える写真は 3 枚で、どれも、この写しの取引の流れを Chrome で撮った: 「開発が長い会社」で当月末の支払い（日本語 1366×768）、同じ会社の支払いを翌月末にしたもの（同じ窓）、開発 6 か月（日本語 320×568）。最後に、実装の 1（エンジン）に進んでよいかを判定する。

## Phase 2 の設計レビュー（済み。2A・2B）

2026-12-30 に、`8fec34e` を対象に行った。依頼文の全文は、同じ `8fec34e` にある。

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
