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

Phase 0 の設計と実装は 0A・0B・0C で、Phase 1 の設計は 1A・1B・1R でレビューを受け、指摘を反映した（設計書の付録 C）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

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

## Phase 1 の実装レビュー C（図・値・「比べる」と、解説の中身）

指摘の ID は `1C-01` からとする。対象は `3f394cb..27de55e` のうち、次の所。**画面に出る数・線・印・文の中身が、計算と要件に合うか**を見る。操作と React の部品は 1D、文の言い回しと並びは 1E で見る。

| 見る所 | 設計 |
|---|---|
| `src/engine/compare.ts`、`src/engine/session.ts` の足した分 | 5.3 |
| `src/ui/model/gap.ts`・`scale.ts`、`src/ui/panels/GapChart.tsx`・`Fills.tsx`、`src/ui/theme.css` | 5.6 |
| `src/ui/model/flow.ts`、`src/ui/panels/FlowChart.tsx` | 5.7 |
| `src/explain/outcome.ts`、`src/ui/model/equation.ts`、`OutcomeLine.tsx`・`EquationPanel.tsx`・`StatementsTab.tsx`・`HistoryTab.tsx`・`LimitTab.tsx` | 5.8 |
| `src/explain/differences.ts`、`src/ui/model/versus.ts`、`VersusTab.tsx`、`FigurePanel.tsx` の説明 | 5.9 |
| `src/explain/story.ts`、`src/text/story.ts` | 5.10 |
| `src/ui/model/gaze.ts` | 5.11 |

確かめてほしいこと:

1. **すき間の図**（UI-02・05・08、AD-15〜17）: 塗りの高さと底、線、帯、範囲、縦軸、「先も見せる」、いまより先の薄さが、どの条件の、どの記録・どの範囲でも、残高から求めたものと合うか。0 より下の塗り、当月末の入金（すき間がマイナスになる条件）、前金、借入、元手 0、足した元手の後、36 か月目の終わりも見る。
2. **印と字**（5.6）: 不足の ✕ と棒、丸付きの ✕、◇、▲、「前: ここで不足」が、出るべきときにだけ、正しい所に出るか。ずらした印や字が、別の月・別の額を指して見えることが無いか。省いた字は、ほかの所で読めるか。字の幅の見積もり（`widthOf`）が、英語の長い言葉でも足りるか。
3. **取引の流れ**（5.7）: 帯の始まりと終わりの月、済んだ印、額（前金を除いた残り、累計でなく 1 件の額か）、行の並びと省き方。不足で止まっている支払い、足した後、入金と納品が同じ月の条件も見る。
4. **表・式の欄・履歴・結末**（UI-01・09、DEF-03・04、ACC-02）: 3 つの表の「この月」と「累計」、動いた額、「前」の額、足した元手の内訳、上限の 3 つの書き方、要る初めの元手が、記録と合うか。「足りる」「足りない」の言い方が、36 か月の中で調べた結果だと分かるか。
5. **「比べる」**（CMP-01〜06）: そろえる記録、差、最少の現金、止まった知らせ、違う条件、分かれ目が、図・式の欄・値の欄・解説で同じか。比べていないときに、「前」の数や印が、どこかに漏れていないか。
6. **解説の場面と値**（UI-03・04、EXP-01、STP-04）: 10 の場面のすべてで、書いた額・月・早さが正しいか。`later`（払うほうが何か月早い）、`waiting`（待ってもらっている額と、すき間が小さい・現金が多いの書き分け）、`rest`、`unpaid`、月の合計を、入金 3 通り × 支払い 2 通り × 前金の有り無し × 借入の有り無しで、自分で書いた計算と比べる。
7. **分かれ目の段落**（CMP-04・06、5.10、付録 D.1）: 4 つの形と、「ずっと同じ」「ここまで同じ」「利益は多いのに、払う額も多いので」の条件が、どの条件の組でも、起きたことだけを書いているか。反例を探す。「前」と「後」が逆の向き（「後」の利益が少ない、「後」のほうが早く払う）も見る。「決められない」の出し方が、要件（CMP-06）と合うか。
8. **因果の説明**: 数が合っていても、簿記を知らない人に、誤った理解を与える図・文・並べ方が無いか。とくに、すき間が「悪いもの」や「なくなったお金」に見えないか、支払いを遅らせることが得に見えないか、足した元手の後の姿が「うまくいった」ように見えないか。
9. **眺める**（UI-07・11）: 7 つの実験の範囲・止まる所と、1 行の文（日本語と英語。`gaze.looks`）が、計算の結果と合うか。
10. **テストの強さ**: `tests/gap.test.ts`・`flow.test.ts`・`compare.test.ts`・`versus.test.ts`・`outcome.test.ts`・`story.test.ts` が、求める値を、製品と同じ式から作っていないか。誤った式を通してしまう所があれば、具体的な誤りの例で示す。

