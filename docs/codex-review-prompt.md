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
| 1G・1H・1I | Phase 1 の実装の 5〜7（`1752f4b..79c22f5`。設計書 0.24、要件 0.11）。公開の前の、最後のレビュー | 3 本とも「直せば進んでよい」。1G は Major 1・Minor 1、1H は Major 3・Minor 2、1I は Major 3・Minor 3。反映済み（設計書の付録 C.9） |

## 共通の指示

あなたは、簿記と会社の資金繰り・TypeScript・テストの設計に詳しい、厳格なレビュアーです。Claude Code が書いた Cash Gap Lens の要件・設計・実装を、書いた人とは独立した目で確かめてください。

Cash Gap Lens は、小さな会社の取引を 1 件ずつ進めて・戻して、黒字なのに現金が足りなくなるしくみをのぞく、ブラウザーの教材です。簿記を知らない人に見せます。Phase 0（計算）は終わりました。Phase 1（画面、v1.0.0）は、設計書 5.16 の 1〜7（骨組みとすき間の図、取引の流れと値の欄、比べると眺める、解説と 2 つの言語、共有 URL、使い方の案内と README、公開の準備）ができました。残りは、8（公開）だけです。まだ公開していません。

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
| `README.ja.md`・`README.md` | 公開するリポジトリの説明（日本語と英語）。写真は `docs/images/` |
| `src/`・`tests/` | 製品のコードとテスト。計算は `src/engine/`、実験は `src/samples/`、解説の場面と結末の中身は `src/explain/`、見え方の値と共有 URL は `src/share/`、言葉と使い方の案内は `src/text/`、画面は `src/ui/`（`model/` は、React も DOM も使わない部分） |
| `scripts/`・`.github/workflows/ci.yml` | 共有 URL の一覧を作る道具、公開するもの（`dist/`）の確かめ、確かめと公開のワークフロー |
| `prototypes/phase1/` | 使い捨ての見本（`layout.html` など）と、確かめる道具。製品を調べるのは、`check-screen.mjs`（並び）、`check-hand.mjs`（本物の入力と時間）、`check-share.mjs`（共有 URL を開く・コピーする）、`check-help.mjs`・`check-guide.mjs`（案内の並びと、10 の手順）、`check-urls.mjs`・`check-touch.mjs`・`check-targets.mjs`（公開する形での、URL の一覧、指の操作、触れる所の大きさ）。README の写真を撮るのは `photos.mjs`。画面の見本と設計書が違う所は、設計書が正しい |
| `../array-lens/docs/architecture.md` | 手本にした姉妹作の設計書。5 章で「Array の 4.13 のとおり」と書いた所は、ここを指す。Array Lens そのものはレビューしない |

食い違いは、要件 → 設計書 → 企画書の順に優先する。

Phase 0 の設計と実装は 0A・0B・0C で、Phase 1 の設計は 1A・1B・1R で、実装の 1〜4 は 1C・1D・1E・1F でレビューを受け、指摘を反映した（設計書の付録 C）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、入金と支払いの時期の数え方が、要件の言葉（当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.8）と、設計書 5.17・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
- 要件 2.2 の対象外（固定費、税、利息、在庫、手形、入金の遅れなど）は、承知のうえで省いている。省いたせいで、因果の説明が逆になる・誤解を招くものがあれば指摘する。
- 会社の数値は、どれも仮の値。実際の会社に近いかどうかは問わない。
- 5.16 の 8（公開）は、このレビューの後に行う。次のことは指摘しない: リポジトリが非公開で、GitHub で、ワークフローをまだ動かしていないこと、`package.json` の版が 0.0.0 であること（タグの直前に 1.0.0 にする）、README の「動かす」・ライセンスの表示・案内の「くわしい説明」のリンクが、まだ開けないこと。
- 共有 URL の約束（SHR-01）は、タグ v1.0.0 から始まる。それまでは、一覧（`tests/urls/v1.0.0.txt`）も URL の書き方も、直してよい。タグの後では直せなくなるものは、いま指摘する。
- 企画書（`docs/cash-gap-lens-plan.md`）は、書き換えずに、このまま公開する（オーナーの決定）。公開してはいけない中身があると考えるときだけ指摘する。書き方の指摘は要らない。
- Safari、読み上げソフト、本物のスマートフォン、本物の x64 の機械、英語を母語とする人の確認は、まだ済んでいない（設計書の付録 B.5〜B.11 の終わり）。Safari とスマートフォンは、サイトを置いてからタグを付けるまでの間に、オーナーが見る（5.16「公開の順」）。確かめていないこと自体は指摘しない。コードを読んで、誤って動くと言えることは指摘する。Firefox での確かめは、しないと決めた。
- インターネットには出られない。外部の仕様や発表（GitHub Actions の書き方、統計や制度の出典など）は、知っていることで判断し、確かめられなければ「未確認」と書く。
- `prototypes/` の書き方の指摘は要らない。道具の誤りで、付録 B・D に書いた結論や数値が変わるものを指摘する。
- 設計書の付録 A の試作は使い捨てで、リポジトリに無い。付録 A の数値は、製品のコードか、自分で書いた計算で確かめる。

