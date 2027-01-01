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

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）・Phase 1（画面）の v1.0.0 を 2026-12-30 に、Phase 2「長い開発（仕掛品）」の v1.1.0 を 2026-12-31 に公開しました（<https://rex0220.github.io/cash-gap-lens/>）。いまは、次の Phase 2b「見どころ」（v1.2.0。計算は変えない）の実装の 1〜3 が終わった所で、**手元の main のコードは、公開した v1.1.0 より先に進んでいます**（push はしていない）。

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

Phase 0 と Phase 1 は、0A から 1J までのレビューを受け、指摘を反映した（設計書の付録 C）。Phase 2 は、設計が 2A・2B と差分の 2R、実装が 2C・2D・2E と差分の 2F のレビューを受け、指摘を反映した（付録 C.11〜C.14）。Phase 2b は、設計が 3A のレビューを受け、反映した（付録 C.15）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 − 仕掛品 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、納品の月と、入金と支払いの時期の数え方が、要件の言葉（開発の月数、当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.15）と、設計書 5.17・6.14・7.11・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れ、納品の遅れ、中間金、進み具合に応じて売上を数える方法など）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- v1.0.0 と v1.1.0 は公開した。共有 URL の約束（SHR-01）により、`tests/urls/` の 2 つの一覧（167 件と 246 件、合わせて 413 件）と、9 つの実験の定義と並びは、書き直さない。公開した画面と文の、好みの直しは要らない。Phase 2b で変えたせいで誤りになったものは指摘する。
- main に push すると、公開しているサイトが替わる。Phase 2b の実装の 5（公開、7.10）までは、手元のコミットだけにする。
- 画面の読み上げと、英語を母語とする人の目では、まだ確かめていない（付録 B.19）。Phase 2b の実装で確かめていないことは、付録 B.20〜B.22 の終わりにある。Safari と、本物のスマートフォンは、このレビューの後に、オーナーが見る。確かめていないこと自体は指摘しない。Firefox での確かめは、しないと決めた。
- インターネットには出られない。外部の仕様や基準は、知っていることで判断し、確かめられなければ「未確認」と書く。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えない。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 1,425 件（44 のファイル）、40 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/player.test.ts tests/guide.test.ts tests/url.test.ts tests/urls.test.ts tests/help.test.ts tests/readme.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/veil.test.tsx tests/ui/guide.test.tsx tests/ui/more.test.tsx                                            # 画面の部品（happy-dom）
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
const { press, slide, choose, pass, see, slider } = await import("./prototypes/phase1/stage.mjs");   // 初めは「伸びる会社」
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

