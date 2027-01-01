// 指で使う機械として画面を開き、触れる所が、どれも縦横 24 ピクセル以上で、実際に触れて当たる幅と高さも 24 ピクセル以上あるかを調べる（UI-13、設計書 5.14・5.15、付録 B.11・C.13・C.14）。当たる幅と高さは、縦横 3 本ずつの線の上で、真ん中から外へ 1 ピクセルずつ、当たらなくなる所まで進み、その境を半分ずつ絞って測る（1/64 ピクセルまで。2F-02）。その間に、ほかのサイトと通信しないことも見る（GEN-03）。Array Lens の同じ名前の道具から写して直した
// 使い方: 公開する形で配り（serve-site.mjs）、 node prototypes/phase1/check-targets.mjs [何組目] [組の数]
// 見るもの: 2 つの言語、不足の所の 2 つの図、値の欄の 4 つ、URL が読めないときの知らせ、伏せている間の値の欄の 4 つ（「結末を見る」）、手でコピーする欄、眺める画面、案内のすべての見出し
// 道具そのものを確かめるには、BREAK に CSS を書く。例: '[role=group]>button{line-height:.8rem!important}'、下の端の 0.2 ピクセルだけを切る 'button{clip-path:inset(0 0 .2px 0)}'、四隅を切る 'button{clip-path:polygon(30% 0,70% 0,70% 30%,100% 30%,100% 70%,70% 70%,70% 100%,30% 100%,30% 70%,0 70%,0 30%,30% 30%)}'
import { launch } from './chrome.mjs';
const SITE = process.env.SITE ?? 'http://127.0.0.1:4532/cash-gap-lens/', LEAST = 24;
const PHONES = [[430, 932], [390, 844], [844, 390], [360, 740], [740, 360], [320, 568], [568, 320], [767, 700], [1024, 543]];
// 不足の所（足して続ける、納品へ戻るボタン、◇）、比べている、借入がある。伸びる会社に、足した後に戻ってきた所と、2 か月目に借りて 35 か月目に返す会社
const SHORT = 'v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10', LOAN = 'v=1&now=0.100.7.95.2.1.50.300.2.35&was=200.100.30.80.2.0.0&cmp=1&at=60';
// 「開発が長い会社」の不足の所と、開発 6 か月で注文が 7 件並ぶ不足の所（v1.1.0）
const LONG = 'v=2&now=200.100.0.80.2.0.0.4&was=200.100.0.80.2.0.0.1&cmp=1&at=17', SEVEN = 'v=2&now=200.100.43.91.2.0.0.6&was=200.100.0.80.2.0.0.1&cmp=1&at=64', PLACES = [SHORT, LOAN, LONG, SEVEN];
process.env.TOUCH = '1'; const page = await launch(); let total = 0, bad = 0, hidden = 0;
const probe = (language) => `(async () => {
  const all = (s, from = document) => [...from.querySelectorAll(s)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0), rest = () => new Promise((ok) => setTimeout(ok, 40)), small = {}, scenes = []; let count = 0, covered = 0, moves = 0;
  if (!matchMedia('(pointer: coarse)').matches) return { count: 0, covered: 0, moves: 0, small: { '指で使う機械として開けていない': '' }, scenes };
  const look = (scene) => { scenes.push(scene.split(' ')[0]); for (const e of all('button, select, input, a, [role=tab]', document.querySelector('dialog[open]') ?? document)) {
    const { width, height } = e.getBoundingClientRect(), name = (e.closest('label')?.firstElementChild ?? e).textContent.slice(0, 24) + ' ' + (e.dataset.part ?? e.dataset.knob ?? e.className.slice(0, 20)); count += 1;
    // 「結末を見る」は、広い窓では、見た目を行の高さに収め、触れる所だけを上下に広げてある（設計書 7.3）。箱の高さは見ず、下の、実際に当たる高さで決める
    const isWidened = e.matches('.reveal') && getComputedStyle(e, '::after').position === 'absolute';
    if (width < ${LEAST} - 0.01 || (height < ${LEAST} - 0.01 && !isWidened)) small['小さい: ' + name + ' ' + width.toFixed(1) + '×' + height.toFixed(1)] ??= scene;
    // 大きさが足りても、ほかのものが上にあれば、触れない。重なった ◇ だけは、「比べる」の欄のボタンから移れればよい（UI-13、P26）
    e.scrollIntoView({ block: 'center', inline: 'center' }); const b = e.getBoundingClientRect(), [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    // Chrome は端数の位置を整数に丸めて当たりを決めるので、押せる範囲が、箱より 1 ピクセルまでずれる（付録 B.18）。決まった点に当たるかではなく、続けて当たる長さを測る。片側に寄っていても、両側の合計で決める（もう片側は、合計が足りるまで進めばよい）
    const at = (dx, dy) => document.elementFromPoint(x + dx, y + dy), own = (on) => on !== null && (e.contains(on) || (e.closest('label')?.contains(on) ?? false)), over = [];
    if (!own(at(0, 0))) over.push(['真ん中', 0, at(0, 0)]);
    else for (const aside of [0, -8, 8]) for (const [way, go] of [['縦', (far) => at(aside, far)], ['横', (far) => at(far, aside)]]) {
      const reach = (side, need) => { let far = 0; while (far < need) { let out = far + 1, on = go(side * out); if (own(on)) { far = out; continue; } for (let i = 0; i < 6; i += 1) { const half = (far + out) / 2, there = go(side * half); if (own(there)) far = half; else [out, on] = [half, there]; } return [far, on]; } return [far, null]; };
      const first = reach(-1, ${LEAST}), ends = [first, reach(1, ${LEAST} - first[0])], long = ends[0][0] + ends[1][0];
      // 両側とも、本当の端より 1/64 ピクセルまで短く測れる。箱の中で止まった側があれば、それを、覆っているものとして示す
      if (long < ${LEAST} - 2 / 64) { const half = (way === '縦' ? b.height : b.width) / 2, near = ends.filter(([far]) => far < half - 0.5); for (const [, on] of near.length > 0 ? near : ends) over.push([way + (aside === 0 ? '' : '（' + aside + ' ずらした線）'), long, on]); } }
    if (over.length === 0) continue;
    if (e.dataset.part === 'split' && over.every(([, , on]) => on?.dataset?.part === 'split')) { covered += 1; continue; }
    small['当たる幅か高さが足りない: ' + name + ' → ' + over.map(([way, long, on]) => way + ' ' + long.toFixed(2) + ' ' + (on?.dataset?.part ?? on?.className?.baseVal ?? on?.className ?? '無い').toString().slice(0, 24)).join('、')] ??= scene; } };
  // 替えるボタンを押した後に、本当に替わったか。選ばれている印と、中身が前のどれとも違うことを見る（1J-03）
  const turned = (scene, choice, part, seen) => { const [e] = [choice, part].map((s) => all(s)[0]), text = all(part)[0]?.textContent; if (!e || (e.getAttribute('aria-pressed') ?? e.getAttribute('aria-selected')) !== 'true') small['選ばれない: ' + scene] = ''; if (text === undefined || seen.has(text)) small['中身が替わらない: ' + scene] = ''; seen.add(text); };
  const unfold = async () => { const fold = all('.controls button[aria-expanded=false]')[0]; if (fold) { fold.click(); await rest(); } };
  await rest(); /* ページの lang は、初めに描いた後に入る */ if (document.documentElement.lang !== '${language}') small['言語が違う'] = document.documentElement.lang;
  look('知らせ'); if (all('.notice').length !== 1) small['知らせが無い'] = ''; await unfold(); look('開いたとき');
  // 伏せている間の「結末を見る」（UI-19）。結末の 1 行に 1 つ、値の欄の「伸びの上限」を開くと、もう 1 つ出る。開けない URL のときは、伏せて始まる
  { const values = () => all('.values [role=group]')[0].querySelectorAll('button'), seen = []; for (let i = 0; i < values().length; i += 1) { values()[i].click(); await rest(); look('伏せた値 ' + i); seen.push(all('button.reveal').length); } values()[0].click(); await rest();
    if (Math.min(...seen) !== 1 || seen.filter((n) => n === 2).length !== 1) small['伏せている間の「結末を見る」の数が違う（値の欄ごと）: ' + seen] = ''; }
  for (const hash of ${JSON.stringify(PLACES)}) {
    location.hash = hash; await rest(); await unfold(); if (all('.notice').length > 0) small['URL が開けない'] = hash;
    const drawings = new Set(), panes = new Set(); let versus = -1;
    const figures = all('.figure [role=group]')[0].querySelectorAll('button').length, tabs = all('.values [role=group]')[0].querySelectorAll('button').length;
    for (let i = 0; i < figures; i += 1) { all('.figure [role=group]')[0].querySelectorAll('button')[i].click(); await rest(); turned('図 ' + i, '.figure [role=group] button:nth-of-type(' + (i + 1) + ')', '.figure', drawings); look('図 ' + i); }
    all('.figure [role=group]')[0].querySelector('button').click(); await rest();
    for (let i = 0; i < tabs; i += 1) { all('.values [role=group]')[0].querySelectorAll('button')[i].click(); await rest(); turned('値 ' + i, '.values [role=group] button:nth-of-type(' + (i + 1) + ')', '.values .scroll-pane', panes); look('値 ' + i); if (all('.values [data-part^=to-split]').length > 0) versus = i; }
    // 重なった ◇ には触れないことがあるので、「比べる」の欄に、利益と現金の ◇ へ移るボタンが 1 つずつ要る。押すと、図の同じ ◇ を押したときと、同じ所へ移る（P26、1J-03）
    if (versus < 0) { small['「比べる」の欄に、◇ へ移るボタンが無い'] = hash; continue; }
    all('.values [role=group]')[0].querySelectorAll('button')[versus].click(); await rest();
    const ways = ['profit', 'cash'].map((what) => all('.values [data-part=to-split-' + what + '] button')), names = ways.map(([e]) => e?.textContent), lands = [];
    const marks = names.map((name) => all('.figure [data-part=split]').filter((e) => name !== undefined && e.getAttribute('aria-label').startsWith(name)));
    if ([...ways, ...marks].some((each) => each.length !== 1)) { small['「比べる」の欄か図に、◇ へ移るボタンが 1 つずつ無い'] = hash; continue; }
    for (const [e] of [...ways, ...marks]) { e.click(); await rest(); lands.push(document.querySelector('[data-knob=history]').value); }
    if (lands[0] === lands[1] || lands[0] !== lands[2] || lands[1] !== lands[3]) small['◇ へ移るボタンが、違う所へ移る（欄の利益・現金、図の利益・現金）: ' + lands] = hash;
    moves += lands.length;
    location.hash = hash; await rest(); await unfold(); // 後の場面のために、もとの所へ戻す
  }
  // コピーできなかったときの、手でコピーする欄。クリップボードには書かず、断られたことにする
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true });
  all('header button').find((e) => /コピー|copy/i.test(e.getAttribute('aria-label') ?? e.textContent)).click(); await rest(); if (all('.notice input').length === 1) look('手でコピー');
  const wide = all('button[aria-haspopup=dialog]').length;
  for (let n = 0; n < wide; n += 1) { all('button[aria-haspopup=dialog]')[n].click(); await rest(); look('窓 ' + n); const tabs = all('dialog[open] [role=tab]').length, pages = new Set(); for (let i = 0; i < tabs; i += 1) { all('dialog[open] [role=tab]')[i].click(); await rest(); turned('案内 ' + i, 'dialog[open] [role=tab]:nth-of-type(' + (i + 1) + ')', 'dialog[open] [role=tabpanel]', pages); look('案内 ' + i); } document.querySelector('dialog[open]').dispatchEvent(new Event('cancel')); await rest(); }
  return { count, covered, moves, small, scenes };
})()`;
const [part, parts] = [process.argv[2] ?? 0, process.argv[3] ?? 1].map(Number), WANT = { 知らせ: 1, 開いたとき: 1, 伏せた値: 4, 図: 2 * PLACES.length, 値: 4 * PLACES.length, 手でコピー: 1, 窓: 2, 案内: 5 };
try { for (const [w, h] of PHONES.filter((_, i) => i % parts === part)) for (const language of ['ja', 'en']) {
  await page.size(w, h); await page.open(SITE); await page.run(`localStorage.setItem('cash-gap-lens-language', '${language}')`);
  await page.open('about:blank'); await page.open(`${SITE}#v=9`);
  if (process.env.BREAK) await page.run(`document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} })) && 0`);
  const { count, covered, moves, small, scenes } = await page.run(probe(language)), found = Object.entries(small); total += count; hidden += covered; bad += found.length;
  const tally = {}; for (const s of scenes) tally[s] = (tally[s] ?? 0) + 1;
  if (JSON.stringify(tally) !== JSON.stringify(WANT)) { bad += 1; console.log(`   場面の数が違う（あるはず: ${JSON.stringify(WANT)}）`); }
  if (moves !== 4 * PLACES.length) { bad += 1; console.log(`   ◇ へ移った数が違う ${moves}（あるはず ${4 * PLACES.length} = ${PLACES.length} つの会社の、欄と図の、利益と現金）`); }
  console.log(`${w}×${h} ${language}: のべ ${count}（うち、重なった ◇ ${covered}）、場面 ${JSON.stringify(tally)}`); for (const [what, where] of found) console.log(`   ${what}（${where}）`);
} const away = [...page.sites].filter((each) => each !== new URL(SITE).origin); bad += away.length;
  console.log(`のべ ${total}（うち、重なった ◇ ${hidden}）、小さいもの・触れないもの・違うもの ${bad}、読んだサイト ${[...page.sites].join('、')}`, page.errors); } finally { await page.close(); }
process.exitCode = bad + page.errors.length === 0 && total > 0 && page.sites.size > 0 ? 0 : 1;