### 製品のコードの動かし方

読み出し専用でも、次のコマンドは動く。テストは、全部で 860 件、15 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/url.test.ts tests/urls.test.ts tests/help.test.ts tests/readme.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/share.test.tsx tests/ui/help.test.tsx                                  # 画面の部品（happy-dom）
node scripts/check-dist.mjs dist    # 手元の dist/ は、79c22f5 を、置き場所を省いてビルドしたもの。「dist は公開できます（/）」と出る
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

1 つめは、書き直した同じ文字、2 か月目の 2 つめの「足した元手」（返済のため。番号 13）の読み出し、`007` を断る答え、一覧の行の数と違うものの数（`148 0`）を書き出す。2 つめは、不足の所、コピーした URL、進めると `#` が消えること、新しい版の URL の知らせ、案内の「動かし方」の初めを書き出す。

ファイルは書けないので、わざと誤らせたコードでテストを動かすことはできない。テストの強さは、同じ確かめを `node` で書き、誤った式を入れて比べる。

### 試作の動かし方

次の 2 つは、読み出し専用でも動く。ほかの `check-*.mjs` と `photos.mjs` は Chrome を起動し、`npx vite build` は `dist/` に書き込むので、動かせない。道具を読んで、測り方が正しいかを見る。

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

## Phase 1 の実装レビュー G（共有 URL）

指摘の ID は `1G-01` からとする。H・I とは見る範囲が違い、同時に動かしてよい。対象は `1752f4b..79c22f5` のうち、`src/share/url.ts`、`src/ui/hooks/use-share.ts`・`use-address.ts`・`use-player.ts`、`src/ui/model/player.ts`、`src/ui/panels/` の `CopyButton`・`NoticeBar`・`Header`・`Gaze`、`src/ui/App.tsx`、`scripts/write-urls.mjs`、`tests/url.test.ts`・`urls.test.ts`・`readings.ts`・`urls/v1.0.0.txt`・`player.test.ts`・`ui/share.test.tsx`、`prototypes/phase1/check-share.mjs`・`check-urls.mjs`。設計は 5.4・5.12・5.14・5.15（「共有 URL の一覧」も）、AD-03・11・19・21・22、付録 B.9・B.11、要件は SHR、STP、CMP-01、TST-05。

確かめてほしいこと:

