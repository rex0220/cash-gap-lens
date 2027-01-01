// 使い方の案内の並びを、窓 39 通り、2 つの言語、5 つのタブで調べる。題名の段が 1 段に収まるかも、幅 480〜800 で調べる（設計書 5.13〜5.15、付録 B.10）。動きは check-guide.mjs。Array Lens の同じ名前の道具から写して直した
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、
//   node prototypes/phase1/check-help.mjs [何組目] [組の数] [文字の大きさ %] [写真を置く場所]
// TOUCH=1 で、指で使う機械として開く。道具そのものを確かめるには、BREAK に、並びを崩す CSS を書く
import { launch } from './chrome.mjs';
const SIZES = [[1920,1080],[1680,1050],[1440,900],[1366,768],[1366,650],[1280,800],[1280,720],[1280,600],[1200,600],[1199,680],[1180,820],[1024,768],[1024,680],[900,700],[820,1180],[768,1024],[768,680],[767,544],[767,543],[844,390],[740,360],[667,375],[640,360],[568,320],[480,544],[480,543],[480,320],[480,272],[479,544],[430,932],[390,844],[390,667],[390,544],[360,740],[320,568],[320,544],[390,500],[360,480],[320,480]];
const [part = 0, parts = 1, percent = 100] = process.argv.slice(2, 5).map(Number), shots = process.argv[5], url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/';
if (!(Number.isInteger(part) && part >= 0 && part < parts)) throw new Error(`何組目は、0 から ${parts - 1} まで`);
const probe = `(async () => {
  const out = {}, add = (what, where) => { (out[what] ??= []).push(where); }, box = (e) => e.getBoundingClientRect(), shown = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const drawn = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), rem = ${percent} * 0.16; let most = 0, marks = 0;
  // 続きの印（UI-21）。残りが 2 ピクセルより多いときだけ出て、中身の字にも、下の帯のリンクとボタンにもかからない
  const marked = (dialog, panel, at) => { const mark = dialog.querySelector('[data-part=more]'), left = panel.scrollHeight - panel.clientHeight - panel.scrollTop; if ((mark !== null) !== left > 2) add('続きの印の有無が違う ' + left, at); if (!mark) return; marks += 1; const m = box(mark); if (m.height < 8 || m.top < box(panel).bottom - 0.5 || m.left < box(dialog).left || m.right > box(dialog).right) add('続きの印が、帯に収まらない', at); for (const e of dialog.querySelectorAll('a, button')) { const b = box(e); if (m.left < b.right && b.left < m.right && m.top < b.bottom && b.top < m.bottom) add('続きの印がかかる', at + ' ' + e.textContent.slice(0, 12)); } };
  // 押した回数ではなく、本当に替わった画面で数える（1J-03）
  const pairs = new Set(), texts = new Set();
  for (const lang of ['ja', 'en']) {
    document.querySelector('button[lang=' + lang + ']').click(); await drawn(); if (document.documentElement.lang !== lang) add('言語が替わらない', lang);
    const mark = document.querySelector('header > :last-child > [aria-haspopup=dialog]:last-child'), right = Math.max(...[...document.querySelectorAll('header button, header select')].map((e) => box(e).right));
    if (!shown(mark) || box(mark).width < 20 || box(mark).height < 20 || box(mark).right > innerWidth || box(mark).right < right) add('? が、右の端に見えない', lang);
    mark.click(); await drawn();
    const dialog = document.querySelector('dialog'), r = box(dialog), frame = dialog.firstElementChild;
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) add('案内が窓からはみ出す', lang);
    if (document.activeElement?.getAttribute('role') !== 'tab') add('フォーカスがタブに無い', lang);
    const tabs = [...dialog.querySelectorAll('[role=tab]')]; if (tabs.length !== 5) add('タブの数が違う ' + tabs.length, lang);
    for (const tab of tabs) {
      tab.click(); await drawn();
      const at = lang + ' ' + tab.textContent, panel = dialog.querySelector('[role=tabpanel]'), chosen = tabs.filter((e) => e.getAttribute('aria-selected') === 'true');
      if (chosen.length !== 1 || chosen[0] !== tab || panel.getAttribute('aria-labelledby') !== tab.id) add('押したタブが選ばれない', at);
      if (texts.has(panel.textContent)) add('中身が、前に見たものと同じ', at);
      texts.add(panel.textContent); pairs.add(document.documentElement.lang + ' ' + chosen.map((e) => e.dataset.tab));
      most = Math.max(most, panel.scrollHeight / panel.clientHeight);
      if (panel.scrollTop !== 0) add('頭から出ない', at);
      marked(dialog, panel, at);
      if (box(panel).height < 8 * rem - 1) add('中身の欄が低い ' + Math.round(box(panel).height), at);
      if (panel.scrollWidth > panel.clientWidth) add('中身が横にはみ出す ' + (panel.scrollWidth - panel.clientWidth), at);
      for (const e of dialog.querySelectorAll('h2, h3, button, a, dt, dd, p, li, strong')) { if (!shown(e)) add('見えない', at + ' ' + e.textContent.slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') add('文字が切れる', at + ' ' + e.textContent.slice(0, 20)); }
      for (const e of dialog.querySelectorAll('h2, button, a')) if (box(e).right > r.right || box(e).left < r.left) add('題かボタンが外', at + ' ' + e.textContent.slice(0, 20));
      // 題・タブ・「閉じる」は、いつも見える。窓がとても低いときだけ、箱ごと送れる
      if (frame.scrollHeight > frame.clientHeight + 1 && innerHeight >= 30 * rem) add('箱ごと送る ' + (frame.scrollHeight - frame.clientHeight), at);
      // overflow: hidden でも、プログラムからは送れてしまう。人が送れる欄かを、別に見る
      for (const e of [panel, frame]) if (e.scrollHeight > e.clientHeight + 1 && !['auto', 'scroll'].includes(getComputedStyle(e).overflowY)) add('手で送れない', at);
      panel.scrollTop = 1e6; frame.scrollTop = 1e6; await drawn();
      if (box([...panel.querySelectorAll('p, dd, li')].at(-1)).bottom > box(panel).bottom + 1) add('終わりまで送れない', at);
      if (box([...dialog.querySelectorAll('button')].at(-1)).bottom > innerHeight + 1) add('「閉じる」が押せない', at);
      if (dialog.querySelector('[data-part=more]')) add('終わりまで送っても、続きの印が消えない', at);
      panel.scrollTop = 0; await drawn(); marked(dialog, panel, at); frame.scrollTop = 0;
    }
    if (document.documentElement.scrollWidth > innerWidth) add('ページが横にはみ出す', lang);
    dialog.dispatchEvent(new Event('cancel')); await drawn();
    if (document.querySelector('dialog') !== null || document.activeElement !== mark) add('閉じて戻らない', lang);
  }
  return { count: Math.min(pairs.size, texts.size), marks, most: Number(most.toFixed(1)), out: Object.entries(out).map(([k, v]) => [k, v.length, v.slice(0, 3)]) };
})()`;
const page = await launch({ text: (16 * percent) / 100, fast: true }); let total = 0, wanted = 0, bad = 0, seen = 0;
try {
  for (const [i, [w, h]] of SIZES.entries()) {
    if (i % parts !== part) continue;
    await page.size(w, h); await page.open(url);
    if (process.env.BREAK) await page.run(`document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} })) && 0`);
    const { count, marks, most, out } = await page.run(probe); total += count; seen += marks; wanted += 10; // 2 つの言語の、5 つのタブ。別々のものを、10 通り見たか
    console.log(`${w}×${h} いちばん長いタブは、欄の ${most} 倍`);
    for (const [k, n, v] of out) { bad += n; console.log(`   ${k}: ${n} 例 ${v.join(' | ')}`); }
    if (shots) for (const lang of ['ja', 'en']) for (const tab of [0, 4]) {
      await page.run(`(async () => { document.querySelector('button[lang=${lang}]').click(); document.querySelector('header [aria-haspopup=dialog]').click(); await new Promise((ok) => setTimeout(ok, 50)); document.querySelectorAll('[role=tab]')[${tab}].click(); await new Promise((ok) => setTimeout(ok, 100)); })()`);
      await page.shot(`${shots}/help-${percent}-${w}x${h}-${lang}-${tab}.png`);
      await page.run(`document.querySelector('dialog').dispatchEvent(new Event('cancel'))`);
    }
  }
  // 題名の段は、幅 480 ピクセルから 1 段（5.14）。`?` の分も入れて、境の近くも見落とさないように、1 ピクセルずつ調べる。注意の文（UI-20）は、この幅では次の段に出るので、除く。文字がふつうの大きさのときだけ
  if (part === 0 && percent === 100) for (const [lang, isCustom] of [['ja', false], ['ja', true], ['en', false], ['en', true]]) {
    await page.size(480, 700); await page.open(url); if (process.env.BREAK) await page.run(`document.head.appendChild(Object.assign(document.createElement('style'), { textContent: ${JSON.stringify(process.env.BREAK)} })) && 0`);
    await page.run(`(() => { document.querySelector('button[lang=${lang}]').click(); if (${isCustom}) { const e = document.querySelector('[data-knob=growth]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, '370000'); e.dispatchEvent(new Event('input', { bubbles: true })); } })()`);
    const two = []; wanted += 321; for (let w = 480; w <= 800; w += 1) { await page.size(w, 700); total += 1; if (await page.run(`(() => { const [first, ...rest] = [...document.querySelector('header').children].filter((e) => !e.matches('.made-up')).map((e) => e.getBoundingClientRect()); return innerWidth !== ${w} || rest.some((b) => b.top >= first.bottom || b.right > innerWidth); })()`)) two.push(w); }
    bad += two.length; if (two.length > 0) console.log(`   題名の段が 2 段 ${lang}${isCustom ? ' 自分で決めた条件' : ''}: ${two.length} 幅 ${two[0]}〜${two.at(-1)}`);
  }
  const away = [...page.sites].filter((each) => each !== new URL(url).origin); bad += away.length;
  console.log(`${total} 通り（あるはず ${wanted}）、見つかったもの ${bad}、続きの印 ${seen}`, page.errors, 'ほかのサイトとの通信', away);
} finally { await page.close(); }
// 何も見ていないか、見た数が足りなければ、合格にしない
process.exitCode = total > 0 && seen > 0 && total === wanted && bad + page.errors.length === 0 ? 0 : 1;
