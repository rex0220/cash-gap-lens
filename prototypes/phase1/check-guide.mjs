// 使い方の案内を、本物の Chrome で、キーと、マウスと、指で使う（HLP-01〜04、設計書 5.13・5.15）。並びは check-help.mjs。
// 1. 開く・閉じる・タブ・後ろ。2. 「はじめに」の 13 の手順を、案内の文から押すものの名前を読み、Tab と Enter と矢印のキーだけで通す。
// 3. 11 の実験を、見どころのとおりに、同じキーだけで進め、確かめることの答えが画面で読めるかを見る（REL-05）。結末を伏せる・出す・また伏せるも、本物のキーで見る（UI-19、P48）。
// 使い方: check-screen.mjs と同じように配っておき、 node --import ./prototypes/phase1/hooks.mjs prototypes/phase1/check-guide.mjs [ja / en] [幅] [高さ]。窓を替えて、並べて動かせる
import { createRun } from '../../src/engine/index.ts';
import { EXPERIMENTS } from '../../src/samples/index.ts';
import { man, TEXTS } from '../../src/text/index.ts';
import { launch } from './chrome.mjs';
const [only, width = 1366, height = 768] = process.argv.slice(2), url = process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/', q = JSON.stringify;
const page = await launch(), WANT = (only ? 1 : 2) * 109 + 4; let bad = 0, good = 0; // 1 つの言語で 109 件（案内 55、見どころ 54）。ほかに、ライセンスの 3 つと、通信
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const same = (what, now, want) => { if (q(now) === q(want)) good += 1; else { bad += 1; console.log(`✗ ${what}: ${q(now)}（あるはず: ${q(want)}）`); } };
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ' ': 32, PageDown: 34, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
async function key(name, { shift = false, ms = 25 } = {}) {
  const code = name === ' ' ? 'Space' : name, text = name === 'Enter' ? '\r' : KEYS[name] === undefined || name === ' ' ? name : undefined;
  const event = { key: name, code, modifiers: shift ? 8 : 0, windowsVirtualKeyCode: KEYS[name] ?? 0 };
  await page.send('Input.dispatchKeyEvent', { type: text === undefined ? 'rawKeyDown' : 'keyDown', text, ...event });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event }); await rest(ms);
}
const mouse = async (type, [x, y], more = {}) => { await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...more }); await rest(20); };
const drag = async (from, to) => { await mouse('mousePressed', from); await mouse('mouseMoved', to); await mouse('mouseReleased', to); await rest(50); };
/** ページの中で使う小さな道具 */
const TOOLS = `const seen = (e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ visibilityProperty: true }), name = (e) => (e.getAttribute('aria-label') ?? e.textContent).trim();
const mark = document.querySelector('header [aria-haspopup=dialog]'), dialog = document.querySelector('dialog'), panel = dialog?.querySelector('[role=tabpanel]');
const all = () => (document.body.innerText + ' ' + [...document.querySelectorAll('[aria-valuetext]')].map((e) => e.getAttribute('aria-valuetext')).join(' ')).replaceAll('\\u00a0', ' ');`;
const see = (code) => page.run(`(() => { ${TOOLS} ${code} })()`);
/** Tab だけで、その名前のものへ行く */
async function reach(name, inside = 'body') {
  for (let count = 0; count < 90; count += 1) {
    if (await see(`const e = document.activeElement; return e.closest(${q(inside)}) !== null && e !== document.body && (name(e) === ${q(name)} || e.firstChild?.textContent === ${q(name)} || (e.closest('label')?.textContent ?? '').startsWith(${q(name)}))`)) return;
    await key('Tab', { ms: 4 });
  }
  throw new Error(`Tab で行けない: ${name}`);
}
const press = async (name, inside) => { await reach(name, inside); if (await see(`return document.activeElement.getAttribute('aria-disabled') === 'true' || document.activeElement.disabled === true`)) throw new Error(`押せない: ${name}`); await key('Enter', { ms: 60 }); };
/** 実験を選ぶ。欄の上で、名前の初めの字を打つ。同じ字で始まる実験があれば、もう一度打つと、次へ移る。続けて打つと 1 つの言葉になるので、間を空ける */
const choose = async (label, name) => { await reach(label, 'header'); const chosen = () => see(`return document.activeElement.selectedOptions?.[0].textContent`); for (let i = 0; i < 3 && (await chosen()) !== name; i += 1) { await rest(1100); await key(name[0], { ms: 120 }); } if ((await chosen()) !== name) throw new Error(`選べない: ${name}（いま ${await chosen()}）`); };
const isOpen = () => see(`return dialog !== null && dialog.open`), reading = () => see(`return dialog === null ? null : [dialog.querySelector('[aria-selected=true]').textContent, Math.round(panel.scrollTop)]`), focused = () => see(`return document.activeElement === mark ? '?' : name(document.activeElement)`);
/** いる所の名前 */
const where = () => see(`return document.querySelector('[data-knob=history]').getAttribute('aria-valuetext')`);
/** 案内のほかの画面の文字と、つまみ。続きの印（UI-21）は、欄を送った所で変わるので、除く。Tab で欄の中のボタンを通るだけでも、ブラウザーが送る */
const behind = () => see(`const root = document.body.cloneNode(true); for (const e of root.querySelectorAll('dialog, [data-part=more]')) e.remove(); return root.textContent + [...document.querySelectorAll('select, input')].map((e) => e.value).join()`);
async function start(language) { await page.size(Number(width), Number(height)); await page.open('about:blank'); await page.open(url); await see(`document.querySelector('button[lang=${language}]').click(); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } })`); /* 道具の間違いで「URL をコピー」を押しても、クリップボードに書かない */ await rest(100); await see(`document.activeElement.blur()`); }