1. **形と検査**（`url.ts`、5.12 の 6 段）: 開けるはずの文字を断る所、断るはずの文字を開く所、理由の種類が表と違う所。`decodeShare` に、数の別の書き方（`+1`・`01`・`1e2`・`-0`・全角の数字）、数の個数の違い、同じ鍵の繰り返し、抜け、余り、`%` の符号、2,000 文字の前後、`__proto__` のような鍵、範囲の端とそのすぐ外、記録の数の前後を、実際に渡して調べる。`now` と `was` の誤りが混ざったときの理由。例外を外に出す所、長く止まる所が無いか。
2. **往復**: 画面で作れるすべての状態が、URL にして開くと、同じ状態・同じ見え方になるか。画面で作れて、URL に書けないものが無いか（万円に満たない額、借入の月、「前」があって比べていない状態、`at` より先に着いた `to`、「前」だけにある分かれ目へ移った所）。開いた後に、進む・戻る・Reset・足して続ける・条件を変えるをしたとき、URL を通らずに同じ所へ来たときと、同じ結果になるか。
3. **`to` で「足したかどうか」を決めること**（AD-03）: 不足が 2 回以上ある会社、不足の記録に着いたばかり、足した後に不足へ戻った所、足した元手の記録そのもの、36 か月の終わりで、画面の言い方と押せるボタンが、書いた人の画面と同じになるか。
4. **開く・替わる・消す・コピーする**（`use-share.ts`・`use-address.ts`）: 動いている間、つまみを動かしている間、眺めている間、案内を開いている間に、`#` が替わったとき。続けて 2 回替わったとき。時計が進むのと同時に替わったとき。`#` を消す決まりが、ブラウザーの「戻る」「進む」を壊さないか。コピーが遅れて終わる・断られる・その間に状態や条件が替わる（変えて元に戻す、も）とき、違う URL が渡らないか、知らせが合わないものを指さないか。
5. **操作の区切り**（5.4 の表、`player.ts`）: 共有 URL を開く操作と、条件を変えた回数（`changes`）を足したことで、続けて変えているかの区切り、つまみの作り直し、時計に、誤りが生まれていないか。
6. **公開した後は変えられなくなる決まり**（SHR-01、AD-11・19・22）: **いまなら直せるので、特に見る**。版 1 の URL を、後の版で同じ画面に開けるか。とくに、省いた鍵の意味（いまの初めの見え方に頼っている）、値の単位と桁、数の並びの順、記録の番号の数え方、範囲や月の数を広げたとき、実験を足したり変えたりしたとき、版 1 に鍵を足したくなったとき。後の版で番号を移す手がかり（月・取引・どの支払いか）で、版 1 のすべての記録が、本当に 1 つに決まるかは、範囲の端の組で数えて確かめる。
7. **一覧とテスト**（`write-urls.mjs`・`readings.ts`・`urls.test.ts`、TST-05）: 148 行が、5.15「共有 URL の一覧」に書いたものを、本当に覆うか。覆っていない、後で壊れやすい所。書く側と読む側を同じように変えたとき、エンジンの順や金額を変えたとき、気づけるか。読み出しに足りない値。`check-urls.mjs` が、製品と同じ関数で求めた値と比べているだけになっていないか。
8. **知らせ、読み上げ、フォーカス**（5.14）: 開けない理由の文が、日本語と英語で、起きたことと、次にできることを正しく伝えるか。コピーした・できなかったの知らせ、閉じた後のフォーカスの行き先、狭い窓で印だけになるボタンの名前。

添える写真は 2 枚: 開けない URL で開いた画面（日本語 1366×768）、コピーを断られたときの欄（英語 390×844）。最後に、この URL の書き方のまま公開してよいかを判定する。

## Phase 1 の実装レビュー H（使い方の案内・README・ライセンスの表示）

指摘の ID は `1H-01` からとする。G・I とは見る範囲が違い、同時に動かしてよい。対象は `1752f4b..79c22f5` のうち、`src/text/help.ts`・`help-ja.ts`・`help-en.ts` と、`ja.ts`・`en.ts` に足した文、`src/ui/panels/HelpButton.tsx`・`HelpDialog.tsx`、`README.ja.md`・`README.md`、`docs/images/`、`vite.config.ts` のライセンスの表示、`tests/help.test.ts`・`readme.test.ts`・`ui/help.test.tsx`、`prototypes/phase1/check-help.mjs`・`check-guide.mjs`・`photos.mjs`。設計は 5.13・5.14・5.15、付録 B.10、要件は 0.1・2.2・4 章、GEN、HLP、EXP-01、UI-06・12、REL-02・03。

