# Codex レビュー依頼文

レビューのたびに、「共通の指示」と、その回の節を渡す。読み出し専用で動かす。

```sh
cd ~/Projects/cash-gap-lens
codex exec -s read-only -o /tmp/cash-gap-lens-（回）.md "docs/codex-review-prompt.md の「共通の指示」と「（その回の節の名前）」に従って、レビューしてください。"
```

写真を添える回は、`-i 写真1.png -i 写真2.png …` を足す。

| 回 | 対象 | 結果 |
|---|---|---|
| 0A・0B | Phase 0 の要件・設計・実装（`708b724`） | どちらも「直せば進んでよい」。0A は Major 3・Minor 3、0B は Major 5・Minor 4。反映済み（設計書の付録 C） |
| 0C | 0A・0B を反映した差分（`b2f3398..1e40e7b`） | 「直せば進んでよい」。Minor 4。反映済み（設計書の付録 C.4） |
| 1A・1B | Phase 1 の設計（`6297f2d`。設計書 0.13 の 4・5 章と付録 D、要件 0.9） | どちらも「直せば進んでよい」。1A は Major 5・Minor 4、1B は Critical 1・Major 9・Minor 5。反映済み（設計書の付録 C.5） |
| 1R | 1A・1B を反映した差分（`6297f2d..89e99be`。設計書 0.14、要件 0.10、見本と道具） | 「直せば進んでよい」。Major 5・Minor 3。反映済み（設計書の付録 C.6） |
| 1C・1D・1E | Phase 1 の実装の 1〜4（`3f394cb..27de55e`。設計書 0.19、要件 0.11） | 3 本とも「直せば進んでよい」。1C は Major 3・Minor 1、1D は Critical 1・Major 1・Minor 1、1E は Critical 1・Major 4・Minor 3。反映済み（設計書の付録 C.7） |
| 1F | 1C・1D・1E を反映した差分（`b0a5836..14e7ffa`。設計書 0.20、要件 0.11） | 「直せば進んでよい」。Major 2・Minor 1。反映済み（設計書の付録 C.8） |

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）は終わりました。Phase 1（画面）は、設計書 5.16 の 1〜4（骨組みとすき間の図、取引の流れと値の欄、比べると眺める、解説と 2 つの言語）ができました。残りは、5〜8（共有 URL、使い方の案内と README、公開の準備、公開）です。まだ公開していません。

- ファイルを書き換えないでください。読むことと、コマンドで確かめることだけをしてください。一時ファイルも作れないので、自分の計算は `node --input-type=module -e '…'` で動かしてください。
- 主張は、文書の文だけで判断せず、式の導き直し・計算・コードの実行で確かめてください。確かめられなかったことは「未確認」と書いてください。
- 推測で指摘を水増ししないでください。無ければ「指摘なし」と書いてください。好みの改善は書かないでください。
- 日本語で書いてください。

読むもの:

| 文書 | 中身 |
|---|---|
| `docs/requirements.md` | **要件の正本** |
| `docs/architecture.md` | 設計と判断（`AD-`）。3 章が Phase 0、5 章が Phase 1。試作の記録（付録 A・D）、実装の記録（付録 B）、レビューの記録（付録 C） |
| `docs/cash-gap-lens-plan.md` | 企画書。出発点の文書で、書き換えない |
| `CLAUDE.md` | 作業の決まり |
| `src/`・`tests/` | 製品のコードとテスト。計算は `src/engine/`、実験は `src/samples/`、解説の場面と結末の中身は `src/explain/`、見え方の値は `src/share/`、言葉は `src/text/`、画面は `src/ui/`（`model/` は、React も DOM も使わない部分） |
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは `check-screen.mjs`（並び）と `check-hand.mjs`（本物の入力と時間）。画面の見本と設計書が違う所は、設計書が正しい |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章で「Array の 4.13 のとおり」と書いた所は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 の設計と実装は 0A・0B・0C で、Phase 1 の設計は 1A・1B・1R で、実装の 1〜4 は 1C・1D・1E でレビューを受け、指摘を反映した（設計書の付録 C）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、入金と支払いの時期の数え方が、要件の言葉（当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.8）と、設計書 5.17・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れなど）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- 5.16 の 5〜8 は、これから作る。次のことは指摘しない: 共有 URL と「URL をコピー」が無いこと、使い方の案内（`?`）・README の説明と写真・ライセンスの表示が無いこと、`#` の後ろが変わったときに「眺める」を終えないこと、`package.json` の版が 0.0.0 であること、GitHub Actions が無いこと。
- Safari、読み上げソフト、本物の機械での指の操作は、公開の前に確かめる（設計書の付録 B.5〜B.8 の終わり）。確かめていないことは指摘しない。コードを読んで、誤って動くと言えることは指摘する。Firefox での確かめは、しないと決めた。
- `prototypes/` の書き方の指摘は要らない。道具の誤りで、付録 B・D に書いた結論や数値が変わるものを指摘する。
- 設計書の付録 A の試作は使い捨てで、リポジトリに無い。付録 A の数値は、製品のコードか、自分で書いた計算で確かめる。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 10 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/gap.test.ts tests/versus.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/story.test.tsx                    # 画面の部品（happy-dom）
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