async function useGuide(language) {
  const open = language === 'ja' ? '使い方' : await see(`return name(mark)`);
  await start(language);
  await reach(open);
  const first = await behind();
  await key('Enter', { ms: 80 });
  same('Enter で開く', await isOpen(), true);
  const tabs = await see(`return [...dialog.querySelectorAll('[role=tab]')].map(name)`);
  same('はじめのタブにフォーカス。枠が見える', [await focused(), await see(`return document.activeElement.matches(':focus-visible') && getComputedStyle(document.activeElement).outlineStyle !== 'none'`)], [tabs[0], true]);
  // Tab を続けて押しても、後ろへは行かない（ブラウザー自身の欄に出たときは、body になる）
  for (const shift of [false, true]) {
    const stops = []; for (let i = 0; i < 14; i += 1) { await key('Tab', { shift, ms: 5 }); stops.push(await see(`const e = document.activeElement; return e === document.body || e === dialog ? '-' : dialog.contains(e) ? (e.getAttribute('role') ?? e.tagName) : '後ろ ' + name(e)`)); }
    same('Tab で、案内の中だけを回る', [stops.some((each) => each.startsWith('後ろ')), [...new Set(stops)].filter((each) => each !== '-').sort()], [false, ['A', 'BUTTON', 'tab', 'tabpanel']]);
  }
  await reach(tabs[0], 'dialog');
  const visited = []; for (const each of ['ArrowRight', 'ArrowRight', 'End', 'ArrowRight', 'ArrowLeft']) { await key(each); visited.push(await focused()); }
  same('← → End で、タブが替わる', visited, [1, 2, 4, 0, 4].map((i) => tabs[i]));
  await key('Tab'); await key('PageDown', { ms: 400 });
  const at = await reading();
  same('中身を、キーで送れる', at[0] === tabs[4] && at[1] > 100, true);
  same('案内を使っても、後ろは変わらない', await behind(), first);
  await key('Escape', { ms: 60 });
  same('Esc で閉じ、? に戻る', [await isOpen(), await focused()], [false, '?']);
  await key(' ', { ms: 80 });
  same('Space で開くと、続きから', [await isOpen(), await reading(), await focused()], [true, at, tabs[4]]);
  await reach(await see(`return name([...dialog.querySelectorAll('button')].at(-1))`), 'dialog'); await key('Enter', { ms: 60 });
  same('「閉じる」で閉じ、? に戻る', [await isOpen(), await focused()], [false, '?']);

  // マウスと指。案内の外は、後ろの操作のボタンの上を選ぶ
  const spots = await see(`mark.click(); return null`) ?? await (async () => { await rest(80); return see(`const r = dialog.getBoundingClientRect(), inside = [r.left + r.width / 2, r.top + r.height / 2]; const over = [...document.querySelectorAll('button')].filter((e) => !dialog.contains(e) && seen(e)).map((e) => e.getBoundingClientRect()).map((b) => [b.left + b.width / 2, b.top + b.height / 2]).filter(([x, y]) => y > 0 && y < innerHeight && x > 0 && x < innerWidth && (x < r.left - 1 || x > r.right + 1 || y < r.top - 1 || y > r.bottom + 1)); return { inside, over, corner: [2, 2] }`); })();
  const outside = spots.over[0] ?? spots.corner;
  await drag(spots.inside, outside); same('中で押して外で離しても、閉じない', await isOpen(), true);
  await drag(outside, spots.inside); same('外で押して中で離しても、閉じない', await isOpen(), true);
  await drag(spots.inside, [spots.inside[0] + 60, spots.inside[1]]); same('中で文字を選んでも、閉じない', await isOpen(), true);
  for (const point of [outside, spots.corner]) { await drag(point, point); same('外を押すと閉じ、後ろのボタンは押されない', [await isOpen(), await behind(), await focused()], [false, first, '?']); await see(`mark.click()`); await rest(60); }
  const touch = async (from, to) => { await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from[0], y: from[1] }] }); await rest(30); if (from !== to) await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to[0], y: to[1] }] }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await rest(120); };
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await touch(spots.inside, spots.inside); same('指で中に触れても、閉じない', await isOpen(), true);
  await touch(outside, outside); same('指で外に触れると閉じ、後ろは変わらない', [await isOpen(), await behind()], [false, first]);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });

  // 動いている間と、アドレスの # の後ろ
  await see(`document.querySelector('.controls button').click()`); await rest(50); await see(`mark.click()`);
  const places = new Set(); for (let i = 0; i < 25; i += 1) { places.add(await where()); await rest(100); } // 1 秒に 1 件
  same('開いている間も、動きは止まらない', places.size >= 3, true);
  await see(`location.hash = 'v=1&now=200.100.0.80.2.0.0&at=4'`); await rest(200);
  const there = await where();
  same('# が替わると、後ろだけが替わり、止まる', [await isOpen(), await see(`return document.querySelector('header select').value`), await see(`return document.querySelector('[role=alert]') === null`)], [true, 'flat-1', true]);
  await rest(1300); same('止まっている', await where(), there);
  await key('Escape', { ms: 60 });
  console.log(`${language}: 開く・閉じる・タブ・後ろ`);
}