確かめてほしいこと:

1. **案内の手順**（5.13）: 書いたとおりに操作して、書いたとおりになるか。`stage.mjs` で、10 の手順をはじめから終わりまで、2 つの言語で動かす。別の実験、比べていない、取引の流れ、単位「1 か月」、共有 URL で開いた所、不足を足した後から始めても、同じになるか。前の手順の状態を引きずって、結果が変わる手順が無いか。書いた数は、1 つずつ、画面かエンジンの値と比べる。
2. **会計の説明**: 利益を数える時、売掛金・買掛金・前受金・借入金・資本金、借方と貸方、3 つの表、「元手 ＋ 利益の累計」と現金の差、0 より下の意味、伸びの上限の説明が、簿記として正しいか。因果が逆、言い過ぎ、条件の抜け。**どの条件でも成り立つように書いた文に、成り立たない条件が無いか**を、範囲の端の組（`ENDS`）で反例を探す。
3. **省いたものと、仮の決まり**（HLP-02、2.2、BIZ-01〜06）: 「この計算について」に、すべて書いてあるか。書いてあることが、コードの決まりと合うか。省いたせいで誤解を招くことを、読む人に伝えているか。
4. **勧めない・言い切らない**（CLAUDE.md の「題材」、EXP-01、REL-02）: 経営や融資の助言に読める文、支払いを遅らせることや借りることを勧める文、「倒産」と言い切る文、統計や制度を出典なしに書いた文が無いか。取引先にしわ寄せがいくことを、正しく書いているか。
5. **言葉**: 簿記を知らない人が読んで分かるか。使っているのに説明の無い言葉。画面の文（`ja.ts`・`en.ts`・`story-*.ts`）と、同じ物を違う名前で呼んでいないか。2 つの言語で、意味と数が同じか。英語の勘定科目と言い回しが、教科書の言い方として正しく、自然か。
6. **ダイアログ**（HLP-01・03、5.14）: 開く・閉じる・タブの移り方・フォーカスの戻り・後ろの操作・送った位置。キーボードだけ、指、読み上げで困る所。開いている間に、時計が進んだとき、言語や URL が替わったとき。
7. **README**: 書いてある機能・手順・コマンド・コードの例・数が、本当に合うか。コードの例は実行する。写真の説明が、写真と合うか（写真を開いて見る）。書いていない大事な制限。2 つの言語の README で、書いてあることが違わないか。
8. **ライセンスの表示**（REL-03）: 公開する物に入る部品のすべてに、表示があるか。手元の `dist/`（`license.txt`・`third-party-licenses.md`・`tailwindcss-license.txt` と、JavaScript・CSS）と、`vite.config.ts`、`node_modules/` のライセンスの文を読んで確かめる。Array Lens から写したものの扱い。
9. **テストの強さ**: 案内と README の数・名前・手順・その順を変えたとき、本当に落ちるか。確かめていない数や文が、すり抜ける書き方が残っていないか。

添える写真は 6 枚: README の写真 4 枚（`docs/images/` の `short-ja`・`short-en`・`compare-ja`・`compare-en`）、案内の「はじめに」（日本語 1366×768、英語 390×844）。最後に、公開してよいかを判定する。

## Phase 1 の実装レビュー I（公開のしくみ・測る道具・要件の全体・文書）

指摘の ID は `1I-01` からとする。G・H とは見る範囲が違い、同時に動かしてよい。対象は `1752f4b..79c22f5` のうち、`.github/workflows/ci.yml`、`scripts/check-dist.mjs`、`vite.config.ts`、`src/ui/layout.css`、`tests/publish.test.ts`・`boundaries.test.ts`、`prototypes/phase1/` の `check-screen.mjs`・`check-hand.mjs`・`check-touch.mjs`・`check-targets.mjs`・`check-help.mjs`・`serve-site.mjs`、文書のすべて。**5 と 6 は、差分に限らず、リポジトリの全体を見る**。設計は 5.2・5.5・5.14〜5.17、付録 B.9〜B.11、要件はすべて。

