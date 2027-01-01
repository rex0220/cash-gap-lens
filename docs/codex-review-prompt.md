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

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）・Phase 1（画面）の v1.0.0 を 2026-12-30 に、Phase 2「長い開発（仕掛品）」の v1.1.0 を 2026-12-31 に公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは、次の Phase 2b「見どころ」（v1.2.0。計算は変えない）の設計を書いた所で、**製品のコードは、公開した v1.1.0 のままです**（手元の main は、文書だけが先に進んでいる）。

- ファイルを書き換えないでください。読むことと、コマンドで確かめることだけをしてください。一時ファイルも作れないので、自分の計算は `node --input-type=module -e '…'` で動かしてください。隣で、ほかの作品の検査が動いていることがあります。計算は 1 つずつ、1 分以内で終わる大きさにしてください（全数が大きすぎれば、でたらめに選んだ条件で見る）。
- 主張は、文書の文だけで判断せず、式の導き直し・計算・コードの実行で確かめてください。確かめられなかったことは「未確認」と書いてください。
- 推測で指摘を水増ししないでください。無ければ「指摘なし」と書いてください。好みの改善は書かないでください。
- 日本語で書いてください。

読むもの:

| 文書 | 中身 |
|---|---|
| `docs/requirements.md` | **要件の正本** |
| `docs/architecture.md` | 設計と判断（`AD-`）。3 章が Phase 0、5 章が Phase 1、6 章が Phase 2、**7 章が Phase 2b**。試作の記録（付録 A・D・E、**Phase 2b は付録 F**）、実装の記録（付録 B）、レビューの記録（付録 C） |
| `docs/cash-gap-lens-plan.md` | 企画書。出発点の文書で、書き換えない |
| `CLAUDE.md` | 作業の決まり |
| `README.ja.md`・`README.md` | 公開するリポジトリの説明（日本語と英語）。写真は `docs/images/` |
| `src/`・`tests/` | 製品のコードとテスト。計算は `src/engine/`、実験は `src/samples/`、解説の場面と結末の中身は `src/explain/`、見え方の値と共有 URL は `src/share/`、言葉と使い方の案内は `src/text/`、画面は `src/ui/`（`model/` は、React も DOM も使わない部分） |
| `scripts/`・`.github/workflows/ci.yml` | 共有 URL の一覧を作る道具、公開するもの（`dist/`）の確かめ、確かめと公開のワークフロー |
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは、`check-screen.mjs`（並び）、`check-hand.mjs`（本物の入力と時間）、`check-share.mjs`（共有 URL を開く・コピーする）、`check-help.mjs`・`check-guide.mjs`（案内の並びと、11 の手順）、`check-urls.mjs`・`check-touch.mjs`・`check-targets.mjs`（公開する形での、URL の一覧、指の操作、触れる所の大きさ）。README の写真を撮るのは `photos.mjs`。**Chrome が要るので、読み出し専用では動かない。読んで確かめる** |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章の「Array の 4.13 のとおり」や、7.8 の「Array Lens の 5.6 のとおり」は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 は、設計が 2A・2B と差分の 2R、実装が 2C・2D・2E と差分の 2F のレビューを受け、指摘を反映した（付録 C.11〜C.14）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.14）と、設計書 5.17・6.14・7.11・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れ、納品の遅れ、中間金、進み具合に応じて売上を数える方法など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0 と v1.1.0 は公開した。共有 URL の約束（SHR-01）により、`tests/urls/` の 2 つの一覧（167 件と 246 件、合わせて 413 件）と、9 つの実験の定義と並びは、書き直さない。公開した画面と文の、好みの直しは要らない。Phase 2b で変えるせいで誤りになるものは指摘する。
- main に push すると、公開しているサイトが替わる。Phase 2b の実装の 5（公開、7.10）までは、手元のコミットだけにする。
- 画面の読み上げと、英語を母語とする人の目では、まだ確かめていない（付録 B.19）。Phase 2b の試作で確かめていないことは、付録 F.4 にある。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。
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

v1.0.0 のコードは `git show c4ff367:src/engine/run.ts` のように読める。v1.1.0（`e7e8ca5`）は、いまの `src/` と同じ。ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 写しの動かし方（Phase 2b）

7 章の案を、v1.1.0 の写しに入れて動かしたもの。付録 F の数は、これで測った。**先に 7 章を読んで自分で考え、それから写しと比べてください。** 写しは製品ではないので、コードの書き方の指摘は要らない。写しと設計書が違えば、設計書が正しい。写しの中の `docs/`・`README*.md`・`CLAUDE.md` は古いので、読まない。