/** 結末を伏せているか。結末の行、先の線、▼、入れ替わりが、どれも同じほうか */
const veil = () => see(`const line = document.querySelector('.outcome'), isHidden = line.classList.contains('is-veiled'); if (isHidden !== (line.querySelector('.reveal') !== null) || (isHidden && document.querySelector('[data-part=limit], [data-part=crossing], [data-part=ahead] path:not([d=""])'))) return '食い違う'; return isHidden`);
const ends = (run) => Array.from({ length: 36 }, (_, m) => run.records.filter((each) => each.month === m + 1).at(-1).state.balances);
/** 11 の実験を、見どころのとおりに進める。画面で読む答えは、エンジンから別に作る */
async function followGuides(language) {
  await start(language);
  await see(`const b = document.querySelector('.controls button[aria-expanded=false]'); if (b && seen(b)) b.click()`); await rest(60);
  const T = TEXTS[language], { controls: C, versus: V, experiments: X, values: { tabs: TABS } } = T, label = T.experiment, run = (id) => createRun(EXPERIMENTS.find((each) => each.id === id).conditions);
  const cash = () => see(`return document.querySelector('.term dd').lastChild.textContent`), guide = () => see(`return document.querySelector('[data-part=guide]')?.textContent ?? null`), topUp = () => see(`return document.querySelector('.entry button').textContent`), line = () => see(`return document.querySelector('[data-part=outcome]').textContent`);
  const steps = async (n) => { for (let i = 0; i < n; i += 1) await press(C.step); };
  /** 1 つずつ進めて、そのたびに読む */
  const read = async (n, what = cash) => { const seen = []; for (let i = 0; i < n; i += 1) { await press(C.step); seen.push(await what()); } return seen; };
  /** 「比べる」の表の、その行の、前・後・差 */
  const row = async (name) => see(`return [...[...document.querySelectorAll('table.versus tbody tr')].find((r) => r.children[0].textContent === ${q(name)}).children].slice(1).map((e) => e.textContent)`);
  const wanted = (id, n, what = 'cash') => ends(run(id)).slice(0, n).map((b) => man(b[what])), enough = (id) => { const all = ends(run(id)).map((b) => b.cash), low = Math.min(...all); return T.outcome.enough(man(low), all.flatMap((x, i) => (x === low ? [i + 1] : []))); };
  await press(C.units.month); await press(TABS.versus, '.values');
  // 同じ実験を、もう一度選んでも、何も起きない。ほかの実験を経ると、始まりに戻って、また伏せる（P48）
  await steps(3); same('不足に着くと、結末が出る', [await veil(), (await line()).includes(T.outcome.short(3, 'pay-cost', '12'))], [false, true]);
  const before = await behind(); await reach(label, 'header'); await key(X['growing-1'][0], { ms: 200 }); if ((await see(`return document.activeElement.value`)) !== 'growing-1') await choose(label, X['growing-1']); else same('同じ実験を、キーで選んでも、何も変わらない', [await behind(), await veil()], [before, false]);
  await choose(label, X['flat-1']); same('ほかの実験を選ぶと、伏せる', [await veil(), await where()], [true, T.at(0, 'start', null)]);
  await choose(label, X['growing-1']); same('戻ると、始まりから、また伏せる', [await veil(), await where()], [true, T.at(0, 'start', null)]); await steps(3); same('進めると、初めと同じ画面', await behind(), before);
  const LOOKS = {
    'flat-1': async () => [await read(4), wanted('flat-1', 4)],
    'growing-1': async () => [[await read(2, async () => (await row(V.rows.cash)).slice(0, 2)), (await steps(1), await topUp())], [[0, 1].map((m) => [wanted('flat-1', 2)[m], wanted('growing-1', 2)[m]]), T.story.topUp('12')]],
    'limit-1': async () => { const seen = await read(7); await reach(T.conditions.growth); await key('ArrowRight', { ms: 60 }); const growth = await see(`return document.activeElement.value`); await steps(5); return [[seen, growth, await topUp()], [wanted('limit-1', 7), '210000', T.story.topUp('5')]]; },
    'early-receipt-1': async () => [await read(4, async () => (await row(V.rows.profit))[2]), ['0', '0', '0', '+38']],
    'advance-1': async () => [[await read(2, async () => (await row(V.rows.receivable)).slice(0, 2)), (await read(2)).at(-1)], [[0, 1].map((m) => ['growing-1', 'advance-1'].map((id) => wanted(id, 2, 'receivable')[m])), '71']],
    'late-payment-1': async () => [[(await read(3)).at(-1), (await see(`return all()`)).includes(T.gap.moved)], ['116', true]],
    'loan-1': async () => [(await read(12)).at(-1), '6'],
    'long-1': async () => [[await read(4, async () => [...(await row(V.rows.cash)).slice(0, 2), (await row(V.rows.workInProgress))[1]]), (await steps(1), await topUp())], [[0, 1, 2, 3].map((m) => [wanted('flat-1', 4)[m], wanted('long-1', 4)[m], wanted('long-1', 4, 'workInProgress')[m]]), T.story.topUp('80')]],
    'long-advance-1': async () => [(await read(5)).at(-1), '70'],
    // 利益の累計は、「前」と同じまま、3 か月目の支払いで足りない（EXP-07）
    'delay-first-1': async () => [[await read(3, () => row(V.rows.profit)), await topUp()], [['20', '40', '60'].map((profit) => [profit, profit, '0']), T.story.topUp('40')]],
    'delay-sixth-1': async () => [(await read(9, async () => (await row(V.rows.cash)).slice(0, 2))).slice(-2), [7, 8].map((m) => ['flat-1', 'delay-sixth-1'].map((id) => wanted(id, 9)[m]))],
  };
  for (const [id, look] of Object.entries(LOOKS)) {
    try {
      const name = X[id], isShort = run(id).firstShortage !== null;
      if (await see(`return document.querySelector('header select').value`) === id) await choose(label, X[id === 'flat-1' ? 'growing-1' : 'flat-1']);
      await choose(label, name); const text = await guide(); same(`${name}: 見どころが出て、伏せてある`, [text?.startsWith(T.guide.lead), await veil()], [true, true]);
      const [now, want] = await look(); same(`${name}: 見どころの答え`, now, want); if (process.env.TALK) console.log(`   ${text}\n   → ${q(now)}`);
      if (id === 'limit-1') { same(`${name}: 伸びを変えたので、結末が出ている`, await veil(), false); continue; }
      if (isShort) same(`${name}: 着いたので、結末が出ている`, await veil(), false);
      else { same(`${name}: まだ伏せてある`, await veil(), true); await press(C.toShortage); same(`${name}: 足りることが、画面と読み上げに出る`, [await veil(), (await line()).includes(enough(id)), await see(`return document.querySelector('[data-part=says]').textContent`)], [false, true, T.outcome.lead + enough(id)]); }
      await press(C.reset); same(`${name}: 始まりに戻すと、見どころがまた出て、結末は出たまま`, [await guide(), await veil()], [text, false]);
    } catch (error) { bad += 1; console.log(`✗ ${language} ${id}: ${error.message}`); }
  }
  console.log(`${language}: 11 の見どころ`);
}