## Phase 1 の実装レビュー D（再生・操作・眺める・言語の状態と、React の部品）

指摘の ID は `1D-01` からとする。対象は `3f394cb..27de55e` のうち、次の所。**どの順に、何を重ねて操作しても、状態が 1 つに決まり、画面と合うか**を見る。図と文の中身は 1C、言い回しと並びは 1E で見る。

| 見る所 | 設計 |
|---|---|
| `src/ui/model/player.ts`、`src/engine/session.ts` | 3.6・5.3・5.4 |
| `src/ui/App.tsx`・`main.tsx`、`src/ui/hooks/` | 5.4・5.10・5.11 |
| `src/ui/model/gaze.ts`、`src/ui/panels/Gaze.tsx` | 5.11 |
| `src/ui/panels/` のほか（`Button.tsx`・`Slider.tsx`・`Conditions.tsx`・`ControlPanel.tsx`・`StoryPanel.tsx`・`HistoryTab.tsx`・`VersusTab.tsx`・`FigurePanel.tsx`） | 5.4・5.5・5.14 |

確かめてほしいこと:

1. **操作の表**（5.4）: 表の 4 つの列（状態、その後の動き、区切るか）を、`player.ts` のすべての操作で確かめる。でたらめな順の操作を、設計の文から自分で書いたモデルと比べるのがよい。どの順でも、条件が範囲の中で、現金がマイナスにならず、`before` が 1 つに決まるか。
2. **続けて変えているかの区切り**（STP-05、AD-18）: 区切るべき操作で必ず区切れ、区切らない操作（同じ値、いまいる履歴の行、押せないもの、見え方、速さ、単位、言語、「眺める」の出入り、`Pause`）では区切れないか。
3. **借入の月**（DEF-01、CMP-06、5.4）: 選んだ月を覚える決まりが、額・借りる月・返す月・無し／ありの、どの順でも文のとおりか。
4. **不足と、足した後**（STP-04・06、BIZ-06、UI-10）: 初めて着いた不足と、戻ってきた不足の区別が、`Run`・`Step`（1 件・1 か月）・履歴・`Step Back`・納品へ戻るボタンの、どの道でも同じか。`Run` が、足した後の不足と、36 か月の終わりで止まるか。二重に足せないか。
5. **時計**（UI-10）: 速さ・単位を動いている間に替えたとき、止まる直前に押したとき、ページが隠れたとき、`StrictMode` で 2 回動くときに、進む回数と間合いが正しいか。消した部品の時計や受け手が残らないか。操作の関数が、2 回呼ばれても同じ結果になるか。
6. **つまみの作り直しとフォーカス**（AD-21、5.14）: `openings` で作り直すのが、要る所で必ず起き、要らない所で起きないか。押すと消えるボタン（足して続ける、納品へ、「比べる」を入れる）の後、借入のつまみが消えた後、「眺める」を終えた後に、フォーカスが、思わぬ所（ページの頭など）へ行かないか。マウスで押したときに、フォーカスを奪わないか。
7. **眺める**（UI-07・11、5.11）: 開く・閉じるの道（ボタン、Esc、「戻る」、初めの指）、ページが隠れたとき、速さ、「戻る」の出し入れ、画面を消さない決まりの有り無し。終えたときに、入る前の状態と見え方に、完全に戻るか。
8. **言語**（UI-06、5.10）: 覚え方（使えない `localStorage`、知らない値、選ぶまで書かない）、`<html lang>`、替えたときに、再生・位置・続けている変更・開いている「眺める」・欄の送りが変わらないか。
9. **押せないボタン**（5.4）: すべてのわけが、正しいときに出るか。`aria-disabled` のボタンが、押しても何もしないか。
10. **React の使い方**: 依存の一覧の抜け、`key` の重なり（解説の段落は、文そのものを `key` にしている）、描いている途中の書き換え、後片付けの抜け。伸びの上限（51 通り）を計算し直す回数が、要るときだけか。
11. **テストの強さ**: `tests/player.test.ts`・`session.test.ts` と `tests/ui/` が、設計の文から離れた、製品の写しになっていないか。`fireEvent` と happy-dom では分からないのに、確かめたことにしている所が無いか。`check-hand.mjs` は、付録 B.5〜B.8 に書いた結論を言えるか。

