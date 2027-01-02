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
| 3A | Phase 2b「見どころ」の設計（`3668ee3`。設計書 0.43 の 7 章と付録 F、AD-28〜30、要件 0.17） | 「直せば進んでよい」。Major 8・Minor 4。反映済み（設計書の付録 C.15） |
| 3B | Phase 2b の実装の 1〜3（`e42e17b..c9efc5f`。設計書 0.47、要件 0.18）。v1.2.0 の公開の前の、最後のレビュー | 「直せば進んでよい」。Major 3・Minor 2。反映済み（設計書の付録 C.16） |
| 4A | Phase 3「入金の遅れ」の設計（`0e5b1ef`。設計書 0.53 の 8 章と付録 G、AD-31〜34、要件 0.21） | 「直せば進んでよい」。Major 4・Minor 4。反映済み（設計書の付録 C.17） |
| 4B | Phase 3 の実装の 1〜4（`787dc96..954ebc6` と、まだコミットしていない実装の 4。設計書 0.59、要件 0.23）。v1.3.0 の公開の前の、最後のレビュー | 「直せば進んでよい」。Major 1・Minor 3。反映済み（設計書の付録 C.18） |

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）・Phase 1（画面）の v1.0.0 を 2026-12-30 に、Phase 2「長い開発（仕掛品）」の v1.1.0 を 2026-12-31 に、Phase 2b「見どころ」の v1.2.0 を 2027-01-01 に公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは、次の Phase 3「入金の遅れ」（v1.3.0）の実装がひととおり終わり、公開の前の、最後のレビューをする所です。**実装の 1〜3 はコミット済み、実装の 4（案内と README の残り、写真、v1.3.0 の共有 URL の一覧、確かめの道具）は、作業ツリーにあって、まだコミットしていません**（どちらも push していない）。

- ファイルを書き換えないでください。読むことと、コマンドで確かめることだけをしてください。一時ファイルも作れないので、自分の計算は `node --input-type=module -e '…'` で動かしてください。隣で、ほかの作品の検査が動いていることがあります。計算は 1 つずつ、1 分以内で終わる大きさにしてください（全数が大きすぎれば、でたらめに選んだ条件で見る）。
- 主張は、文書の文だけで判断せず、式の導き直し・計算・コードの実行で確かめてください。確かめられなかったことは「未確認」と書いてください。
- 推測で指摘を水増ししないでください。無ければ「指摘なし」と書いてください。好みの改善は書かないでください。
- 日本語で書いてください。

読むもの:

| 文書 | 中身 |
|---|---|
| `docs/requirements.md` | **要件の正本** |
| `docs/architecture.md` | 設計と判断（`AD-`）。3 章が Phase 0、5 章が Phase 1、6 章が Phase 2、7 章が Phase 2b、**8 章が Phase 3**。試作の記録（付録 A・D・E・F、**Phase 3 は付録 G**）、実装の記録（付録 B）、レビューの記録（付録 C） |
| `docs/cash-gap-lens-plan.md` | 企画書。出発点の文書で、書き換えない |
| `CLAUDE.md` | 作業の決まり |
| `README.ja.md`・`README.md` | 公開するリポジトリの説明（日本語と英語）。写真は `docs/images/` |
| `src/`・`tests/` | 製品のコードとテスト。計算は `src/engine/`、実験は `src/samples/`、解説の場面と結末の中身は `src/explain/`、見え方の値と共有 URL は `src/share/`、言葉と使い方の案内は `src/text/`、画面は `src/ui/`（`model/` は、React も DOM も使わない部分） |
| `scripts/`・`.github/workflows/ci.yml` | 共有 URL の一覧を作る道具、公開するもの（`dist/`）の確かめ、確かめと公開のワークフロー |
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは、`check-screen.mjs`（並び）、`check-hand.mjs`（本物の入力と時間）、`check-share.mjs`（共有 URL を開く・コピーする）、`check-help.mjs`・`check-guide.mjs`（案内の並びと、13 の手順）、`check-urls.mjs`・`check-touch.mjs`・`check-targets.mjs`（公開する形での、URL の一覧、指の操作、触れる所の大きさ）。README の写真を撮るのは `photos.mjs`。**Chrome が要るので、読み出し専用では動かない。読んで確かめる** |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章の「Array の 4.13 のとおり」や、7.8 の「Array Lens の 5.6 のとおり」は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 は、設計が 2A・2B と差分の 2R、実装が 2C・2D・2E と差分の 2F のレビューを受け、指摘を反映した（付録 C.11〜C.14）。Phase 2b は、設計が 3A、実装が 3B のレビューを受け、反映した（付録 C.15・C.16）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.20）と、設計書 5.17・6.14・7.11・8.14・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、納品の遅れ、中間金、進み具合に応じて売上を数える方法、貸し倒れとその見積もり、2 件以上の入金の遅れ、遅れた代金の利息、一部だけの入金など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0・v1.1.0・v1.2.0 は公開した。共有 URL の約束（SHR-01）により、`tests/urls/` の v1.0.0 と v1.1.0 の一覧（167 件と 246 件、合わせて 413 件）と、9 つの実験の定義と並びは、書き直さない。v1.3.0 の一覧（389 件）と、足した 2 つの実験は、タグを付けるまでは直せる。公開した画面と文の、好みの直しは要らない。Phase 3 で足すもののせいで誤りになるものは指摘する。
- main に push すると、公開しているサイトが替わる。Phase 3 の実装の 5（公開、8.13）までは、手元のコミットだけにする。
- 画面の読み上げと、英語を母語とする人の目では、まだ確かめていない（付録 B.19）。Safari では、このレビューの後に、オーナーが見る。スマートフォンの実機で見ることは、公開の条件にしない（P53・W29）。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。
- インターネットには出られない。外部の仕様や基準は、知っていることで判断し、確かめられなければ「未確認」と書く。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えない。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 1,619 件（51 のファイル）、1 分ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。広い範囲を見る `compare`・`limit`・`flow` は、1 つで 15〜30 秒かかる。混み合うと、30 秒の上限に当たって落ちることがあるので、下のように上限を延ばす。時間切れ（`Test timed out`）は、誤りとして書かない。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --testTimeout 120000 --project node tests/order.test.ts tests/url.test.ts tests/records.test.ts   # 画面の無いもの
npx vitest run --configLoader native --testTimeout 120000 --project dom tests/ui/story.test.tsx                                         # 画面の部品（happy-dom）
```

計算は、次のように動かす。金額は、どこでも円で渡す。実験の名前は `flat-1`・`growing-1`・`limit-1`・`early-receipt-1`・`advance-1`・`late-payment-1`・`loan-1` 、`long-1`（開発が長い会社）・`long-advance-1`（長い開発で前金をもらう）と、Phase 3 で足した `delay-first-1`（1 か月目の代金の遅れ）・`delay-sixth-1`（6 か月目の代金の遅れ）。遅れは `delay: { deal: 1, months: 1 }`、遅れの無い会社は `delay: null`。

```sh
node --input-type=module -e '
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, n) { for (const end of s.startsWith(".") ? ["", ".ts", "/index.ts"] : []) try { return n(s + end, c); } catch {} return n(s, c); } });
const { parseConditions, STANDARD, createRun, statementsAt, growthLimit, divergenceOf, placesOf, dueMonthOf, receiptMonthOf } = await import("./src/engine/index.ts");
const { runInOrder, MONTH_ORDER } = await import("./src/engine/run.ts");   // 取引の順を変えて動かせる
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { naive } = await import("./tests/naive.ts");                        // 仕訳を使わずに書いた計算
const { faultsOf } = await import("./tests/faults.ts");                    // 記録の列の、帳簿と金額の誤りを探す
const { ENDS } = await import("./tests/helpers.ts");                       // 範囲の端の 672 通り（開発 1 か月）
const [flat, late] = ["flat-1", "delay-first-1"].map((id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions));
for (const i of [9, 10, 11]) { const { month, kind, deal, shortage, state } = late.records[i]; console.log(i, month, kind, deal, shortage, state.receivables); }
console.log(late.records.length, dueMonthOf(late.conditions, 1), receiptMonthOf(late.conditions, 1), statementsAt(late, 10).balanceSheet);
console.log(naive(late.conditions).shortages[0], naive(late.conditions).topUps, faultsOf(late), divergenceOf(late, flat, "cash"), divergenceOf(late, flat, "profit"), placesOf(late).slice(8, 14));
console.log(growthLimit(late.conditions), growthLimit({ ...STANDARD, delay: { deal: 6, months: 1 } }));
console.log(EXPERIMENTS.length, MONTH_ORDER, runInOrder(late.conditions, MONTH_ORDER).firstShortage, ENDS.length, parseConditions({ ...STANDARD, delay: { deal: 13, months: 1 } }));'
```

上から、「1 か月目の代金の遅れ」の、入金の遅れ（記録の番号 9）、3 か月目の 40 万円の不足、仮の続きの所と、それぞれの売掛金の内訳、記録の数 146、予定の月 3 と入る月 4、不足の所の貸借対照表、仕訳を使わずに求めた不足と足した合計 400000、誤りなし、現金の分かれ目（前 140、後 40 万円）、利益は分かれないこと（`null`）、場所の番号の一部。上限は、遅れのある横ばいの会社では「伸び 0 でも不足」、6 か月目が遅れる標準の会社では 40000。実験の数 11、1 か月の順、初めの不足の番号 10、672、13 か月目の遅れを断る答え、を書き出す。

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
const [flat, late] = ["flat-1", "delay-first-1"].map((id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions));
for (const position of [9, 10]) for (const language of ["ja", "en"]) console.log(position, tellStory(explain(late, position, flat), TEXTS[language]));
const size = { width: 720, height: 560, fontSize: 12, isSmall: false }, session = openSession(late.conditions, flat.conditions, { position: 10, reached: 10 });
console.log(gapFigure(session, flat, FIRST_VIEW, size, TEXTS.en).labels.map((label) => label.text), flowFigure(session, size, TEXTS.ja).rows.map(({ deal, bars, due }) => [deal, bars.length, due]));'
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, choose, select, see, slider } = await import("./prototypes/phase1/stage.mjs");   // 初めは「伸びる会社」
await choose("delay-first-1"); await press("1 か月"); for (let i = 0; i < 3; i += 1) await press("Step ▶"); console.log(slider("履歴").getAttribute("aria-valuetext"), see()["解説"]);
await press("比べる", "値の欄"); await press("現金の分かれ目へ"); console.log(slider("履歴").getAttribute("aria-valuetext"), see()["解説"], see()["値の欄"]);
await select("delay-deal", 6); await select("delay-months", 3); await press("English"); console.log(slider("History").getAttribute("aria-valuetext"), ["delay-deal", "delay-months"].map((knob) => document.querySelector(`[data-knob=${knob}]`).value), see()["Values"]);'
```