見どころと、結末を伏せること（Phase 2b）は、次のように動かす。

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
const first = open(createPlayer(), "advance-1"), asked = toFirstShortage(first);
console.log(first.isVeiled, asked.isVeiled, asked.session.position, guideOf(keepBefore(first)));'
node --import ./prototypes/phase1/hooks.mjs --input-type=module -e '
const { press, choose, slide, visit, see } = await import("./prototypes/phase1/stage.mjs");       // 初めは「伸びる会社」
await choose("advance-1"); await press("結末と上限", "値の欄"); console.log(see()["解説"], see()["操作"], see()["値の欄"]);
await press("足りなくなる直前へ"); console.log(await press("足りなくなる直前へ"), see()["操作"], see()["値の欄"]);
await choose("growing-1"); await press("Step ▶"); await press("English"); console.log(see());'
node scripts/check-dist.mjs dist; file public/card.png docs/images/*.png                          # 手元の dist/ は、c9efc5f を、置き場所 / で組み立てたもの
```

1 つめは、9 つの実験の、伏せるのをやめるまでの取引の数（足りなくなる 2 つは 10 と 17、ほかは最後の記録の番号と同じ）、見どころの文、始まりへ戻ると見どころは出て、結末は伏せないこと、「足りなくなる直前へ」で位置が動かないことを書き出す。2 つめは、伏せている「前金をもらう」の欄、押した後の欄と 2 度めに押したときのわけ、1 件進めた「伸びる会社」の英語の画面を書き出す。`stage.mjs` の `choose` は、いまと同じ実験を選ぼうとすると、誤りとして止まる（本物の `<select>` では、`change` が起きないため）。狭い窓だけに出る `Step` は、CSS で隠しているだけなので、`stage.mjs` と happy-dom では、いつもあるように見える。

v1.1.0 のコードは `git show e7e8ca5:src/ui/App.tsx` のように、v1.0.0 は `c4ff367` で読める。`src/engine/`・`src/samples/`・`src/share/` と、`tests/urls/`、`package.json` は、v1.1.0 と同じ。ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 2b の実装レビュー（3B）

指摘の ID は `3B-01` からとする。レビューは 1 本で、画面・文・テスト・道具・公開のすべてを見る。v1.2.0 を公開する前の、最後のレビュー。

対象は、`e42e17b..c9efc5f`（実装の 1〜3）。差分は `git diff e42e17b..c9efc5f -- src tests scripts index.html README.md README.ja.md prototypes/phase1` で読める。決まりは、要件 0.18 の 2.1・7.2・8.2・UI-18〜22・HLP-05・REL-04・REL-05・TST-07・STP-03・SHR-01・SHR-03 と、設計書 0.47 の 7 章・AD-28〜30。実装の記録は、付録 B.20〜B.22。3A の指摘と裁定は、付録 C.15。

確かめてほしいこと:

1. **3A の反映**（付録 C.15）: 12 件の指摘と、P48〜P52 の裁定が、コードと文で、そのとおりになっているか。設計書で直して、コードに入っていないもの。
2. **伏せる状態の移り方**（`src/ui/model/player.ts`、`src/ui/hooks/use-player.ts`・`use-share.ts`、`App.tsx`、7.3）: 7.3 の表の全部の行を、コードで 1 つずつたどる。表に無い道（`Run` の途中で着く、つまみを動かしている途中、「眺める」、分かれ目と記録の行への移動、足して続ける、借入の有り無し、アドレスの `#` を替える・消す・壊れた URL にする、ブラウザーの「戻る」、読み込み直し）で、伏せたまま残る・出るはずが出ない・また伏せるものが無いか。伏せる値と、位置や `reached` が、食い違う組を作れないか。
3. **結末の漏れ**（UI-19）: 伏せている間の画面（9 つの実験 × 2 つの言語、4 つの欄と 2 つの図、始まりから着く 1 つ手前まで）で、足りる・足りない、その月、額、上限が、字・読み上げの名前と値・`title`・`data-`・押せない形・つまみの範囲・図の形から分かる所が残るか。テスト（`tests/ui/veil.test.tsx`）が見ていない所を、自分の数え方で見る。
4. **足りる会社の「足りなくなる直前へ」と、知らせ**（STP-03、P50）: 知らせの文が、出るべき 2 つの道だけで出て、次の操作で消えるか。同じ文が 2 度続くとき、読み上げに伝わるか。`aria-live` の所が、初めからページにあるか。「結末を見る」を押した後のフォーカスが、2 か所のどちらでも、失われないか。
5. **見どころ**（`src/ui/model/guide.ts`・`src/explain/guide.ts`、7.4、要件 7.2）: 出す条件が、決まりと過不足なく合うか。文の中の数が、どれも計算から来ているか。書いてあるとおりに操作すると、要件の「進めると分かること」が見つかるか。文が結末を言っていないか。英語が、同じ意味か。
6. **続きの印**（`src/ui/hooks/use-more.ts`・`MoreMark.tsx`・`layout.css`、7.5、UI-21）: 見張りの付け外し（欄が消える・替わる・言語を替える・案内を閉じる）で、残る見張りや、測り損ねが無いか。出し入れが、並びを動かして繰り返さないか。見張りの中で状態を替えることで、ブラウザーの警告（`ResizeObserver loop`）が出る道。読み上げに聞こえないか。
7. **狭い窓**（`StepButtons.tsx`・`StoryPanel.tsx`・`layout.css`、7.6、UI-22・13・14）: 2 組の `Step` が、同じ働き・同じ押せない形になるか。足して続けた後の、フォーカスの移り先の選び方に、競い合い（描き替えの前に探す、隠れているほうを選ぶ）が無いか。CSS の幅の境（480・768・1024）と高さの境に、抜けや重なりが無いか。文字 200% と、指で使う機械の決まりとの組み合わせ。
8. **注意の文**（UI-20、`Header.tsx`）: 2 つの言語で、仮の数字であることと、予測や診断に使えないことを言えているか。案内と解説の中の、同じ主旨の文と合うか。
9. **案内と README**（HLP-04・05、7.7）: `help-ja.ts`・`help-en.ts` と 2 つの README を、**いまの画面のつもりで全部読み**、合わない文、2 つの言語で意味が違う文、操作のとおりにたどれない手順を探す。Phase 2b で変えていない文のうち、変えるべきだったもの。README の写真の説明と、添えた写真が合うか。
10. **リンクの見出しと、公開するものの確かめ**（REL-04、7.8、`index.html`・`scripts/check-dist.mjs`・`tests/publish.test.ts`）: `og:` と `twitter:card` の書き方と値。画像の説明が、画像と計算に合うか。`check-dist.mjs` の、見出しの検査と PNG の検査が、正しいページを断らず、壊れたページを通さないか。字の参照（`&quot;` など）、改行のある `meta`、注釈の中の `meta` で、どうなるか。ワークフローの中で、同じように動くか。
11. **公開した版との間**（SHR-01・03）: 公開した 413 件の URL が、伏せずに、いままでと同じ所・同じ見え方で開くか。v1.1.0 を開いたままの人が、v1.2.0 で作ったリンクを開いたときと、その逆。v1.1.0 でできて、できなくなったこと。
12. **描き替えの重さ**: 1 回の `Step`・`Run`・つまみで、足した計算（見どころの条件、印の測り直し、伏せるための組み立て）が、くり返しや、無駄な描き替えを生んでいないか。エンジンの計算を、描き替えのたびに、やり直していないか。
13. **テストの強さ**（7.9、TST-07）: 7.9 の表の中で、書いてあるのに、確かめていないもの。誤ったコードでも通るテスト。製品の言葉や関数を、そのまま答えに使っているテスト。v1.1.0 の確かめから、弱くなった所（差分で、消えた・ゆるくなった `expect` を、全部見る）。
14. **測る道具**（`prototypes/phase1/`）: 足した検査が、付録 B.20〜B.22 に書いたことを、本当に測っているか。見逃す条件。0 件と出るのに、実は見ていないもの。
15. **要件の全体と、公開の順**（7.10 の 4・5、5.16、2.1）: 要件 0.18 の Phase 2b の分で、できていないもの。版（`package.json` は、まだ 1.1.0）、README の「動作を確かめた」、タグと Release の順に、抜けが無いか。文書（要件、設計書、`CLAUDE.md`、この依頼文）の、版・数・参照の食い違い。「初めて」「唯一」「倒産」と、勧める言葉が、画面・案内・README・リンクの見出しに無いか。

添える写真は 6 枚。公開する形のビルドを、画面なしの Chrome で撮ったもの: 「伸びる会社」を選んだばかりの画面（日本語 1366×768）、3 か月目の不足（英語 768×680）、同じ不足（日本語 390×844 と、英語 320×544。解説の欄まで送った所）、使い方の案内（日本語 390×844）、リンクの画像（`public/card.png`、日本語 1200×630）。並びの細かい寸法は、`src/ui/layout.css` と写真で見て、確かめられなければ「未確認」と書く。最後に、v1.2.0 の公開（7.10 の 5）へ進んでよいかを判定する。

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
