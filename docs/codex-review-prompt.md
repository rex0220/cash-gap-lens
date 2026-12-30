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
| 1J | 1G・1H・1I を反映した差分（`4945ff1..3bf4ab2`。設計書 0.25、要件 0.12）。公開の直前 | 直せば進んでよい。Major 3・Minor 3。反映済み（付録 C.10） |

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

Phase 0 の設計と実装は 0A・0B・0C で、Phase 1 の設計は 1A・1B・1R で、実装の 1〜4 は 1C・1D・1E・1F で、5〜7 は 1G・1H・1I でレビューを受け、指摘を反映した（設計書の付録 C）。文書どうしが合うかだけでなく、**要件と設計そのものの誤り**も探してください。

### 必ず見る 4 点

1. **帳簿**。どの取引の後でも、貸借と、「現金 ＝ 元手 ＋ 利益の累計 − 売掛金 ＋ 買掛金 ＋ 前受金 ＋ 借入金」（ACC-02）が合うか。仕訳を通さずに、現金や利益が変わる道が無いか。
2. **順番と時期**。1 か月の取引の順（BIZ-01）、入金と支払いの時期の数え方が、要件の言葉（当月末・翌月末・翌々月末）と合うか。1 か月ずれていないか。
3. **金額**。円の整数か。端数、マイナスの現金、`NaN`、`-0` が出る条件が無いか。
4. **因果の説明**。数値が合っていても、簿記を知らない人に誤った理解を与える決まりや言葉が無いか。たとえば、省いたもののせいで、因果が逆に見えること。

### 前提

- 要件の付録 A（A.1〜A.9）と、設計書 5.17・付録 C の裁定は、オーナーが合意した点。別の案の提案は要らない。ただし、理由に書いた事実や計算が誤っていれば指摘する。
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

読み出し専用でも、次のコマンドは動く。テストは、全部で 878 件、15 秒ほど（読み出し専用の囲いの中や、いくつかのレビューを同時に動かすときは、その 2〜4 倍）。要るファイルだけを名指しする。`tests/publish.test.ts` だけは、一時フォルダーを作るので、読み出し専用では動かない（書ける所では通る）。