1 つめは、入金の遅れと、その後の不足の解説（2 つの言語）、図に書く字、取引の流れの 3 つの行（遅れる注文だけに、予定の線 `due` がある）を書き出す。2 つめは、不足の解説、［現金の分かれ目へ］で移った所の解説と「比べる」の表、6 か月目の代金を 3 か月遅らせた後の、2 つの欄の値と、英語の「比べる」の表を書き出す。

共有 URL と案内は、次のように動かす。`HASH_OF_PAGE` に `#` の後ろを書くと、それを開いて始める（`LANGUAGE_OF_PAGE=en` で英語）。`visit` は、開いたまま `#` の後ろを替える。「URL をコピー」は、クリップボードに書く代わりに、`copied` に足す。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { decodeShare, encodeShare } = await import("./src/share/url.ts");
const { readingsOf, asFirst, asSecond } = await import("./tests/readings.ts");   // 一覧に書く読み出し。asFirst・asSecond は、v1.0.0・v1.1.0 の一覧の形にそろえる
const { readFileSync } = await import("node:fs");
const linesOf = (version) => readFileSync("tests/urls/" + version + ".txt", "utf8").trim().split("\n").slice(1).map((line) => line.split("\t"));
const differ = (version, shape) => linesOf(version).filter(([text, readings]) => { const { shared } = decodeShare(text); return encodeShare(shared) !== text || JSON.stringify(shape(readingsOf(shared))) !== readings; }).length;
const { shared } = decodeShare("v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=9");
console.log(encodeShare(shared), readingsOf(shared).at, decodeShare("v=3&now=200.100.0.80.2.0.0.1&at=0"), decodeShare("v=3&now=200.100.0.80.2.0.0.1.13.1&at=0"));
console.log(linesOf("v1.0.0").length, differ("v1.0.0", asFirst), linesOf("v1.1.0").length, differ("v1.1.0", asSecond), linesOf("v1.3.0").length, differ("v1.3.0", (each) => each));'
HASH_OF_PAGE='v=3&now=200.100.0.80.2.0.0.1.1.1&was=200.100.0.80.2.0.0.1&cmp=1&at=9' node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, visit, copied, see, slider } = await import("./prototypes/phase1/stage.mjs");
const place = () => slider("履歴").getAttribute("aria-valuetext"), notice = () => document.querySelector(".notice")?.textContent;
console.log(place()); await visit("v=1&now=0.100.0.95.2.0.0.1.1.2&at=13"); await press("URL をコピー"); console.log(place(), copied);
await press("Step ▶"); console.log(place(), location.hash === ""); await visit("v=9"); console.log(place(), notice());
await press("使い方"); await press("この計算について"); console.log(see()["Cash Gap Lens の使い方"].slice(0, 120));'
```

1 つめは、書き直した同じ文字、入金の遅れの所の読み出し、遅れの無い版 3 と 13 か月目の遅れを断る答え、3 つの一覧の行の数と、書き直しか読み出しが違うものの数（`167 0 246 0 389 0`）を書き出す。2 つめは、入金の遅れの所、版 1 の URL を開いてコピーした文字、進めると `#` が消えること、新しい版の URL の知らせ、案内の「この計算について」の初めを書き出す。

