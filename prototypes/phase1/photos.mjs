// README の写真と、リンクの画像を撮る（設計書 5.13・7.8）。写真は言語ごとに 4 枚。`short` は、案内の手順 3、`long` は、手順 10、`late` は、手順 11 の場面（取引の流れを大きくして、「比べる」を出す）。リンクの画像（card.png）は、`short` と同じ場面の、1200×630 の日本語の画面 1 枚。
// 撮る前に、画面の言語・図・いる所・図の印と、説明（リンクの画像は、index.html の og:image:alt）に書いた数と字が、送らずに見えているかを確かめ、違えば撮らずに止める。撮った後は、目でも見る。
// 使い方: check-screen.mjs と同じように配っておき、 node --import ./prototypes/phase1/hooks.mjs prototypes/phase1/photos.mjs [置く場所（無ければ、写真は docs/images、リンクの画像は public）]
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEXTS } from '../../src/text/index.ts';
import { launch } from './chrome.mjs';
const to = process.argv[2] ?? fileURLToPath(new URL('../../docs/images', import.meta.url)), cardTo = process.argv[2] ?? fileURLToPath(new URL('../../public', import.meta.url)), url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/'; mkdirSync(to, { recursive: true });
const READMES = { ja: 'README.ja.md', en: 'README.md' };
/** README の、その写真の説明。リンクの画像なら、index.html の説明 */
const altOf = (language, photo) => photo === 'card' ? /property="og:image:alt" content="([^"]+)"/.exec(readFileSync(new URL('../../index.html', import.meta.url), 'utf8'))[1] : new RegExp(`!\\[([^\\]]+)\\]\\(docs/images/${photo}-${language}\\.png\\)`).exec(readFileSync(new URL(`../../${READMES[language]}`, import.meta.url), 'utf8'))[1];
/** 説明の中で、2 つの額が、「前」「後」の順に、どの数より後ろに出るか */
const endsWithBoth = (alt, [before, after]) => { const numbers = [...alt.matchAll(/「([^」]*\d[^」]*)」|“([^”]*\d[^”]*)”|(\d+)/g)].map(([, ja, en, plain]) => ja ?? en ?? plain); return numbers.slice(-2).join() === [before, after].join(); };
const page = await launch();
const act = (code) => page.run(`(async () => { const rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), shown = (e) => e.getBoundingClientRect().width > 0, press = async (name, times = 1) => { for (let i = 0; i < times; i += 1) { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === name && shown(e)); if (!b || b.ariaDisabled === 'true') throw new Error('押せない: ' + name); b.click(); await rest(60); } }, choose = async (id) => { const s = document.querySelector('select'); if (s.value === id) return; /* いまと同じ実験を選んでも、ブラウザーは何も知らせない（7.3、P48） */ Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, id); s.dispatchEvent(new Event('change', { bubbles: true })); await rest(80); }; ${code} })()`);
/** その字が、窓の中に、送らずに、初めから終わりまで見えているか。欄からはみ出して、切れていないか */
const SEEN = `(word) => { const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange(); while (walk.nextNode()) { const node = walk.currentNode, text = node.data.replaceAll('\\u00a0', ' '); for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) { range.setStart(node, at); range.setEnd(node, at + word.length); const rects = [...range.getClientRects()].filter((r) => r.width > 0); if (rects.length > 0 && rects.every((r) => [[r.left + 1, r.top + 2], [r.right - 1, r.bottom - 2]].every(([x, y]) => { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; for (let e = node.parentElement; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), b = e.getBoundingClientRect(); if (s.visibility === 'hidden' || ((s.overflowX !== 'visible' || s.overflowY !== 'visible') && (x < b.left || x > b.right || y < b.top || y > b.bottom))) return false; } return true; }))) return true; } } return false; }`;
/** いまの画面が、撮るはずの場面か。marks は、図に無ければいけない印。結末が伏せてあれば、撮らない。比べる表が出ていれば、最少の現金の行の「前」と「後」も、説明の終わりの 2 つと比べる（同じ数が、ほかの欄にも出ているので） */
async function check(language, photo, { experiment, month, marks, figure = TEXTS[language].gap.title }) {
  const t = TEXTS[language], alt = altOf(language, photo);
  const now = await act(`return { language: document.documentElement.lang, experiment: document.querySelector('select').selectedOptions[0].textContent, clock: document.querySelector('[data-part=clock]').textContent, figure: document.querySelector('.figure [role=img]').getAttribute('aria-label'), marks: ${JSON.stringify(marks)}.filter((name) => document.querySelector('.figure [data-part="' + name + '"]') === null), isVeiled: document.querySelector('.outcome.is-veiled') !== null, lowest: [...([...document.querySelectorAll('.values tbody tr')].find((r) => r.children[0].textContent === ${JSON.stringify(t.versus.lowest)})?.children ?? [])].slice(1, 3).map((e) => e.textContent.replaceAll('\\u00a0', ' ')) }`);
  // 説明に書いた数と、かぎの中の字は、どれも、送らずに見えている。実験の名前は、選ぶ欄の中にある（いまの実験は、上で比べる）
  const words = [...(alt.match(/\d+/g) ?? []), ...[...alt.matchAll(/「([^」]+)」|“([^”]+)”/g)].map(([, ja, en]) => ja ?? en)], names = Object.values(t.experiments);
  const unseen = await act(`const isSeen = ${SEEN}; return ${JSON.stringify(words.filter((word) => !names.includes(word)))}.filter((word) => !isSeen(word))`);
  const wrong = [now.language === language ? '' : `言語 ${now.language}`, now.experiment === t.experiments[experiment] ? '' : `実験 ${now.experiment}`, now.clock.endsWith(t.controls.clock(month)) ? '' : `いる所 ${now.clock}`, now.figure.startsWith(figure) ? '' : `図 ${now.figure}`, ...now.marks.map((name) => `印が無い ${name}`), now.isVeiled ? '結末が伏せてある' : '', photo !== 'compare' || (now.lowest.length === 2 && endsWithBoth(alt, now.lowest)) ? '' : `最少の現金が違う ${now.lowest.join('・')}`, ...unseen.map((word) => `見えない ${word}`)].filter((each) => each !== '');
  if (wrong.length > 0 || words.length < 5) throw new Error(`${photo}-${language}: 画面と README が合わない: ${wrong.join('、') || '説明に数が無い'}`);
  console.log(`${photo}-${language}: ${now.experiment}、${now.clock}、${words.join('、')}`);
}
try {
  const SHORT = (c) => `await rest(80); await choose('growing-1'); await press('${c.units.month}'); await press('${c.step}', 3); document.activeElement.blur(); await rest(300);`;
  // 貼った先で小さく出るので、決めた大きさの窓のまま撮る
  await page.size(1200, 630); await page.open(url); await act(`document.querySelector('button[lang=ja]').click(); ${SHORT(TEXTS.ja.controls)}`);
  await check('ja', 'card', { experiment: 'growing-1', month: 3, marks: ['cross', 'before'] });
  await page.shot(`${cardTo}/card.png`);
  await page.size(1400, 1000); // 貸借対照表と「比べる」が、送らずに見える高さ
  for (const language of ['ja', 'en']) {
    const { controls: c, values: { tabs }, veil } = TEXTS[language];
    await page.open(url);
    await act(`document.querySelector('button[lang=${language}]').click(); ${SHORT(c)}`);
    await check(language, 'short', { experiment: 'growing-1', month: 3, marks: ['cross', 'before'] });
    await page.shot(`${to}/short-${language}.png`);
    await act(`await choose('early-receipt-1'); [...document.querySelectorAll('.values button')].find((b) => b.textContent === '${tabs.versus}').click(); await press('${c.step}', 6); await press('${veil.reveal}'); /* 36 か月の終わりまでは、伏せてある */ document.activeElement.blur(); await rest(300);`);
    await check(language, 'compare', { experiment: 'early-receipt-1', month: 6, marks: ['before', 'before-shortage'] });
    await page.shot(`${to}/compare-${language}.png`);
    await act(`await choose('long-1'); [...document.querySelectorAll('.values button')].find((b) => b.textContent === '${tabs.tables}').click(); await press('${c.step}', 5); document.activeElement.blur(); await rest(300);`);
    await check(language, 'long', { experiment: 'long-1', month: 5, marks: ['cross', 'before'] });
    await page.shot(`${to}/long-${language}.png`);
    await act(`await choose('delay-first-1'); await press('${TEXTS[language].flow.title}'); [...document.querySelectorAll('.values button')].find((b) => b.textContent === '${tabs.versus}').click(); await press('${c.step}', 3); document.activeElement.blur(); await rest(300);`);
    await check(language, 'late', { experiment: 'delay-first-1', month: 3, marks: ['due', 'late-note'], figure: TEXTS[language].flow.title });
    await page.shot(`${to}/late-${language}.png`);
  }
  if (page.errors.length > 0) throw new Error(page.errors.join('\n'));
} finally { await page.close(); }