```sh
SPIKE=…    # 依頼の文に書いた場所
diff -r src "$SPIKE/src"; diff tests/ui/page.tsx "$SPIKE/tests/ui/page.tsx"      # 製品との差
cd "$SPIKE" && npx vitest run --configLoader native --project dom tests/ui/veil.test.tsx      # 伏せることの、使い捨てのテスト 36 件。10〜50 秒
cd "$SPIKE" && node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { createPlayer, open, step, reset, keepBefore, toFirstShortage, endingAt } = await import("./src/ui/model/player.ts");
const { guideOf } = await import("./src/ui/model/guide.ts");
const { EXPERIMENTS } = await import("./src/samples/index.ts");
const { TEXTS } = await import("./src/text/index.ts");
for (const { id } of EXPERIMENTS) {
  let player = open(createPlayer(), id), steps = 0; const { facts } = guideOf(player);
  while (player.isVeiled) { player = step(player); steps += 1; }                            // 1 件ずつ進めて、伏せるのをやめる所を数える
  console.log(id, steps, endingAt(player.session.run), TEXTS.ja.guide.looks[id](facts), TEXTS.en.guide.looks[id](facts), guideOf(reset(player)) !== null, reset(player).isVeiled);
}
const first = open(createPlayer(), "advance-1"), asked = toFirstShortage(first);
console.log(first.isVeiled, asked.isVeiled, asked.session.position, guideOf(keepBefore(first)));'
cd "$SPIKE" && node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, choose, slide, visit, see } = await import("./prototypes/phase1/stage.mjs");       // 初めは「伸びる会社」
await choose("advance-1"); await press("結末と上限", "値の欄"); console.log(see()["解説"], see()["操作"], see()["値の欄"]);
await press("足りなくなる直前へ"); console.log(await press("足りなくなる直前へ"), see()["操作"], see()["値の欄"]);
await choose("growing-1"); await press("Step ▶"); await press("English"); console.log(see());'
```

2 つめは、9 つの実験の、伏せるのをやめるまでの取引の数（足りなくなる 2 つは 10 と 17、ほかは最後の記録の番号と同じ）、見どころの文、始まりへ戻ると見どころは出て、結末は伏せないこと、「足りなくなる直前へ」で位置が動かないことを書き出す。3 つめは、伏せている「前金をもらう」の欄、押した後の欄と 2 度めに押したときのわけ、1 件進めた「伸びる会社」の英語の画面を書き出す。`stage.mjs` の `choose` は、`change` の合図を道具が作って送る。本物のブラウザーの `<select>` と同じとは限らない。

写しが、設計書のとおりになっていない所（写しの誤りとしては、指摘しない）:

- 「結末を見る」を押した後の、フォーカスの移り先（7.3）が無い。
- 共有 URL で開いたかどうかを、開いた側が渡さず、始まりの状態（`START`）そのものかどうかで見分けている。
- 案内・README・README の写真・リンクの見出し・`check-dist.mjs`（7.7・7.8）は、v1.1.0 のまま。
- `tests/` は、`tests/ui/page.tsx` と `tests/ui/veil.test.tsx` のほかは v1.1.0 のままで、23 件が通らない（7.9）。並びの検査の道具も、新しい画面を知らない（付録 F.2）。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 2b の設計レビュー（3A）

指摘の ID は `3A-01` からとする。レビューは 1 本で、画面・文・テスト・進め方のすべてを見る。

対象は、設計書 0.43 の 7 章・AD-28〜30・4 章・付録 F と、要件 0.17 の 2.1・7.2・8.2・HLP-05・REL-04・REL-05・TST-07・付録 A.14、それに、書き足した GEN-04・STP-03・EXP-05・UI-05・08・09・SHR-03。v1.1.0 との差は `git diff e7e8ca5..3668ee3 -- docs CLAUDE.md` で読める。計算（`src/engine/`）、実験の定義、共有 URL の書き方、「眺める」は変えないので、変わってしまう道が無いかだけを見る。

確かめてほしいこと:

1. **伏せる状態の移り方**（7.3 の表、AD-28、UI-19）: いまの `src/ui/model/player.ts` と画面にある操作を全部書き出し、7.3 の表に無いもの、2 通りに読めるものを探す（足して続ける、借入の有り無しと 3 つの値、つまみを続けて動かしている間、`Run` の途中、分かれ目への移動、「履歴」のつまみ、行を押しての移動、知らせを閉じる、開いた後にアドレスを替える・消す）。いま選んである実験を、もう一度選び直して伏せられるか（`<select>` で同じ項目を選ぶと、何が起きるか）。「着いた」を `reached` で見ることと、要件の「初めの不足か、36 か月の終わりに着いた」が、足して続けた後や、`Step` の単位が 1 か月のときも合うか。
2. **結末の漏れ**（UI-19、7.3）: 伏せている間に、画面・読み上げ・アドレス・押せないボタン・つまみの範囲・押せないわけ・図の行や月の数・取引ごとの解説から、足りなくなるかどうかや、上限が分かる所が残るか。要件が「変えないもの」とした所（図の縦の目盛り、「前」の線と結末、分かれ目、「眺める」など）は、承知のうえ。始まりだけでなく、着く 1 つ手前まで、9 つの実験で見る。F.3 の「0 件」が、本当に全部を見ているか。
3. **「足りなくなる直前へ」と「結末を見る」**（STP-03、7.3）: 足りる会社で押したとき、何が起きたかが、見ている人にも、読み上げで聞く人にも伝わるか（押したボタンは、そのまま押せない形になり、フォーカスは残る）。「結末を見る」を押した後のフォーカスの移り先が、結末の行と「結末と上限」の欄の 2 か所で、キーボードと読み上げの人の困らないものか。「結末は、まだ伏せてある。進めて確かめるか、［結末を見る］」を、文とボタンとして読んで分かるか。日本語と英語で同じ意味か。
4. **見どころを出す条件**（7.4、AD-29、UI-18）: 3 つの条件で、「実験を選んだ直後と同じ」が、過不足なく決まるか。同じ条件の実験が 2 つ無いこと、「前」が実験の定義と同じで名前だけ違うこと、足した元手が残る「前」、`to` のある・無い共有 URL、借入の値。`Reset`・`Step Back`・共有 URL のどの道でも同じになるか。見どころと伏せることを別に決めるので、片方だけが出る組が、見る人を惑わせないか。
5. **見どころの文**（7.4 の表、要件 7.2、GEN-05）: 9 つ × 2 つの言語の文を、計算で 1 つずつ確かめる。文の数と言い切りが正しいか（「毎月増える」「初めは、点線の『前』より多い」「取引先へ移る」など）。文が、その実験の結末を言っていないか、読めば分かってしまわないか。**書いてあるとおりに操作すると、要件の表の「進めると分かること」が、伏せている画面だけで、本当に見つかるか**（月末の現金がいちばん少ない月は、どこを見れば分かるか。5・6 か月目が同じ 0 のこと。利益の累計が同じこと。すき間の大きさ。返した後の現金）。狭い窓で見えない所を指していないか。勧めている・良し悪しを言っていると読めないか。英語が、日本語と同じ意味で、画面のほかの言葉と合うか。
6. **因果の説明**（必ず見る 4 点の 4）: 簿記を知らない人が、見どころ → 進める → 結末、の順に見たとき、「利益」「売上」「現金」「すき間」を取り違えて覚えるものが無いか。「伸びの上限」で 21 に上げると、進める前に結末が出る（条件を変えたら出す、Q11）ことが、「もう一度進める」という文と食い違わないか。
7. **注意の文と、解説の並び**（7.4・7.5、UI-20）: 短い注意の文が、要件の 2 つ（仮の数字であること、予測や診断に使えないこと）を、日英とも言えているか。始まりの文と仕訳を後ろへ回したことで、もともと始まりで伝えていたこと（元手は利益でない、入金が先、省いたもの）が、読まれなくなりすぎないか。共有 URL の知らせが出ている間、「ほかの操作」を開いた間、文字 200%、幅 480・768・1024 の境で、注意の文・題名・ボタンがどう並ぶか。
8. **続きの印**（7.5、AD-30、UI-21）: 送る所の大きさ・送り・子の足し引きと字の変化だけを見張る形で、見逃す変わり方が無いか（書体が後から読み込まれる、`class` や `style` だけが替わる、中の要素の大きさだけが変わる、文字の大きさを変える、隠れていた欄が出る、タブ・言語・案内の切り替え）。4 ピクセルまで続きとみなさないことで、字の一部が隠れたままになる所。測って出し入れすることが、並びを動かして、出る・消えるを繰り返さないか。高コントラストの設定や、押せるものに見えないか。4 つの所で、字・ボタン・フォーカスの枠を隠さないか。
9. **狭い窓**（7.6、UI-22・13・14）: 同じ名前の `Step` が 2 組あることで、読み上げとキーボードの人が困らないか。隠れている組が、Tab・読み上げ・フォーカスの移り先（足して続けた後）に入らないか。フォーカスのあるまま、窓の幅が 768 をまたいだとき（向きを変えたとき）。見えている字が「◀」で、読み上げの名前が「◀ Step Back」であること。欄の題を、画面から隠すときの決まり。解説の下限を 192 ピクセルにして、UI-01（解説と図を一度に）が、約束した低い窓で守られる計算か。不足の並びで、理由の 1 文とボタンの後に「ここまでの利益の累計は…黒字のまま」が来ることで、黒字なのに足りないことが伝わりにくくならないか。
10. **結末の行の高さ**（7.3、P42）: 幅ごとに取っておく行の数（1・2・3・4）が、9 つの実験と、自分で決めた条件で出る、いちばん長い結末の文（2 つの言語、「50 まで、不足しない」「それより上にも、足りる所がある」、2 桁の月、大きい額）で、どうなるか。伏せるのをやめた後に条件を変え続けるとき、行の数が変わって図が動くのは、v1.1.0 と同じか。「ずれない」と書いた範囲が、F.1 の測った結果と合うか。
11. **いまの文・案内・README・決まりで、誤りになるもの**（7.2・7.7、HLP-05）: `src/text/`（`ja.ts`・`en.ts`・`story-*.ts`・`help-ja.ts`・`help-en.ts`）、2 つの README、設計書の 5・6 章、要件の全体を、**v1.2.0 の画面のつもりで全部読み**、7.2・7.7 に**まだ無い**、合わなくなる文と決まりを探す（「いつも出す」「初めから見える」「▼」「先も見せる」「足りなくなる直前へ」「結末」「見どころ」で探すと早い）。案内の手順 1〜11 を、実験を選んだ直後は伏せている画面で、書いてあるとおりに 1 つずつたどり、読めない・押せない・違うものが見える所が、7.7 の 2 つ（手順 8・9）のほかに無いか。
12. **リンクの見出し**（7.8、REL-04、GEN-03）: 書く 11 個の中身と属性、画像の場所の書き方、画像の説明の数（12 と 78）。画面のほかのサイトと通信しないことに触れないか。`scripts/check-dist.mjs` の、いまの決まり（置いてよいファイル、`meta` の扱い）と、ワークフローで、変える所の抜け。「初めて」「唯一」や、画面に無いものを言っていないか。
13. **テスト**（7.9、TST-07）: 要件の UI-18〜22・HLP-05・REL-04・05・SHR-03 のうち、確かめるテストか、ブラウザーの検査か、オーナーの目が、割り当てられていないもの。**本物のブラウザーでは起きないことを、テストの道具が起こして通ってしまうもの**。CSS を読まないテストと、ブラウザーの検査の、どちらからも漏れるもの。漏れを探すテストの探し方（言葉と数で探す）で、見逃す漏れと、偶然に同じ数で落ちるもの。「わざと壊す試験」の一覧に足すもの。落ちる 23 件の直し方で、v1.1.0 の確かめを弱めてしまう所。
14. **実装の順と公開**（7.10、5.16）: 段ごとに、型検査とテストが通り、うその画面や案内が残らない形で終われるか（1 で伏せ、案内の手順は 3 で直すまでの間、案内のテストはどうなるか）。レビューを、この設計と、3 の後の 2 回にすることで、見つけるのが遅くなりすぎるもの。公開している v1.1.0 を見ている人・使っている URL への響き。共有 URL の新しい一覧を作らないことの当否。
15. **数値と文書**: 7 章と付録 F の数のうち、読み出し専用で確かめられるもの（36 件、413 件、実験の数値、窓の数 47・846、CSS の寸法、行の高さ）。要件 0.17 と 7 章の合わない所、要件の中での矛盾、4 章・`CLAUDE.md`・この依頼文の、版と参照。AD-28〜30 の理由が、事実として正しいか。

添える写真は 6 枚。どれも、写しを Chrome で撮ったもの: 「伸びる会社」を選んだばかりの画面（日本語 1366×768）、「開発が長い会社」を選んだばかりの画面（英語 768×680）、「伸びる会社」を選んだばかりの画面（日本語 390×844）、同じ会社の 3 か月目の不足（日本語 390×664、解説の欄まで送った所）、「開発が長い会社」の 5 か月目の不足（英語 320×544、同じく送った所）、リンクの見出しの画像の見込み（日本語 1200×630）。並びの細かい寸法は、写しの `src/ui/layout.css` と写真で見て、確かめられなければ「未確認」と書く。最後に、実装の 1（伏せる、見どころ）に進んでよいかを判定する。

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
