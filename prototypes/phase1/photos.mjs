// README の写真を撮る（設計書 5.13）。言語ごとに 3 枚。`short` は、案内の手順 3、`long` は、手順 10 の場面。
// 撮る前に、画面の言語・図・いる所・図の印・数が、README の写真の説明と合うかを確かめ、違えば撮らずに止める。撮った後は、目でも見る。
// 使い方: check-screen.mjs と同じように配っておき、 node --import ./prototypes/phase1/hooks.mjs prototypes/phase1/photos.mjs [写真を置く場所（無ければ docs/images）]
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEXTS } from '../../src/text/index.ts';
import { launch } from './chrome.mjs';
const to = process.argv[2] ?? fileURLToPath(new URL('../../docs/images', import.meta.url)), url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/'; mkdirSync(to, { recursive: true });
const READMES = { ja: 'README.ja.md', en: 'README.md' };
/** README の、その写真の説明 */
const altOf = (language, photo) => new RegExp(`!\\[([^\\]]+)\\]\\(docs/images/${photo}-${language}\\.png\\)`).exec(readFileSync(new URL(`../../${READMES[language]}`, import.meta.url), 'utf8'))[1];
const page = await launch();
const act = (code) => page.run(`(async () => { const rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), shown = (e) => e.getBoundingClientRect().width > 0, press = async (name, times = 1) => { for (let i = 0; i < times; i += 1) { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === name && shown(e)); if (!b || b.ariaDisabled === 'true') throw new Error('押せない: ' + name); b.click(); await rest(60); } }, choose = async (id) => { const s = document.querySelector('select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, id); s.dispatchEvent(new Event('change', { bubbles: true })); await rest(80); }; ${code} })()`);
/** いまの画面が、撮るはずの場面か。marks は、図に無ければいけない印 */
async function check(language, photo, { experiment, month, marks }) {
  const t = TEXTS[language], alt = altOf(language, photo);
  const now = await act(`return { language: document.documentElement.lang, experiment: document.querySelector('select').selectedOptions[0].textContent, clock: document.querySelector('[data-part=clock]').textContent, figure: document.querySelector('.figure [role=img]').getAttribute('aria-label'), marks: ${JSON.stringify(marks)}.filter((name) => document.querySelector('.figure [data-part="' + name + '"]') === null), all: document.body.innerText.replaceAll('\\u00a0', ' ') }`);
  // 説明に書いた数と、かぎの中の字は、どれも画面に出ている
  const words = [...(alt.match(/\d+/g) ?? []), ...[...alt.matchAll(/「([^」]+)」|“([^”]+)”/g)].map(([, ja, en]) => ja ?? en)];
  const all = now.all + Object.values(t.experiments).join(' '); // 「前」の実験の名前は、選ぶ欄の中にある
  const wrong = [now.language === language ? '' : `言語 ${now.language}`, now.experiment === t.experiments[experiment] ? '' : `実験 ${now.experiment}`, now.clock.endsWith(t.controls.clock(month)) ? '' : `いる所 ${now.clock}`, now.figure.startsWith(t.gap.title) ? '' : `図 ${now.figure}`, ...now.marks.map((name) => `印が無い ${name}`), ...words.filter((word) => !all.includes(word))].filter((each) => each !== '');
  if (wrong.length > 0 || words.length < 5) throw new Error(`${photo}-${language}: 画面と README が合わない: ${wrong.join('、') || '説明に数が無い'}`);
  console.log(`${photo}-${language}: ${now.experiment}、${now.clock}、${words.join('、')}`);
}
try {
  await page.size(1400, 1000); // 貸借対照表と「比べる」が、送らずに見える高さ
  for (const language of ['ja', 'en']) {
    const { controls: c, values: { tabs } } = TEXTS[language];
    await page.open(url);
    await act(`document.querySelector('button[lang=${language}]').click(); await rest(80); await choose('growing-1'); await press('${c.units.month}'); await press('${c.step}', 3); document.activeElement.blur(); await rest(300);`);
    await check(language, 'short', { experiment: 'growing-1', month: 3, marks: ['cross', 'before'] });
    await page.shot(`${to}/short-${language}.png`);
    await act(`await choose('early-receipt-1'); [...document.querySelectorAll('.values button')].find((b) => b.textContent === '${tabs.versus}').click(); await press('${c.step}', 6); document.activeElement.blur(); await rest(300);`);
    await check(language, 'compare', { experiment: 'early-receipt-1', month: 6, marks: ['before', 'before-shortage'] });
    await page.shot(`${to}/compare-${language}.png`);
    await act(`await choose('long-1'); [...document.querySelectorAll('.values button')].find((b) => b.textContent === '${tabs.tables}').click(); await press('${c.step}', 5); document.activeElement.blur(); await rest(300);`);
    await check(language, 'long', { experiment: 'long-1', month: 5, marks: ['cross', 'before'] });
    await page.shot(`${to}/long-${language}.png`);
  }
  if (page.errors.length > 0) throw new Error(page.errors.join('\n'));
} finally { await page.close(); }