```sh
npx tsc --noEmit && npx tsc --noEmit -p src/ui && npx tsc --noEmit -p tests && npx oxlint
npx vitest run --configLoader native --project node tests/url.test.ts tests/urls.test.ts tests/help.test.ts tests/readme.test.ts   # 画面の無いもの
npx vitest run --configLoader native --project dom tests/ui/share.test.tsx tests/ui/help.test.tsx                                  # 画面の部品（happy-dom）
node scripts/check-dist.mjs dist    # 手元の dist/ は、3bf4ab2 を、置き場所を省いてビルドしたもの。「dist は公開できます（/）」と出る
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

## Phase 1 の実装の差分の再レビュー（1J）

指摘の ID は `1J-01` からとする。対象は、1G・1H・1I の 13 件を反映した差分。これが終わると、公開（5.16 の 8）に進む。

```sh
git diff 4945ff1..3bf4ab2 -- src README.md README.ja.md scripts
git diff 4945ff1..3bf4ab2 -- tests prototypes/phase1 ':!tests/urls'
git diff 4945ff1..3bf4ab2 -- docs CLAUDE.md
```

13 件の指摘と裁定、反映の途中で直した事実は、設計書の付録 C.9 にある。前のファイルは `git show 4945ff1:src/text/help-ja.ts` のように読める。**見るのは、直しが足りているかと、直したせいで生まれた誤り**。差分に関わらない所の新しい指摘は、Critical か Major に当たるものだけを書く。

確かめてほしいこと:

1. **13 件の直し**: 1 件ずつ、C.9 に書いた直し方が、書いた場所に本当に入り、元の問題が無くなったか。同じ種類の誤りが、ほかの所（解説の文、結末の文、英語、README のほかの段落、設計書）に残っていないか。1G-02 は不採用なので、5.12 に書いた理由が正しいかを見る。
2. **共有 URL の一覧**（1G-01、5.15、`write-urls.mjs`・`urls.test.ts`）: 167 行で、後の版で壊れやすい所を覆うか。1 か月の順の、隣どうしでない入れ替えや、取引を足す・抜く変更、入金と支払いの時期の数え方、前金と残りの丸め、伸びの当て方が変わったとき、気づけるか。タグの後は直せないので、足りない行は、いま指摘する。
3. **利益とすき間の言い方**（1H-01・02、5.7・5.13、README、`help-ja.ts`・`help-en.ts`）: 「代金が入るのが遅いほど、すき間は大きくなる。原価を払うのが遅いほど、取引先に待ってもらう分だけ、小さくなる」が、前金・借入・足した元手・途中の月の途中の記録・伸び 0 も含めて、読む人を誤らせないか。成り立たない条件を、範囲の端の組（`ENDS`）で探す。英語は、意味が日本語と同じで、自然か。「売上 130 から原価 104 を引いた 26 を利益に」の手順 4 と、その後の説明（代金の 130、足りない 12）が、つながって読めるか。
4. **案内の手順**（1H-04、5.13）: 「題名の右の欄で」「同じ欄で」が、どの窓でも、何を指すか分かるか。`stage.mjs` で、10 の手順をはじめから終わりまで、2 つの言語で動かす。読み上げで使う人（欄の名前は「実験」）に、伝わらなくなっていないか。
5. **README と案内のテスト**（1H-03、`readme.test.ts`・`help.test.ts`・`ui/help.test.tsx`）: 行ごと・写真ごとの比べ方で、まだすり抜ける誤り（数の無い文の入れ替え、`rest` に入る段落どうしの取り違え、写真のファイルの取り違えなど）を、具体的な例で示す。確かめの式が、製品の文の写しになっていないか。
6. **`dist/` の確かめ**（1I-01、5.16、`check-dist.mjs` の `LOADS`・`URLS`）: 別のファイルを読む書き方で、まだ通るもの。いまの正しい `dist/` や、部品の版が少し上がった `dist/` を、断ってしまう書き方（文の中の import、縮めたコード、正規表現の後戻りで長く止まる入力）。`node -e` で式だけを試せる。
7. **重なった ◇**（1I-03、P26、UI-13、5.6・5.15）: 例外の書き方が、要件として確かめられる形か。下になるのがいつも利益の ◇ で、「比べる」の欄のボタンから必ず移れるか（欄のボタンが出ない・押せない場面で、◇ だけが重なることが無いか）。キーボードと読み上げでは、どちらへも行けるか。
8. **知らせが出ている間の高さ**（1I-02、5.14、`layout.css`）: 5.14 に書いた決まりと、CSS の動きが合うか。UI-01・UI-09 と食い違わないか。`check-screen.mjs` の比べ方（いちばん低い約束の窓で、知らせを隠して測った高さとの比べ）が、決まりを本当に確かめているか。
9. **道具**（1I-03・06、5.15）: `check-screen.mjs`・`check-targets.mjs`・`check-touch.mjs`・`check-help.mjs`・`check-guide.mjs`・`check-share.mjs`・`check-hand.mjs` の、終わりの番号と、見るはずの数の決め方。数が合っていても見ていないもの、問題があっても 0 で終わる道が残っていないか。付録 C.9 の「反映後の確かめ」に書いた結論を、道具が本当に確かめているか。
10. **公開の順**（1I-04、5.16「公開の順」、付録 B.11 の終わり）: 7 つの段の順で行ったとき、確かめていないコミットにタグが付く所、戻せなくなる所、サイトが古いまま・誤ったままになる所が無いか。`ci.yml` の動きと合うか。
11. **時間の測り方**（1I-05、付録 B.5）: 書いた説明が、`check-hand.mjs` の `TIME` と合うか。前の版の道具で測った付録 B.5〜B.8 の値にも、同じ説明が当てはまるか（前の道具は `git show 4c39f3d:prototypes/phase1/check-hand.mjs` で読める）。
12. **文書**: 要件 0.12・設計書 0.25・`CLAUDE.md` の版・参照・変更履歴。付録 C.9 の数のうち、読み出し専用で確かめられるもの（21,737 か所、224 組のうち 204、167 行、入れ替えで違う行が 14〜69、テストの数、22 の場面と 14,212 など）。

添える写真は 3 枚。どれも、直した後の画面を Chrome で撮ったもの: 重なった ◇ と「比べる」の欄（日本語 1366×768、36 か月）、開けない URL の知らせが出ている画面（日本語 1366×768）、案内の「はじめに」（英語 390×844）。最後に、公開（5.16 の 8）に進んでよいかを判定する。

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