見どころと、結末を伏せることは、次のように動かす。

```sh
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { createPlayer, open, step, reset, keepBefore, toFirstShortage, endingAt } = await import("./src/ui/model/player.ts");
const { guideOf } = await import("./src/ui/model/guide.ts");
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { TEXTS } = await import("./src/text/index.ts");
for (const { id } of EXPERIMENTS) {
  let player = open(createPlayer(), id), steps = 0; const { facts } = guideOf(player);
  while (player.isVeiled) { player = step(player); steps += 1; }                            // 1 件ずつ進めて、伏せるのをやめる所を数える
  console.log(id, steps, endingAt(player.session.run), TEXTS.ja.guide.looks[id](facts), TEXTS.en.guide.looks[id](facts), guideOf(reset(player)) !== null, reset(player).isVeiled);
}
const first = open(createPlayer(), "delay-sixth-1"), asked = toFirstShortage(first);
console.log(first.isVeiled, asked.isVeiled, asked.session.position, guideOf(keepBefore(first)));'
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, choose, slide, visit, see } = await import("./prototypes/phase1/stage.mjs");       // 初めは「伸びる会社」
await choose("advance-1"); await press("結末と上限", "値の欄"); console.log(see()["解説"], see()["操作"], see()["値の欄"]);
await press("足りなくなる直前へ"); console.log(await press("足りなくなる直前へ"), see()["操作"], see()["値の欄"]);
await choose("growing-1"); await press("Step ▶"); await press("English"); console.log(see());'
file public/card.png docs/images/*.png
```