async function followSteps(language) {
  await start(language); await see(`mark.click()`); await rest(80);
  const guide = await see(`return [...dialog.querySelectorAll('ol li')].map((li) => { const [action, result] = li.querySelectorAll('p'), strong = (e) => [...e.querySelectorAll('strong')].map((s) => s.textContent); return { action: action.textContent, names: strong(action), result: result.textContent, resultNames: strong(result), numbers: result.textContent.match(/\\d+/g) ?? [] }; })`);
  await key('Escape', { ms: 60 });
  // [ほかの操作] の中にあるものは、狭い窓では、先に開く
  await see(`const b = document.querySelector('.controls button[aria-expanded=false]'); if (b && seen(b)) b.click()`); await rest(60);
  const T = TEXTS[language], { controls: C, versus: V, experiments: X, values: { tabs: TABS } } = T, label = T.experiment;
  /** 手順 n に書いた名前が、押す順に並んでいる。`~` は、押さずに、場所を示すための名前 */
  const names = (n, ...wanted) => { const found = guide[n - 1].names; if (q(found) !== q(wanted.map((each) => each.replace('~', '')))) throw new Error(`案内の順は ${q(found)}、押す順は ${q(wanted)}`); };
  /** 書いた回数だけ、`Step` を押す */
  const steps = async (n, then = async () => {}) => { const count = Number(/(\d+) (?:回|times|more time)/.exec(guide[n - 1].action)[1]); for (let i = 0; i < count; i += 1) { await press(C.step); await then(); } };
  const slideTo = async (growth) => { await reach(T.conditions.growth); const now = () => see(`return document.activeElement.value / 10000`); for (let i = 0; i < 60 && (await now()) !== growth; i += 1) await key((await now()) < growth ? 'ArrowRight' : 'ArrowLeft', { ms: 8 }); await rest(80); };
  const toSales = T.story.toDelivery(2, '130');
  /** 伏せてあることを見てから、［結末を見る］を押す。ボタンは消えるので、フォーカスは、出てきた結末へ移る（7.3） */
  const showEnd = async (n) => { same(`${n}: 伏せてある`, await veil(), true); await press(T.veil.reveal, '.outcome'); same(`${n}: 結末が出て、そこにフォーカスが移る`, [await veil(), await see(`return document.activeElement === document.querySelector('[data-part=outcome]')`)], [false, true]); };
  let early = '';
  const remember = async () => { early += ` ${await see(`return all()`)}`; };
  /** 手順ごとの、押すことと、着く所と、画面に出る文 */
  const go = [
    async () => { names(1, T.gap.title, `~${C.step}`, C.units.transaction, X['flat-1'], X['growing-1'], C.step); await press(T.gap.title, '.figure'); await press(C.units.transaction); await choose(label, X['flat-1']); await choose(label, X['growing-1']); await steps(1); return [T.at(1, 'deliver', null), `${T.story.profit} +20`, `${T.story.cash} ${T.story.still}`]; },
    async () => { names(2, C.step); await steps(2); return [T.at(1, 'pay-cost', null), `${T.story.profit} ${T.story.still}`, `${T.story.cash} −80`]; },
    async () => { names(3, `~${C.step}`, C.units.month, C.step); await press(C.units.month); await steps(3); return [T.at(3, 'shortage', 'pay-cost'), T.story.topUp('12'), toSales]; },
    async () => { names(4, `~${T.story.title}`, toSales); await press(toSales); same('ボタンが消えたら、Step へ', await focused(), C.step); return [T.at(2, 'deliver', null)]; },
    async () => { names(5, C.toShortage); await press(C.toShortage); return [T.at(3, 'receive', null)]; },
    async () => { names(6, `~${TABS.tables}`, TABS.versus, V.toSplit.cash); await press(TABS.versus, '.values'); await press(V.toSplit.cash, '.values'); return [T.at(2, 'pay-cost', null), V.splitAt(T.in(2, 'pay-cost'), '40', '16')]; },
    async () => { names(7, T.conditions.growth); await slideTo(21); await remember(); await slideTo(20); return [T.at(0, 'start', null), T.outcome.enough('0', [5, 6]), T.outcome.limit.limit('20', true)]; },
    async () => { names(8, X['early-receipt-1'], T.conditions.growth, X['loan-1'], T.veil.reveal); await choose(label, X['early-receipt-1']); await slideTo(50); same('伸び 50 でも足りる', await see(`return all().includes(${q(T.outcome.limit['none-in-range']())})`), true); await remember(); await choose(label, X['loan-1']); await showEnd(8); return [T.at(0, 'start', null), T.outcome.limit.limit('30', true)]; },
    async () => { names(9, X['late-payment-1'], T.veil.reveal); await choose(label, X['late-payment-1']); await showEnd(9); return [T.at(0, 'start', null), T.outcome.enough('116', [3]), T.gap.moved]; },
    // 月末ごとの額を覚えておく。4 か月目に、「前」と逆になる（EXP-05）
    async () => { names(10, X['long-1'], `~${C.step}`, C.units.month, C.step); await choose(label, X['long-1']); await press(C.units.month); await steps(10, remember); return [T.at(5, 'shortage', 'pay-cost'), T.story.topUp('80'), V.crossing(4, 1, 'after', '80', '0'), T.story.works]; },
    // 代金が 1 件だけ遅れる会社。単位は、10 の「1 か月」のまま（HLP-06）
    async () => { names(11, X['delay-first-1'], C.step); await choose(label, X['delay-first-1']); await steps(11); return [T.at(3, 'shortage', 'pay-cost'), T.story.topUp('40'), T.story.toDelivery(1, '100', true)]; },
    async () => { names(12, `~${TABS.tables}`, TABS.versus, V.toSplit.cash); await press(TABS.versus, '.values'); await press(V.toSplit.cash, '.values'); return [T.at(3, 'late', null), V.splitAt(T.in(3, 'late'), '140', '40')]; },
    async () => { names(13, T.gaze.open); early = String(await see(`return document.querySelectorAll('header option').length`)); const before = await behind(); await press(T.gaze.open); await rest(400); const r = await see(`const e = dialog.getBoundingClientRect(); return [Math.round(e.width), Math.round(e.height)]`); same('窓いっぱい', r, [Number(width), Number(height)]); await key('Escape', { ms: 150 }); same('Esc で戻る', [await behind(), await see(`return dialog`), await focused()], [before, null, T.gaze.open]); return [T.at(3, 'late', null)]; }, // 眺めても、いる所は変わらない
  ];
  same('手順の数', guide.length, go.length);
  for (const [i, { result, numbers }] of guide.entries()) {
    early = '';
    try {
      const [place, ...words] = await go[i](), now = await see(`return all()`);
      same(`${language} ${i + 1} で着く所と、出る文`, [await where(), words.filter((each) => !now.includes(each))], [place, []]);
      same(`${language} ${i + 1} の結果に書いた数が、どれも画面に出る`, numbers.filter((n) => !new RegExp(`(?<!\\d)${n}(?!\\d)`).test(`${early} ${now}`)), []);
    } catch (error) { bad += 1; console.log(`✗ ${language} ${i + 1}: ${error.message}`); break; }
    console.log(`${language} ${i + 1}: ${await where()}、${numbers.join('、')}${process.env.TALK ? `\n   案内: ${result}` : ''}`);
  }
}

try {
  for (const language of only ? [only] : ['ja', 'en']) { await start(language); await useGuide(language); await followSteps(language); await followGuides(language); }
  for (const [file, words] of [['license.txt', ['MIT License']], ['third-party-licenses.md', ['react', 'react-dom', 'scheduler', 'MIT']], ['tailwindcss-license.txt', ['MIT License', 'Tailwind Labs']]]) {
    const text = await page.run(`fetch(new URL(${q(file)}, document.baseURI)).then(async (r) => r.ok ? r.text() : 'HTTP ' + r.status)`);
    same(`${file} が配られる`, words.filter((each) => !text.includes(each)), []);
  }
  same('ほかのサイトと通信しない', [...page.sites], [new URL(url).origin]);
  if (page.errors.length > 0) { bad += 1; console.log(page.errors); }
  console.log(`\n合ったもの ${good}（あるはず ${WANT}）、違ったもの ${bad}`);
} finally { await page.close(); }
process.exitCode = good === WANT && bad === 0 ? 0 : 1;