確かめてほしいこと:

1. **公開のしくみ**（`ci.yml`、5.16「公開のしくみ」）: 出してはいけないとき（pull request、ほかのブランチ、名前の似たブランチ、非公開のリポジトリ、確かめのどれかが落ちた・飛ばされたとき、古いコミット、やり直し）に、出ないか。出すべきときに、出るか。3 つに分けたテストの抜け。権限が、要るより広くないか。同時に走ったときの順と、待っているものの扱い。非公開から公開に替えた後の、初めの 1 回が、5.16「公開の順」のとおりにいくか。`queue: max` は、actionlint 1.7.12 が知らない書き方だが、姉妹作の Array Lens では、GitHub が誤りなく受け付けた。
2. **`dist/` の確かめ**（`check-dist.mjs`）: `/cash-gap-lens/` の下で開けない・動かない `dist/` を、通してしまう所。正しい `dist/` を断る所（部品の版が少し上がったときも）。外への通信（CDN・フォント・計測）を、うっかり足したときに見逃す書き方。わざと隠したものを見つけないことは、承知している。`tests/publish.test.ts` は動かせないので、読んで、確かめの中の式は `node -e` で試す。
3. **触れる所の大きさと、狭い窓**（UI-01・12・13、`layout.css`）: 指の機械の決まりの条件が、要件の「指で使う機械の、狭い窓と低い窓」に合うか。Tailwind の層と詳しさ（specificity）で、負ける所が無いか。大きくしたことで、題名の段、解説、欄の並びが崩れる所。共有 URL の知らせ・`?`・案内を足したことで、UI-01 の約束が崩れる所。
4. **測る道具**: 付録 B.9〜B.11 に「0 件」「すべて」と書いた結論を、道具が本当に確かめているか。何も見ていないのに合格と出る所、見ていない場面、測る前と後で条件が違う所を、具体的な例で示す。描き替えの時間の書き方が、測ったものと合うか。
5. **要件の全体**: 要件書の要件を、はじめから終わりまで 1 つずつ（Phase 0 のものも）、満たしているか、確かめるテストか記録があるかを調べ、**満たしていないもの・確かめるものが無いもの・「まだ」のまま忘れられているもの**を挙げる。全部を調べたことが分かるように、調べた ID を、まとまりごとに終わりに並べる。公開の前の最後のレビューなので、範囲を差分に限らない。
6. **公開してよいか**: ファイルと git の履歴に、出してはいけないもの（鍵、手元の場所、他人の文やコード、出典の無い統計）が無いか。`index.html` の題名と説明、`package.json`、`LICENSE`。企画書の数字を元の発表で確かめた記録（付録 B.11 の表）の書き方に、無理が無いか。実在の会社や製品について、公開すると困る書き方が無いか。
7. **文書**: 要件・設計書・`CLAUDE.md`・README の食い違い。版・変更履歴・章の番号・参照。Array Lens の設計書を指す所（「Array の 4.13 のとおり」など）が、本当に、この製品の動きと合うか。付録 B.9〜B.11 の数のうち、読み出し専用で確かめられるもの（テストの数、一覧の行の数、大きさ、履歴の数など）。
8. **公開の順**（5.16、付録 B.11「公開の後に、オーナーが見る所」）: この順で行ったとき、戻せなくなる所、抜けている確かめ、順が逆の所が無いか。サイトを置いてからタグを付けるまでの間に、誤りが見つかったときの直し方が、書いた決まり（一覧を作り直してよいのはタグまで）と合うか。

添える写真は 3 枚: 「伸びる会社」の不足の所を、指で使う機械の狭い窓（日本語 844×390、390×844）と、横に並ぶ窓のいちばん小さいもの（英語 768×680）で開いた画面。最後に、公開（5.16 の 8）に進んでよいかを判定する。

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