1 つめは、11 の実験の、伏せるのをやめるまでの取引の数（足りなくなる 3 つは 10・17・10、ほかは最後の記録の番号と同じ）、見どころの文、始まりへ戻ると見どころは出て、結末は伏せないこと、「足りなくなる直前へ」で位置が動かないことを書き出す。2 つめは、伏せている「前金をもらう」の欄、押した後の欄と 2 度めに押したときのわけ、1 件進めた「伸びる会社」の英語の画面を書き出す。`stage.mjs` の `choose` は、いまと同じ実験を選ぼうとすると、誤りとして止まる（本物の `<select>` では、`change` が起きないため）。狭い窓だけに出る `Step` は、CSS で隠しているだけなので、`stage.mjs` と happy-dom では、いつもあるように見える。

公開した v1.2.0 のコードは `git show 21e7b43:src/ui/App.tsx` のように読める（v1.1.0 は `e7e8ca5`、v1.0.0 は `c4ff367`）。`package.json` の版は、公開の段（8.13 の 5）で 1.3.0 にする。ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 3 の実装レビュー（4B）

対象は、Phase 3「入金の遅れ」の実装の 1〜4。`git diff 787dc96`（コミット済みの `787dc96..954ebc6` と、作業ツリーの変更の両方が出る）と、まだ Git に入っていない新しいファイル（`git status --short` の `??`。`tests/urls/v1.3.0.txt` と、`docs/images/late-ja.png`・`late-en.png`）。決めたことは、要件の BIZ-13〜16・UI-23〜29・EXP-07・08・CMP-06・SHR-05・HLP-06・TST-08・REL-06 と、設計書の 8 章、付録 B.25〜B.28・C.17・G。v1.3.0 を公開する前の、最後のレビューなので、**公開した後では直せないもの（共有 URL の形、版 3 の一覧、2 つの実験の定義）**を、いちばん厳しく見てください。

次の 16 点を、順に確かめてください。どの点も、文書を読むだけで終わらせず、計算か実行で確かめてください。

1. **4A の反映**: 付録 C.17 の 8 件（P63〜P70）が、コード・テスト・文に、書いてあるとおりに入っているか。
2. **1 か月の取引と入る月**（BIZ-13〜15）: 予定の月と入る月の数え方、遅れた入金が予定どおりの入金より先であること、入金の遅れがちょうど 1 件で帳簿を動かさないこと。開発 1〜6 か月、入金 3 通り、前金 0〜50%、遅れる代金 1〜12 か月目、1〜3 か月の、端と、でたらめに選んだ条件で、別に書いた計算と比べる。
3. **記録と状態**: 遅れた代金の売掛金の内訳（どの注文のものか）が、入るまで残り、入ると消えるか。足して続けた後、つまみで戻った後も合うか。
4. **場所、比べる、分かれ目**（CMP-03・04・06）: 「前」だけが遅れる組、両方が違う月に遅れる組、同じ代金が違う月数だけ遅れる組。
5. **遅れの無い会社**（UI-28、TST-08）: 公開した v1.2.0 と、記録・解説・図・「比べる」・共有 URL が同じか。遅れの言葉が、条件の欄と実験の選び方と案内のほかに出ないか。
6. **伸びの上限と結末**（DEF-03）: 遅れのある会社での、上限の文と結末の文が、上の伸びをすべて動かした結果と合うか。
7. **共有 URL の版 3**（SHR-05）: 読むものと断るもの、書く版の決め方、借入と遅れの個数の見分け、往復、158 文字の上限。公開した後に直せない弱さが残っていないか。
8. **条件の欄と区切り**（UI-23、STP-05）: 代金と月数を続けて変える、戻す、ほかの条件をはさむ、「無し」に戻す、選んだ月数を覚える。選べないときのわけ、読み上げの名前。
9. **取引の流れ**（UI-25）: 予定の線の場所、「遅れ」の字が入らないときの説明、図の名前、重なり、行と月の数。
10. **解説の文**（UI-24・26、EXP-08、GEN-04・05）: 2 つの言語の、月・額・「足りたわけ」の分かれ方。利益・売上・現金のどれが動いたかを、簿記を知らない人が取り違えないか。取引先を責める言葉、勧める言葉が無いか。
11. **結末を伏せること**（UI-18、P72）: 2 つの実験で、進める前に、結末・不足の月・上限・「前」と分かれないことが、どこかから漏れないか。
12. **2 つの実験、見どころ、「眺める」**（EXP-07、UI-19、TST-07）: 書いた数と順番が、計算と合うか。見どころのとおりに進めて、答えが見えるか。
13. **案内と README**（HLP-04・06）: 手順 11・12 の押すもの・回数・結果の数、「ことば」・「会社の決まり」・「計算していないこと」が、実際の動きと合うか。遅れに関わるのに直し忘れた文が、ほかに無いか。日本語と英語で、意味がずれていないか。
14. **会計の言葉と出典**: 企業会計基準第 10 号の 14・28 項、IFRS 9 の 5.5.1・5.5.8・5.5.15 項を、画面と README の文（「入らないおそれのある分を見積もって、売掛金から引き、費用にすることもある」）の出典にすることが、正しいか。インターネットに出られないので、知っていることで判断し、確かめられなければ「未確認」と書く。
15. **テストと一覧の強さ**: `tests/urls/v1.3.0.txt`（389 件）と、そのテスト（`tests/urls.test.ts`）が、公開した後の直しの誤りを見つけられるか。同じ誤りをテストも持っていて、いつも通るものが無いか。確かめの道具（`check-urls.mjs`・`check-guide.mjs`・`check-screen.mjs` など）の、版 3 と遅れの扱いに誤りが無いか。
16. **文書と公開の順**: 要件・設計書・CLAUDE.md・README の、数・版・節の番号・「まだ」と書いた所が、いまのコードと合うか。8.13 の 5（公開）で、漏れている手順が無いか。