画面の側は、次のように動かす。`hooks.mjs` は、拡張子の無い読み込みと TSX を、Node.js だけで読むための決まり。`stage.mjs` は、製品の画面を happy-dom の上で動かし、時計を手で進める道具。金額は、どこでも円で渡す。並びと見た目、フォーカスの本当の動きは、これでは分からない。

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

ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 試作の動かし方

次の 2 つは、読み出し専用でも動く。並び（`check-screen.mjs`、見本用の `check-layout.mjs`）と動き（`check-hand.mjs`、見本用の `check-feel.mjs`・`check-drag.mjs`）は Chrome を起動するので、道具を読んで、測り方が正しいかを見る。

```sh
node prototypes/phase1/check-compare.mjs    # 「比べる」の計算（設計書 5.3、付録 D.1）。約 4 秒
node prototypes/phase1/check-url.mjs        # 共有 URL の長さと読み書き（5.12、付録 D.2）
```

`prototypes/phase1/engine.js` は、製品の `src/engine` と `src/samples` をまとめただけのもの。「比べる」の計算の試作は `compare.js` で、`load.mjs` から読める。製品の「比べる」（`src/engine/compare.ts`）を、別に書いたものと比べるのに使える。

```sh
node --input-type=module -e '
const { engine, compare } = await import("./prototypes/phase1/load.mjs");
const [flat, growing] = engine.EXPERIMENTS.map((e) => engine.createRun(e.conditions));
console.log(compare.divergenceOf(growing, flat, "cash"), compare.matchAt(growing, 10, flat), compare.placesOf(growing).slice(0, 13));'
```

### 指摘の書き方

指摘ごとに、ID（`0A-01` のように、回の名前と通し番号）・重要度・場所（`ファイル:行`）・問題・根拠（確かめた方法と結果）・直し方の案を書いてください。重要度の高い順に並べ、最後に「確かめたが問題が無かった主な点」と、全体の判定（進んでよい、直せば進んでよい、設計からやり直す）を書いてください。

| 重要度 | 意味 |
|---|---|
| Critical | 誤った計算・状態の破壊・要件の違反になる |
| Major | 設計の穴、文書どうしの矛盾、前提の誤り、テストできない要件、誤りを見逃すテスト |
| Minor | あいまいな書き方、用語の揺れ、小さな抜け |

## Phase 1 の実装の差分の再レビュー（1F）

指摘の ID は `1F-01` からとする。対象は、1C・1D・1E の 15 件を反映した差分。

```sh
git diff b0a5836..14e7ffa -- src
git diff b0a5836..14e7ffa -- tests prototypes/phase1
git diff b0a5836..14e7ffa -- docs/architecture.md CLAUDE.md
```

15 件の指摘と裁定、反映の途中で見つけて直したものは、設計書の付録 C.7 にある。前のコードは `git show 27de55e:src/ui/model/gap.ts` のように読める。**見るのは、直しが足りているかと、直したせいで生まれた誤り**。差分に関わらない所の新しい指摘は、Critical か Major に当たるものだけを書く。

確かめてほしいこと:

1. **15 件の直し**: 1 件ずつ、C.7 に書いた直し方が、書いた場所に本当に入り、元の問題が無くなったか。元の指摘と同じ種類の誤りが、ほかの所に残っていないか。
2. **利益の「ここまで同じ」と「いまは同じ」**（1C-01、5.10、`src/explain/story.ts` の `splitAt`）: `always`・`so-far`・`now`・`more`・無しの分け方が、どの条件の組でも、起きたことだけを書いているか。「前」と「後」を入れ替えたとき、利益の分かれ目が同じ取引・同じ場所・不足の後にあるとき、始まりで分かれるとき、違う条件が 1 つのときと 2 つ以上のときも見る。反例を探す。
3. **「前」の線のつなぎ**（1C-02、5.6、`gap.ts` の `joined`）: 足した長さ 0 の段が、別の所に余計な線を出さないか。着いた所が線の終わりのとき、「先も見せる」を切ったとき、「前」が不足で止まったとき、36 か月目の終わり、小さい図も見る。
4. **帯と、縦の線と、数の字**（1C-03・04、5.6、`gap.ts` の `now` と `placed`）: 帯を左へ広げたとき、右の端・縦の線・数の字・◇・✕・丸付きの ✕ の置き場所が、互いに合うか。字を図の中へ寄せたとき、線・印・ほかの字に重なって読めなくなる所、別の値を指して見える所が無いか。数だけにした字が、何の数か分かるか。
5. **Run と Pause**（1D-01、5.4、`ControlPanel.tsx`）: 見えていた字のとおりに動かす直しで、逆の取り違え（`Run` を押したのに止まる、2 回続けて押したときに片方が消える、キーボードで押し続けたとき）が生まれていないか。不足のほか、36 か月の終わり・ページが隠れたとき・ほかの操作で止まったときも見る。
6. **借入のつまみとフォーカス**（1D-02、5.14）: `useLayoutEffect` の依存と、覚えを消す時が、どの順の操作でも合うか。つまみを作り直さない変更（額・月・伸びを動かす）で、フォーカスを奪わないか。「無し」→「あり」→「無し」、実験を選ぶ、窓からフォーカスが外れているときも見る。
7. **言葉の説明**（1E-01・06・07・08、GEN-05、5.7・5.8・5.10）: 初めて開いた画面・「足りなくなる直前へ」の直後・不足・返済の、日本語と英語で、専門の言葉の説明が、見える所にあるか。貸借対照表・式の欄・仕訳・解説の、同じ言葉の説明どうしが食い違わないか。英語の `capital (money put in)`・`Received the rest for month 1` などが、正しく、自然に読めるか。
8. **どの支払いの不足か**（1E-02、5.10・5.14、`paymentAt`・`text.at`）: 履歴・つまみの読み上げ・題・動いている間の知らせで、同じ言い方になるか。1 つの会社の中で、名前と題が、本当に重ならないか（足した元手が 2 回、不足が 2 回の月）。足した元手の題の「〜のために」が、因果として正しいか。
9. **幅の境と、狭い窓**（1E-05、5.5、`layout.css`）: 境の対に、抜けと重なりが無いか。高さの境（`22rem`・`34rem` など）と、`17rem`・`18rem`・`21rem`・`30rem`・`85rem` の境で、上書きの順が正しいか。文字を大きくしたときの、「履歴」の列と字の大きさ。この範囲の書き方を読めない古いブラウザーで、どうなるか（対象のブラウザーは、要件のとおりか）。
10. **並びの検査**（1E-03・04・05、`check-screen.mjs`）: 直した道具の求める値が、製品の計算から離れているか。題の事実（`FACTS`）・動いた額・仕訳・科目の説明・小数の幅の窓を、まだ見逃す崩れ方があれば、具体的な例で示す。`check-hand.mjs` の時間の測り方と、付録 B.5 の文が合うか。
11. **テストの強さ**: 足したテストと、求める値を変えたテストが、元の誤りを本当に見つけるか。製品の写しになっていないか。`tests/gap.test.ts` の数の字のテスト、`tests/layout.test.ts`、`tests/ui/screen.test.tsx` の時計と `Pause` を重ねるテスト・借入のテストを、とくに見る。
12. **文書**: 設計書 0.20 の 5.4〜5.10・5.14・5.15 と、コードが合うか。付録 C.7 の数値のうち、読み出し専用で確かめられるもの（12,480 か所で 0、672 組のうち 18、テストの数など）。前の版の言い方が残っていないか。要件 0.11 を変えなくてよかったか（直したことで、要件の文と食い違う所が無いか）。

添える写真は 6 枚。どれも、直した後の画面を Chrome で撮ったもの: 初めて開いた画面（日本語 1366×768、英語 768×680、英語 390×844）、同じ月の 2 回目の不足（返済。日本語 1366×768）、額の大きい「履歴」（英語 320×568）、文字 200% のすき間の図（日本語 320×568、36 か月）。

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
