// 指で使う機械として画面を開き、触れる所が、どれも縦横 24 ピクセル以上で、真ん中と、上下左右の 11.5 ピクセル先に触れると、そのものに当たるかを調べる（UI-13、設計書 5.14・5.15、付録 B.11）。その間に、ほかのサイトと通信しないことも見る（GEN-03）。Array Lens の同じ名前の道具から写して直した
// 使い方: 公開する形で配り（serve-site.mjs）、 node prototypes/phase1/check-targets.mjs [何組目] [組の数]
// 見るもの: 2 つの言語、不足の所の 2 つの図、値の欄の 4 つ、URL が読めないときの知らせ、手でコピーする欄、眺める画面、案内のすべての見出し
// 道具そのものを確かめるには、BREAK に CSS を書く。例: '[role=group]>button{line-height:.8rem!important}'
import { launch } from './chrome.mjs';
const SITE = process.env.SITE ?? 'http://127.0.0.1:4532/cash-gap-lens/', LEAST = 24;
const PHONES = [[430, 932], [390, 844], [844, 390], [360, 740], [740, 360], [320, 568], [568, 320], [767, 700], [1024, 543]];
// 不足の所（足して続ける、納品へ戻るボタン、◇）、比べている、借入がある。伸びる会社に、足した後に戻ってきた所と、2 か月目に借りて 35 か月目に返す会社
const SHORT = 'v=1&now=200.100.30.80.2.0.0&was=200.100.0.80.2.0.0&cmp=1&at=10', LOAN = 'v=1&now=0.100.7.95.2.1.50.300.2.35&was=200.100.30.80.2.0.0&cmp=1&at=60';
process.env.TOUCH = '1'; const page = await launch(); let total = 0, bad = 0, hidden = 0;
const probe = `(async () => {
  const all = (s, from = document) => [...from.querySelectorAll(s)].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0), rest = () => new Promise((ok) => setTimeout(ok, 40)), small = {}, scenes = []; let count = 0, covered = 0;
  if (!matchMedia('(pointer: coarse)').matches) return { count: 0, covered: 0, small: { '指で使う機械として開けていない': '' }, scenes };
  const look = (scene) => { scenes.push(scene.split(' ')[0]); for (const e of all('button, select, input, a, [role=tab]', document.querySelector('dialog[open]') ?? document)) {
    const { width, height } = e.getBoundingClientRect(), name = (e.closest('label')?.firstElementChild ?? e).textContent.slice(0, 24) + ' ' + (e.dataset.part ?? e.dataset.knob ?? e.className.slice(0, 20)); count += 1;
    if (width < ${LEAST} - 0.01 || height < ${LEAST} - 0.01) small['小さい: ' + name + ' ' + width.toFixed(1) + '×' + height.toFixed(1)] ??= scene;
    // 大きさが足りても、ほかのものが上にあれば、触れない。重なった ◇ だけは、「比べる」の欄のボタンから移れればよい（UI-13、P26）
    e.scrollIntoView({ block: 'center', inline: 'center' }); const b = e.getBoundingClientRect(), [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    const over = [[0, 0], [-11.5, 0], [11.5, 0], [0, -11.5], [0, 11.5]].flatMap(([dx, dy]) => { const on = document.elementFromPoint(x + dx, y + dy); return on !== null && (e.contains(on) || (e.closest('label')?.contains(on) ?? false)) ? [] : [[dx, dy, on]]; });
    if (over.length === 0) continue;
    if (e.dataset.part === 'split' && over.every(([, , on]) => on?.dataset?.part === 'split')) { covered += 1; continue; }
    small['ほかのものに当たる: ' + name + ' → ' + over.map(([dx, dy, on]) => dx + '・' + dy + ' ' + (on?.dataset?.part ?? on?.className?.baseVal ?? on?.className ?? '無い').toString().slice(0, 24)).join('、')] ??= scene; } };
  const unfold = async () => { const fold = all('.controls button[aria-expanded=false]')[0]; if (fold) { fold.click(); await rest(); } };
  look('知らせ'); if (all('.notice').length !== 1) small['知らせが無い'] = ''; await unfold(); look('開いたとき');
  for (const hash of ${JSON.stringify([SHORT, LOAN])}) {
    location.hash = hash; await rest(); await unfold(); if (all('.notice').length > 0) small['URL が開けない'] = hash;
    const from = covered; let ways = 0;
    const figures = all('.figure [role=group]')[0].querySelectorAll('button').length, tabs = all('.values [role=group]')[0].querySelectorAll('button').length;
    for (let i = 0; i < figures; i += 1) { all('.figure [role=group]')[0].querySelectorAll('button')[i].click(); await rest(); look('図 ' + i); }
    all('.figure [role=group]')[0].querySelector('button').click(); await rest();
    for (let i = 0; i < tabs; i += 1) { all('.values [role=group]')[0].querySelectorAll('button')[i].click(); await rest(); look('値 ' + i); ways = Math.max(ways, all('.values [data-part^=to-split] button').length); }
    // 重なった ◇ の行き先が、「比べる」の欄に、2 つともあるか
    if (covered > from && ways !== 2) small['重なった ◇ の行き先が、「比べる」の欄に無い'] = hash;
  }
  // コピーできなかったときの、手でコピーする欄。クリップボードには書かず、断られたことにする
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) }, configurable: true });
  all('header button').find((e) => /コピー|copy/i.test(e.getAttribute('aria-label') ?? e.textContent)).click(); await rest(); if (all('.notice input').length === 1) look('手でコピー');
  const wide = all('button[aria-haspopup=dialog]').length;
  for (let n = 0; n < wide; n += 1) { all('button[aria-haspopup=dialog]')[n].click(); await rest(); look('窓 ' + n); const tabs = all('dialog[open] [role=tab]').length; for (let i = 0; i < tabs; i += 1) { all('dialog[open] [role=tab]')[i].click(); await rest(); look('案内 ' + i); } document.querySelector('dialog[open]').dispatchEvent(new Event('cancel')); await rest(); }
  return { count, covered, small, scenes };
})()`;
const [part, parts] = [process.argv[2] ?? 0, process.argv[3] ?? 1].map(Number), WANT = { 知らせ: 1, 開いたとき: 1, 図: 4, 値: 8, 手でコピー: 1, 窓: 2, 案内: 5 };
try { for (const [w, h] of PHONES.filter((_, i) => i % parts === part)) for (const language of ['ja', 'en']) {
  await page.size(w, h); await page.open(SITE); await page.run(`localStorage.setItem('cash-gap-lens-language', '${language}')`);
  await page.open('about:blank'); await page.open(`${SITE}#v=9`);
  if (process.env.BREAK) await page.run(`document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} })) && 0`);
  const { count, covered, small, scenes } = await page.run(probe), found = Object.entries(small); total += count; hidden += covered; bad += found.length;
  const tally = {}; for (const s of scenes) tally[s] = (tally[s] ?? 0) + 1;
  if (JSON.stringify(tally) !== JSON.stringify(WANT)) { bad += 1; console.log(`   場面の数が違う（あるはず: ${JSON.stringify(WANT)}）`); }
  console.log(`${w}×${h} ${language}: のべ ${count}（うち、重なった ◇ ${covered}）、場面 ${JSON.stringify(tally)}`); for (const [what, where] of found) console.log(`   ${what}（${where}）`);
} const away = [...page.sites].filter((each) => each !== new URL(SITE).origin); bad += away.length;
  console.log(`のべ ${total}（うち、重なった ◇ ${hidden}）、小さいもの・触れないもの・違うもの ${bad}、読んだサイト ${[...page.sites].join('、')}`, page.errors); } finally { await page.close(); }
process.exitCode = bad + page.errors.length === 0 && total > 0 && page.sites.size > 0 ? 0 : 1;