## Phase 1 の実装レビュー E（文と 2 つの言語・画面の並び・読み上げ・境界・テスト・文書）

指摘の ID は `1E-01` からとする。対象は `3f394cb..27de55e` のうち、次の所。**簿記を知らない人が、日本語でも英語でも、同じことを正しく読み取れるか**と、文書とテストが、作ったものと合うかを見る。

| 見る所 | 設計 |
|---|---|
| `src/text/`（`ja.ts`・`en.ts`・`story-ja.ts`・`story-en.ts`・`format.ts`・`index.ts`） | 5.10 |
| `src/ui/layout.css`・`theme.css`、`src/ui/panels/` の並びと読み上げの名前、`index.html` | 5.5・5.14 |
| `package.json`・`tsconfig.json`（`src/ui/`・`tests/` の中のものも）・`vite.config.ts`・`vitest.config.ts`・`.oxlintrc.json`、`tests/boundaries.test.ts` | 1 章・5.2 |
| `tests/` の全体、`prototypes/phase1/check-screen.mjs` | 5.15 |
| `docs/architecture.md` の 5 章と付録 B.5〜B.8、`CLAUDE.md` | — |

確かめてほしいこと:

1. **日本語の文**（GEN-02・04・05、BIZ-07、EXP-01、UI-03・04）: 専門の言葉に、初めて出る所で説明があるか。1 か所で「元手」「初めの元手」「資本金」、「すき間」、「代金」「売上」、「払う」「返す」を使い分けられているか。良し悪しや、勧める言い方、倒産の言い切り、「必ず」のような言い過ぎが無いか。解説・図の説明・「比べる」の欄・「眺める」・押せないわけ・読み上げの名前を、すべて読む。
2. **英語の文**（UI-06）: 日本語と同じ事実を書いているか。会計の言葉（accounts receivable、unearned revenue、loans payable、cost of goods sold など）の使い方、`deposit`・`capital`・`short`・`gap`・`profit` の言い方が、会計を知らない人に誤解を与えないか。文法、数と単複、`month` の前置詞、大文字と小文字、日本語のままの記号。英語だけ・日本語だけにある事実が無いか。英語の解説の文には単位を書かず、「Profit／Cash」の行の端に 1 回だけ書いている。それで足りるか。
3. **単位と数**（UI-06）: 結末の 1 行・図・式の欄・値の欄の 4 つのタブのすべてに、どちらの言語でも単位があるか。円と万円を取り違える所が無いか。
4. **画面の並び**（UI-01、5.5）: `layout.css` と設計の約束が合うか。どの窓の幅・高さ・言語・文字の大きさでも、メディアの条件の間に、決まりの無い幅が残っていないか。添えた写真も見る。
5. **並びの検査**（`check-screen.mjs`、付録 B.8）: 付録 B.5〜B.8 に書いた結論を言えるか。求める値を、製品の計算から作っていないか。例外にして見逃している所、窓と場面の組で抜けている所があれば、具体的な崩れの例で示す。
6. **読み上げとキーボード**（5.14）: 名前・役割・状態が、見えているものと合うか。`role="status"` の知らせ、図の名前、表の見出し、`aria-pressed`、`lang`。言語を替えた後に、前の言語の名前が残らないか。Tab の順と、キーボードだけで届かない操作が無いか。
7. **境界と部品**（ENG-01、1 章、GEN-03）: 依存の向き、`engine` が純粋か、合意済みの部品だけか、ほかのサイトと通信しないか。`boundaries.test.ts` が見落とす書き方が無いか。
8. **要件とテスト**（5.15）: 5.16 の 1〜4 に関わる要件（UI-01〜11、CMP-01〜06、STP-01〜07、DEF-03・04、EXP-01〜03、BIZ-06・07、GEN-02・04・05）の 1 つずつに、確かめるテストか検査があるか。名前だけで、中身の無いテストが無いか。
9. **文書**: 設計書 0.19 の 5.2〜5.11・5.14 と、コードが食い違う所。付録 B.5〜B.8 の数値のうち、読み出し専用で確かめられるもの（テストの数、行の数え方、場面の数）。要件 0.11 と、できたものが合わない所。`CLAUDE.md` の決まりに反する所。

添える写真は 8 枚。どれも、製品の画面を Chrome で撮ったもの: 不足の場面（日本語 1366×768・390×844、英語 1366×768・768×680・390×844）、「支払いを遅らせる」と「比べる」の欄（英語 1366×900）、取引の流れと履歴（日本語 1280×600）、眺める（英語 1366×768）。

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
