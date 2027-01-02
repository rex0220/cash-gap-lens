// 製品の画面を、本物のマウス・指・キーボードの入力で確かめ、描き替えの時間を測る（設計書 5.4・5.14・5.15、AD-21）。並びは check-screen.mjs で調べる
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、node prototypes/phase1/check-hand.mjs [hand | keys | narrow | gaze | lang | time | long]。time と long のほかは、並べて動かせる。time と long（開発が長い会社）は、ほかに何も動かさずに測る
import { launch } from './chrome.mjs';
const what = process.argv[2] ?? 'hand'; if (!['hand', 'keys', 'narrow', 'gaze', 'lang', 'time', 'long'].includes(what)) throw new Error(`hand・keys・narrow・gaze・lang・time・long のどれか: ${what}`);
const page = await launch(), out = {}; await page.size(1440, 900);
// 画面なしの Chrome は、窓が選ばれていない扱いで、フォーカスの知らせが出ない。選ばれていることにする
const inWindow = (enabled) => page.send('Emulation.setFocusEmulationEnabled', { enabled }); await inWindow(true);
const fresh = async (language = 'JA') => { await page.open(process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/'); await page.run(`(async () => {
  const wait = window.wait = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));
  window.knob = (k) => document.querySelector('[data-knob="' + k + '"]'); window.press = async (text) => { [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === text).click(); await wait(); };
  window.set = (e, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, String(v)); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  window.open_ = async (id) => { const e = document.querySelector('header select'); if (e.value !== id) set(e, id); await wait(); }; // 同じ実験を選んでも、ブラウザーは何も知らせない（設計書 7.3、P48）
  window.focused = () => { const e = document.activeElement; return e.dataset.knob ?? e.getAttribute('aria-label') ?? (e === document.body ? 'BODY' : e.firstChild?.textContent ?? e.tagName); };
  window.heading = () => knob('history').getAttribute('aria-valuetext'); // いる所の名前。解説の題には、起きたことを書く
  await wait(50); ${language === null ? '' : `await press('${language}');`}
})()`); };
const placeOf = (k) => page.run(`(() => { const e = knob('${k}'), r = e.getBoundingClientRect(), at = (e.value - e.min) / (e.max - e.min); return { x: r.left + 8 + (r.width - 16) * at, y: r.top + r.height / 2 }; })()`);
const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }), touch = (type, x, y) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const KEYS = { Tab: 9, Escape: 27, ' ': 32, Enter: 13, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, key = async (name) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: name, code: name === ' ' ? 'Space' : name, windowsVirtualKeyCode: KEYS[name], ...(type === 'keyDown' && { ' ': { text: ' ' }, Enter: { text: '\r' } }[name]) }); };

if (what === 'hand') {
// 押さえたままのつまみ: 実験を選んだ後に、古いつまみから入力が届かない。離して押し直すと、動く
for (const [name, send, [down, move, up]] of [['マウス', mouse, ['mousePressed', 'mouseMoved', 'mouseReleased']], ['指', touch, ['touchStart', 'touchMove', 'touchEnd']]]) {
  await fresh(); if (name === '指') await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const growth = () => page.run(`knob('growth').value / 10000`), { x, y } = await placeOf('growth'), seen = [await growth()];
  await send(down, x, y); for (const d of [8, 16]) await send(move, x + d, y); seen.push(await growth());
  await page.run(`open_('flat-1')`); seen.push(await growth()); for (const d of [24, 32, 20]) await send(move, x + d, y); await send(up, x + 20, y); seen.push(await growth());
  const again = await placeOf('growth'); await send(down, again.x, again.y); await send(move, again.x + 20, y); await send(up, again.x + 20, y); seen.push(await growth());
  out[`${name}で伸びのつまみを: 初め、押さえて動かす、横ばいの会社を選ぶ、押さえたまま動かす、押し直す`] = seen;
}
await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });

// フォーカスの戻り先（5.14）
await fresh(); out['フォーカス: 伸び → 実験を選ぶ'] = await page.run(`(async () => { knob('growth').focus(); await open_('loan-1'); return focused(); })()`);
out['フォーカス: 返す月 → 借入の無い実験'] = await page.run(`(async () => { knob('repayMonth').focus(); await open_('flat-1'); return focused(); })()`);
await page.run(`knob('history').focus()`); await inWindow(false); out['フォーカス: 履歴 → 窓から外れる → 実験を選ぶ'] = [await page.run('document.hasFocus()'), await page.run(`(async () => { await open_('loan-1'); return focused(); })()`)]; await inWindow(true);
out['フォーカス: Step → 実験を選ぶ'] = await page.run(`(async () => { [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === 'Step ▶').focus(); await open_('growing-1'); return focused(); })()`);
out['フォーカス: 返す月 → フォーカスを移さない押し方で「無し」→ 押し直しなしで、ほかの実験を選ぶ欄へ移って、選ぶ'] = await page.run(`(async () => { await open_('loan-1'); knob('repayMonth').focus(); document.querySelector('[data-part=loan] button').click(); await wait(); const seen = [focused()]; document.querySelector('header select').focus(); await open_('flat-1'); return [...seen, document.activeElement.tagName]; })()`);

// 取引の流れの行を、本物のマウスで押す（小さい図と、大きい図）。履歴の行は、字の無い所を押しても移る
const at = (q) => page.run(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return { x: r.right - 12, y: r.top + r.height / 2 }; })()`), click = async (q) => { const { x, y } = await at(q); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await page.run('wait()'); return page.run('heading()'); };
const toShort = `await open_('growing-1'); while (!heading().endsWith('不足')) await press('Step ▶');`;
await fresh(); await page.run(`(async () => { ${toShort} })()`); out['マウスで、小さい図の行 → 不足まで進め直し、大きい図の行 → 履歴の 1 行目'] = [await click('.mini [data-part=row]'), await page.run(`(async () => { ${toShort} await press('取引の流れ'); await press('履歴'); return heading(); })()`), await click('.figure [data-part=row]:last-of-type'), await page.run(`(async () => { document.querySelector('.values .scroll-pane').scrollTop = 0; await wait(); })()`) ?? await click('.history tbody tr')];
// 履歴を出して進めても、送るのは欄の中だけで、ページは動かない。いまの行は、見えている
for (const [w, h] of [[1440, 900], [390, 844]]) { await page.size(w, h); await fresh(); out[`履歴を出して 60 件進める ${w}×${h}: ページの送り（前・後）、欄の送り、いまの行が見えるか`] = await page.run(`(async () => { await open_('flat-1'); await press('履歴'); document.querySelector('.values').scrollIntoView({ block: 'center' }); await wait(); const y = scrollY; for (let i = 0; i < 60; i += 1) await press('Step ▶'); const pane = document.querySelector('.values .scroll-pane'), [a, b] = [document.querySelector('.history [aria-current]'), pane].map((e) => e.getBoundingClientRect()); return [y, scrollY, Math.round(pane.scrollTop), a.top >= b.top && a.bottom <= b.bottom + 1]; })()`); }
await page.size(1440, 900);
// 開発が長い会社: 開発のつまみを、本物のマウスで。不足の所のボタン（作りかけの注文、入金を待つ注文）と、流れの、まだ納品していない行（UI-15・16）
await fresh(); { const { x, y } = await placeOf('developmentMonths'), width = await page.run(`knob('developmentMonths').getBoundingClientRect().width`), value = () => page.run(`[knob('developmentMonths').getAttribute('aria-valuetext'), heading(), document.querySelector('header select').selectedOptions[0].textContent]`), seen = [await value()]; await mouse('mousePressed', x, y); await mouse('mouseMoved', x + (width - 16) * 0.6, y); await mouse('mouseReleased', x + (width - 16) * 0.6, y); await page.run('wait()'); seen.push(await value()); out['マウスで開発のつまみを 6 割の所へ'] = seen; }
const toLong = `await open_('long-1'); while (!heading().endsWith('不足')) await press('Step ▶');`, lot = async (group, name) => { const r = await page.run(`(() => { const r = [...[...document.querySelectorAll('.entry .lots')].find((e) => e.textContent.startsWith('${group}')).querySelectorAll('button')].find((b) => b.textContent === '${name}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); await mouse('mousePressed', r.x, r.y); await mouse('mouseReleased', r.x, r.y); await page.run('wait()'); return [await page.run('heading()'), await page.run('focused()')]; };
await page.run(`(async () => { ${toLong} })()`); out['長い会社の不足で、作りかけの 3 か月目 → 進め直して、入金を待つ 2 か月目（移った先と、フォーカス）'] = [await lot('作りかけの注文', '3 か月目（60）'), await page.run(`(async () => { ${toLong} return heading(); })()`), await lot('入金を待つ注文', '2 か月目（100）')];
await page.run(`(async () => { ${toLong} await press('取引の流れ'); })()`); out['長い会社の、流れの行 3 か月目（まだ納品していない）→ 進め直して 1 か月目'] = [await click('.figure [data-part=row]:nth-of-type(3)'), await page.run(`(async () => { ${toLong} return heading(); })()`), await click('.figure [data-part=row]:nth-of-type(1)')];
// ◇ を、本物のマウスと指で押す。止まってから移り、フォーカスは ◇ に残る
await fresh(); await page.run(`(async () => { ${toShort} })()`); const middle = async (q) => { const r = await page.run(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); return r; }, tap = async (q) => { const { x, y } = await middle(q); await touch('touchStart', x, y); await touch('touchEnd', x, y); await page.run('wait(400)'); return page.run('heading()'); };
const D = '.figure [data-part=split]'; { const { x, y } = await middle(D); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await page.run('wait()'); } out['◇: 利益をマウスで、現金を指で押す。フォーカス'] = [await page.run('heading()'), await page.run('focused()')];
await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); out['◇: 利益をマウスで、現金を指で押す。フォーカス'].push(await tap(D + ' ~ [data-part=split]')); await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });
}
if (what === 'keys') {
// キーボードだけで: 不足まで進め、足して続け、つまみを動かす
await fresh(); const order = []; for (let i = 0; i < 50; i += 1) { await key('Tab'); const now = await page.run('focused()'); if (now === 'BODY' || (i > 0 && now === order[0])) break; order.push(now); }
out['Tab の順'] = order.join(' → ');
const until = async (name) => { for (let i = 0; i < 60; i += 1) { if ((await page.run('focused()')) === name) return; await key('Tab'); } throw new Error(`Tab で着けない: ${name}`); };
await until('Step ▶'); for (let i = 0; i < 12; i += 1) await key(i % 2 ? ' ' : 'Enter'); const stopped = [await page.run('heading()'), await page.run('focused()')]; await until('12 を元手に足して続ける'); await key('Enter'); await page.run('wait()'); stopped.push(await page.run('heading()'), await page.run('focused()'));
await until('growth'); await key('ArrowRight'); stopped.push(await page.run(`knob('growth').value / 10000`)); out['キーボードで: Step を 12 回、足して続ける、伸びを右へ'] = stopped;

// 開発のつまみを、矢印のキーで。続けて元の値に戻すと、元の所に戻る（STP-05）。不足の、注文のボタンは、Enter で移り、フォーカスは Step へ
await fresh(); { const now = () => page.run(`[knob('developmentMonths').getAttribute('aria-valuetext'), heading()]`), seen = []; await until('Step ▶'); for (let i = 0; i < 3; i += 1) await key('Enter'); await until('developmentMonths'); for (const name of ['ArrowRight', 'ArrowRight', 'ArrowRight']) await key(name); seen.push(await now()); await key('ArrowLeft'); seen.push(await now()); for (const name of ['ArrowLeft', 'ArrowLeft']) await key(name); seen.push(await now()); out['開発を矢印で: 右 3 つ、左 1 つ、左 2 つで元へ'] = seen; }
await page.run(`(async () => { await open_('long-1'); while (!heading().endsWith('不足')) await press('Step ▶'); })()`); { const seen = []; await until('4 か月目（40）'); await key('Enter'); await page.run('wait()'); seen.push(await page.run('heading()'), await page.run('focused()')); out['長い会社の不足から、作りかけの 4 か月目へ、キーボードで'] = seen; }

// 遅れる代金と月数を、キーだけで（UI-23）。選ぶ欄は、名前の初めの字を打って選ぶ。「無し」の間は、月数の所に押せないボタンがあり、わけが出る
await fresh(); { const type = async (text) => { for (const kind of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type: kind, key: text, ...(kind === 'keyDown' && { text }) }); await page.run('wait(1100)'); }, now = () => page.run(`[knob('delay-deal').selectedOptions[0].textContent, knob('delay-months').selectedOptions?.[0].textContent ?? '—', heading()]`), seen = [];
  await until('delay-months'); seen.push(await page.run(`(() => { const e = document.activeElement, why = document.getElementById(e.getAttribute('aria-describedby')) ?? e.parentElement.querySelector('.why'); return [e.getAttribute('aria-disabled'), e.getAttribute('aria-label'), why.textContent, getComputedStyle(why).display !== 'none' && why.checkVisibility({ opacityProperty: true, visibilityProperty: true })]; })()`)); await key('Enter'); seen.push(await now());
  await until('Step ▶'); for (let i = 0; i < 3; i += 1) await key('Enter'); await until('delay-deal'); await type('6'); seen.push(await now()); await until('delay-months'); await type('3'); seen.push(await now()); await until('delay-deal'); await type('無'); seen.push(await now()); out['遅れを、キーで: 「—」のわけ、Enter、6 か月目、3 か月、無しで元の所へ'] = seen; }

// 履歴: Tab で入るのは、いまの行だけ。上下の矢印と Home で選び、Enter で移る。移った後も、その行にいる
await fresh(); for (const name of ['履歴']) { await until(name); await key('Enter'); } await until('Step ▶'); for (let i = 0; i < 6; i += 1) await key('Enter'); const seen = [await page.run('heading()')]; await until(await page.run(`document.querySelector('.history [aria-current] button').getAttribute('aria-label')`)); seen.push(await page.run('focused()'));
for (const each of ['ArrowUp', 'ArrowUp', 'ArrowDown']) await key(each); seen.push(await page.run('focused()'), await page.run('heading()')); await key('Enter'); await page.run('wait()'); seen.push(await page.run('focused()'), await page.run('heading()')); await key('Home'); await key(' '); await page.run('wait()'); seen.push(await page.run('focused()'), await page.run('heading()'));
out['履歴をキーボードで: 6 件進む、いまの行へ、上・上・下、Enter、Home とスペース'] = seen;

// 比べる: 入れるボタンは消えるので、フォーカスは隣へ。分かれ目へは、押したボタンに残ったまま移れる
await fresh(); await page.run(`(async () => { await open_('flat-1'); set(knob('growth'), 300000); await wait(); [...document.querySelectorAll('.values [role=group] button')].find((b) => b.textContent === '比べる').click(); await wait(); })()`); const compared = []; await until('「比べる」を入れる'); await key('Enter'); await page.run('wait()'); compared.push(await page.run('focused()')); await page.run(`document.querySelector('[data-part=to-split-profit] button').focus()`); await key(' '); await page.run('wait()'); compared.push(await page.run('heading()'), await page.run('focused()')); await key('Tab'); compared.push(await page.run('focused()')); await key('Enter'); await page.run('wait()'); compared.push(await page.run('heading()'));
await until('現金の分かれ目へ。2 か月目の原価の支払い（前 40、後 16）'); compared.push(await page.run('focused()')); out['比べるをキーボードで: 入れる、利益の分かれ目へ、Tab、現金の分かれ目へ、図の ◇ へ Tab で着く'] = compared;

// Run: 1 秒に 2 回、1 件ずつ。止まった所と、かかった時間
await fresh(); out['Run（1 件ずつ、1 秒に 2 回）が止まった所と秒（1 つ目はすぐ。残り 9 回で 4.5 秒のはず）'] = await page.run(`(async () => { [...document.querySelectorAll('[role=group] button')].find((b) => b.textContent === '2').click(); await wait(); const t = performance.now(); await press('▶ Run'); while (!heading().endsWith('で不足')) await wait(10); return [heading(), Math.round(performance.now() - t) / 1000]; })()`);
}
if (what === 'narrow') {
// 狭い窓の、解説の欄の Step（UI-22、設計書 7.6）。キーボードだけで不足まで進め、足して続ける。ページは動かず、フォーカスは、見えているほうの Step にある
const inWalk = () => page.run(`[focused(), document.activeElement.closest('.walk') !== null, document.activeElement.getClientRects().length > 0]`), far = () => page.run('Math.round(scrollY)'), untilWalk = async (name) => { for (let i = 0; i < 80; i += 1) { await key('Tab'); const [now, isIn] = await inWalk(); if (isIn && now === name) return; } throw new Error(`Tab で着けない: 解説の欄の ${name}`); };
for (const [width, height] of [[390, 664], [320, 544], [600, 500]]) {
  await page.size(width, height); await fresh(); await untilWalk('Step ▶'); const from = await far(), seen = []; for (let i = 0; i < 10; i += 1) await key(i % 2 ? ' ' : 'Enter'); await page.run('wait(50)'); seen.push(await page.run('heading()'), ...await inWalk(), (await far()) - from);
  for (let i = 0; i < 40 && !(await page.run('focused()')).endsWith('を元手に足して続ける'); i += 1) await key('Tab'); const at = await far(); await key('Enter'); await page.run('wait(50)'); seen.push(await page.run('heading()'), ...await inWalk(), (await far()) - at); out[`${width}×${height} 解説の欄の Step を 10 回、足して続ける（所、フォーカス、解説の欄か、見えているか、ページの動き）`] = seen;
}
// 幅をまたいだとき（P51）。別のボタンへは移さない。次の Tab は、解説の欄に入る
await page.size(700, 700); await fresh(); await untilWalk('Step ▶'); await page.size(900, 700); await page.run('wait(100)'); { const seen = [await page.run('focused()')]; await key('Tab'); seen.push(await page.run(`document.activeElement.closest('.story') !== null`)); out['700 から 900 へ広げる: フォーカス、次の Tab は解説の欄か'] = seen; }
// 広い窓では、Tab で着くものの中に、解説の欄の Step が無い
await page.size(1366, 768); await fresh(); { let count = 0; for (let i = 0; i < 50; i += 1) { await key('Tab'); if ((await inWalk())[1]) count += 1; } out['1366×768 の Tab の順にある、解説の欄の Step'] = count; }
}
if (what === 'gaze') {
// 眺める（5.11）。本物の時計のまま、1 秒に 2 回で動かす
const press = async (x, y) => { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await page.run('wait()'); }, isOpen = () => page.run(`document.querySelector('dialog') !== null`), at = (n) => page.run(`document.querySelector('dialog [data-part=${n}]')?.textContent ?? null`);
const middleOf = (text) => page.run(`(() => { const r = [...document.querySelectorAll('button')].find((b) => b.textContent === '${text}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`), shownBack = () => page.run(`getComputedStyle([...document.querySelectorAll('dialog button')].at(-1)).opacity`), state = () => page.run(`[heading(), document.querySelector('[data-part=clock]').textContent, knob('growth').value, document.querySelector('.figure [aria-pressed=true]').textContent]`);
const enter = async () => { const { x, y } = await middleOf('⛶ 眺める'); await press(x, y); };
await fresh(); await page.run(`(async () => { [...document.querySelectorAll('[role=group] button')].find((b) => b.textContent === '2').click(); await open_('loan-1'); for (let i = 0; i < 5; i += 1) await press('Step ▶'); })()`); const before = await state();
await enter(); out['開く: 開いた、フォーカスはダイアログ、窓いっぱい'] = [await isOpen(), await page.run(`document.activeElement.tagName`), await page.run(`(() => { const r = document.querySelector('dialog').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight; })()`)];
const order = []; for (let i = 0; i < 4; i += 1) { await key('Tab'); order.push(await page.run(`document.activeElement.closest('dialog') ? document.activeElement.textContent.slice(0, 7) : document.activeElement === document.body ? '（ブラウザーの欄）' : '奥の ' + focused()`)); } out['Tab で着くもの（奥の操作に出ない）'] = order;
await page.run(`document.activeElement.blur(), document.querySelector('dialog').focus()`); await page.run('wait(3500)'); out['3 秒の後の「戻る」の濃さと、月と名前'] = [await shownBack(), await at('gaze-name'), await at('gaze-at'), await page.run(`getComputedStyle(document.querySelector('dialog')).cursor`)];
await mouse('mouseMoved', 400, 400); await page.run('wait(400)'); out['マウスを動かした後の「戻る」の濃さ'] = await shownBack();
{ const { x, y } = await middleOf('戻る（Esc）'); await press(x, y); } out['「戻る」を押す: 閉じた、フォーカス、元のまま'] = [!(await isOpen()), await page.run('focused()'), JSON.stringify(await state()) === JSON.stringify(before)];
await enter(); await key('Escape'); await page.run('wait(50)'); out['Esc: 閉じた、フォーカス、元のまま'] = [!(await isOpen()), await page.run('focused()'), JSON.stringify(await state()) === JSON.stringify(before)];
// 指: 消えている間の初めの 1 回は、「戻る」を出すだけ。もう 1 回で閉じる
await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await page.run(`(async () => { [...document.querySelectorAll('button')].find((b) => b.textContent === '⛶ 眺める').click(); await wait(3500); })()`); { const { x, y } = await middleOf('戻る（Esc）'), seen = []; for (let i = 0; i < 2; i += 1) { await touch('touchStart', x, y); await touch('touchEnd', x, y); await page.run('wait(500)'); seen.push(await isOpen()); } out['指で、消えている「戻る」の所を 2 回: 開いているか'] = seen; }
await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });
// つまみを押さえたまま入り、戻る。古いつまみの入力は届かない（AD-21）
{ const { x, y } = await placeOf('growth'); await mouse('mousePressed', x, y); await mouse('mouseMoved', x + 12, y); const held = await page.run(`knob('growth').value`); await page.run(`[...document.querySelectorAll('button')].find((b) => b.textContent === '⛶ 眺める').click()`); await page.run('wait(100)'); await key('Escape'); await page.run('wait(50)'); await mouse('mouseMoved', x + 40, y); await mouse('mouseReleased', x + 40, y); await page.run('wait()'); out['つまみを押さえたまま入って、戻って、動かす: 値が変わらないか'] = [held, await page.run(`knob('growth').value`)]; }
}
if (what === 'lang') {
// 2 つの言語（UI-06）と、解説の欄（5.5・5.14）
const click = async (q) => { const { x, y } = await page.run(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await page.run('wait()'); };
const say = () => page.run(`[document.documentElement.lang, heading(), document.querySelector('.story h3').textContent, document.querySelector('.story [role=status]').textContent]`);
await fresh(null); out['初めの言語（ブラウザーの言語、画面の言語、覚えているもの）'] = await page.run(`[navigator.language, document.documentElement.lang, localStorage.getItem('cash-gap-lens-language')]`);
// 動いている間に、マウスで英語にする。止まらず、1 秒ごとに進み続け、押したボタンにフォーカスが残る
await fresh(); await page.run(`press('▶ Run')`); await page.run('wait(300)'); await click('header [lang=en]'); const during = [await say(), await page.run('focused()')]; await page.run('wait(900)'); during.push(await say()); await page.run(`press('⏸ Pause')`); during.push(await say()); out['動いている間に英語にする: 直後、フォーカス、0.9 秒後、止めた後'] = during;
// 読み直しても英語のまま
await fresh(null); out['読み直した後の言語'] = await say(); await page.run(`press('JA')`);
// つまみを矢印で動かしている途中で言語を替えても、フォーカスが残り、続けた変更が区切れない。元の値に戻すと、元の位置に戻る（STP-05）
{ await page.run(`(async () => { for (let i = 0; i < 3; i += 1) await press('Step ▶'); knob('growth').focus(); })()`); const now = () => page.run(`[knob('growth').value / 10000, focused(), heading()]`), seen = [await now()]; for (const name of ['ArrowRight', 'ArrowRight']) await key(name); seen.push(await now()); await page.run(`press('EN')`); for (const name of ['ArrowLeft', 'ArrowLeft']) await key(name); seen.push(await now()); out['矢印で伸びを 2 つ増やし、英語にして、2 つ戻す'] = seen; }
// 不足から、キーボードで、まだ入金されていない売上の納品へ
await fresh(); await page.run(`(async () => { await press('足りなくなる直前へ'); await press('Step ▶'); })()`); const back = [await say()]; for (let i = 0; i < 80 && !(await page.run('focused()')).startsWith('2 か月目の納品'); i += 1) await key('Tab'); back.push(await page.run('focused()')); await key('Enter'); await page.run('wait()'); back.push(await say(), await page.run('focused()')); out['不足 → 2 か月目の納品へ、フォーカス'] = back;
// 欄の中の送り。低い窓で、英語の長い文
await page.size(1280, 600); await fresh('EN'); await page.run(`(async () => { await press('1 month'); await press('Step ▶'); await press('Step ▶'); })()`); out['解説の送り（1280×600）: 送れる高さ、送った所、言語を替えた後、進めた後、ページ'] = await page.run(`(async () => { const p = document.querySelector('.story .scroll-pane'), seen = [p.scrollHeight - p.clientHeight]; p.scrollTop = 20; await wait(50); seen.push(p.scrollTop); await press('JA'); await press('EN'); seen.push(p.scrollTop); await press('Step ▶'); seen.push(p.scrollTop, scrollY); return seen; })()`);
}
// 描き替えの時間: 入力を 1 つ届けてから、React が画面を直し、並べ終わるまで。色を塗る時間は入らない。もう 1 つは、次の描き替えの始まりから、続きの処理に戻るまで。画面に出た時刻は、測っていない
const TIME = `async (n, before, act) => { const all = [[], []]; for (let i = 0; i < n; i += 1) { await before(i); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); const old = document.querySelector('.stage svg').outerHTML, a = performance.now(); act(i); await null; document.body.getBoundingClientRect(); all[0].push(performance.now() - a); await new Promise((ok) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); })); all[1].push(performance.now() - a); if (old === document.querySelector('.stage svg').outerHTML) throw new Error('描き替わっていない ' + i); } return all.map((each) => { each.sort((a, b) => a - b); return [each[n >> 1], each[Math.floor(n * 0.95)], each[n - 1]].map((x) => Math.round(x * 10) / 10); }); }`;
if (what === 'time') {
for (const span of [6, 36]) {
  await fresh(); const start = `await open_('growing-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '${span}').click(); await wait();`;
  out[`範囲 ${span}: 伸びを、入力 1 回で、7 つずつ飛ばす（100 回。ミリ秒。並べ終わるまでと、次の描き替えまでの、中央値・95%・最大）`] = await page.run(`(async () => { ${start} return (${TIME})(100, () => {}, (i) => set(knob('growth'), ((i * 7) % 50) * 10000)); })()`);
  await fresh(); /* 初めの 80% は、もう計算してあるので飛ばす */ out[`範囲 ${span}: 原価の割合を、入力 1 回で、7 つずつ飛ばす（45 回とも、伸びの上限も計算し直す）`] = await page.run(`(async () => { ${start} return (${TIME})(45, () => {}, (i) => set(knob('costRate'), Array.from({ length: 46 }, (_, n) => 50 + n).filter((rate) => rate !== 80)[(i * 7) % 45])); })()`);
}
for (const span of [6, 36]) { await fresh(); out[`比べて、範囲 ${span}、「比べる」の欄を出して: 伸びを、入力 1 回で、7 つずつ飛ばす`] = await page.run(`(async () => { await open_('early-receipt-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '${span}').click(); [...document.querySelectorAll('.values [role=group] button')].find((b) => b.textContent === '比べる').click(); await wait(); return (${TIME})(100, () => {}, (i) => set(knob('growth'), ((i * 7) % 50) * 10000)); })()`); }
await fresh(); out['比べて、範囲 36: 36 か月の終わりからの Step Back'] = await page.run(`(async () => { await open_('early-receipt-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); [...document.querySelectorAll('.values [role=group] button')].find((b) => b.textContent === '比べる').click(); while (document.querySelector('[data-part=clock]').textContent !== '36 / 36 か月目' || !heading().includes('原価の支払い')) await press('Step ▶'); const last = knob('history').max; return (${TIME})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click()); })()`);
await fresh(); out['範囲 36: 36 か月の終わりからの Step Back'] = await page.run(`(async () => { await open_('flat-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); while (document.querySelector('[data-part=clock]').textContent !== '36 / 36 か月目' || !heading().includes('原価の支払い')) await press('Step ▶'); const last = knob('history').max; return (${TIME})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click()); })()`);
await fresh(); out['範囲 36、取引の流れと履歴を出して: 36 か月の終わりからの Step Back'] = await page.run(`(async () => { await open_('flat-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); await press('取引の流れ'); await press('履歴'); while (document.querySelector('[data-part=clock]').textContent !== '36 / 36 か月目' || !heading().includes('原価の支払い')) await press('Step ▶'); const last = knob('history').max; return (${TIME})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click()); })()`);
}
if (what === 'long') {
// 開発が長い会社の、描き替えの時間（設計書 6.8・付録 B.18）。6 か月の開発で、記録がいちばん多い。伸びの上限は、上も 50 まで調べるので、計算も増える
const TIMING = TIME, go = (id, then) => page.run(`(async () => { await open_('${id}'); set(knob('developmentMonths'), 6); await wait(); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); ${then} })()`);
const toEnd = `for (let i = 0; i < 400 && !(document.querySelector('[data-part=clock]').textContent.endsWith('36 / 36 か月目') && heading().includes('原価の支払い') && !heading().includes('不足')); i += 1) { const more = document.querySelector('.entry button'); if (more && heading().endsWith('不足')) { more.click(); await wait(); } else await press('Step ▶'); } const last = knob('history').max;`, back = `(${TIMING})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click())`;
await fresh(); out['開発 6 か月、範囲 36: 伸びを、入力 1 回で、7 つずつ飛ばす'] = await go('flat-1', `await wait(); return (${TIMING})(100, () => {}, (i) => set(knob('growth'), ((i * 7 + 7) % 50) * 10000));`);
await fresh(); out['開発 6 か月、範囲 36: 原価の割合を、入力 1 回で、7 つずつ飛ばす（45 回とも、伸びの上限も計算し直す）'] = await go('growing-1', `await wait(); return (${TIMING})(45, () => {}, (i) => set(knob('costRate'), Array.from({ length: 46 }, (_, n) => 50 + n).filter((rate) => rate !== 80)[(i * 7) % 45]));`);
// 伸び 0 で不足する会社では、上限をすぐに調べ終える。元手が多いと、伸び 0〜50 の 51 通りを、どれも 36 か月ぶん計算する
await fresh(); out['開発 6 か月、元手 1,000、範囲 36: 原価の割合を、入力 1 回で、7 つずつ飛ばす（51 通りを計算する）'] = await go('growing-1', `set(knob('capital'), 10000000); await wait(); return (${TIMING})(45, () => {}, (i) => set(knob('costRate'), Array.from({ length: 46 }, (_, n) => 50 + n).filter((rate) => rate !== 80)[(i * 7) % 45]));`);
await fresh(); out['開発 6 か月、比べて、範囲 36、「比べる」の欄を出して: 初めの元手を、入力 1 回で、37 ずつ飛ばす（60 回）'] = await go('growing-1', `[...document.querySelectorAll('.values [role=group] button')].find((b) => b.textContent === '比べる').click(); await wait(); return (${TIMING})(60, () => {}, (i) => set(knob('capital'), (300 + ((i * 37) % 701)) * 10000));`);
await fresh(); out['範囲 36: 開発の月数を、入力 1 回で、1 から 6 へ順に替える'] = await go('growing-1', `await wait(); return (${TIMING})(60, () => {}, (i) => set(knob('developmentMonths'), (i % 6) + 1));`);
await fresh(); out['開発 6 か月、範囲 36、取引の流れと履歴を出して: 36 か月の終わりからの Step Back'] = await go('growing-1', `await press('取引の流れ'); await press('履歴'); ${toEnd} return [Number(knob('history').max) + 1 + ' 件の記録', await ${back}];`);
await fresh(); out['開発 6 か月、比べて、範囲 36、「比べる」の欄を出して: 36 か月の終わりからの Step Back'] = await go('growing-1', `[...document.querySelectorAll('.values [role=group] button')].find((b) => b.textContent === '比べる').click(); await wait(); ${toEnd} return [Number(knob('history').max) + 1 + ' 件の記録', await ${back}];`);
}
console.log(JSON.stringify(out, null, 1)); console.log('例外', page.errors, '通信した先', [...page.sites]); await page.close();
// 見た値は、合っているかを、人が設計書の付録の値と比べて読む。終わりの番号は、例外と、ほかのサイトとの通信だけ
process.exitCode = page.errors.length === 0 && page.sites.size === 1 ? 0 : 1;