## Phase 3 の設計レビュー（済み。4A）

2027-01-01 に、`0e5b1ef` を対象に行った。依頼文の全文（写しの動かし方も）は `0e5b1ef` にある。1 か月の取引と入る月、記録と状態、場所と分かれ目、遅れの無い会社が変わらないこと、伸びの上限、共有 URL の版 3、条件の欄、取引の流れ、解説の文、いまの文と決まりで誤りになるもの、因果の説明と会計の言葉、見どころと実験、案内と README、テスト、実装の順、数値と文書の 16 点。

## Phase 2b の実装レビュー（済み。3B）

2027-01-01 に、`e42e17b..c9efc5f` を対象に行った。依頼文の全文は `7a1e763` にある。3A の反映、伏せる状態の移り方、結末の漏れ、足りる会社の「足りなくなる直前へ」と知らせ、見どころ、続きの印、狭い窓、注意の文、案内と README、リンクの見出しと公開するものの確かめ、公開した版との間、描き替えの重さ、テストの強さ、測る道具、要件の全体と公開の順の 15 点。

## Phase 2b の設計レビュー（済み。3A）

2027-01-01 に、`3668ee3` を対象に行った。依頼文の全文は `bb8bea4` にある。伏せる状態の移り方、結末の漏れ、「足りなくなる直前へ」と「結末を見る」、見どころを出す条件、見どころの文、因果の説明、注意の文と解説の並び、続きの印、狭い窓、結末の行の高さ、誤りになる文と決まり、リンクの見出し、テスト、実装の順と公開、数値と文書の 15 点。

## Phase 2 の実装の差分の再レビュー（済み。2F）

2026-12-31 に、`3a3916c..b875c41` の差分を対象に行った。依頼文の全文は `bdfb05a` にある。14 件の直し、注文ごとの原価の内訳、入れ替わりの文、行の移り先の説明、丸めと言葉、月の役割ごとのテスト、まとめた取引の額のテスト、測る道具、式の欄の並び、公開の順、v1.0.0 から変わったもの、文書の 12 点。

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
