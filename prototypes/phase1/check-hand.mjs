// 製品の画面を、本物のマウス・指・キーボードの入力で確かめ、描き替えの時間を測る（設計書 5.4・5.14・5.15、AD-21）。並びは check-screen.mjs で調べる
// 使い方: npm run build && npx vite preview --port 4531 --strictPort --host 127.0.0.1 を動かしておき、node prototypes/phase1/check-hand.mjs [hand | keys | time]。hand と keys は並べて動かせる。time は、ほかに何も動かさずに測る
import { launch } from './chrome.mjs';
const what = process.argv[2] ?? 'hand'; if (!['hand', 'keys', 'time'].includes(what)) throw new Error(`hand・keys・time のどれか: ${what}`);
const page = await launch(), out = {}; await page.size(1440, 900);
// 画面なしの Chrome は、窓が選ばれていない扱いで、フォーカスの知らせが出ない。選ばれていることにする
const inWindow = (enabled) => page.send('Emulation.setFocusEmulationEnabled', { enabled }); await inWindow(true);
const fresh = async () => { await page.open(process.env.URL_OF_PAGE ?? 'http://127.0.0.1:4531/'); await page.run(`(async () => {
  const wait = window.wait = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));
  window.knob = (k) => document.querySelector('[data-knob="' + k + '"]'); window.press = async (text) => { [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === text).click(); await wait(); };
  window.set = (e, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, String(v)); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  window.open_ = async (id) => { set(document.querySelector('header select'), id); await wait(); };
  window.focused = () => { const e = document.activeElement; return e.dataset.knob ?? e.getAttribute('aria-label') ?? (e === document.body ? 'BODY' : e.firstChild?.textContent ?? e.tagName); };
  window.heading = () => document.querySelector('.story h3').textContent;
  await wait(50);
})()`); };
const placeOf = (k) => page.run(`(() => { const e = knob('${k}'), r = e.getBoundingClientRect(), at = (e.value - e.min) / (e.max - e.min); return { x: r.left + 8 + (r.width - 16) * at, y: r.top + r.height / 2 }; })()`);
const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }), touch = (type, x, y) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const KEYS = { Tab: 9, ' ': 32, Enter: 13, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, key = async (name) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: name, code: name === ' ' ? 'Space' : name, windowsVirtualKeyCode: KEYS[name], ...(type === 'keyDown' && { ' ': { text: ' ' }, Enter: { text: '\r' } }[name]) }); };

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

// 取引の流れの行を、本物のマウスで押す（小さい図と、大きい図）。履歴の行は、字の無い所を押しても移る
const at = (q) => page.run(`(() => { const r = document.querySelector('${q}').getBoundingClientRect(); return { x: r.right - 12, y: r.top + r.height / 2 }; })()`), click = async (q) => { const { x, y } = await at(q); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await page.run('wait()'); return page.run('heading()'); };
const toShort = `await open_('growing-1'); while (!heading().endsWith('不足')) await press('Step ▶');`;
await fresh(); await page.run(`(async () => { ${toShort} })()`); out['マウスで、小さい図の行 → 不足まで進め直し、大きい図の行 → 履歴の 1 行目'] = [await click('.mini [data-part=row]'), await page.run(`(async () => { ${toShort} await press('取引の流れ'); await press('履歴'); return heading(); })()`), await click('.figure [data-part=row]:last-of-type'), await page.run(`(async () => { document.querySelector('.values .scroll-pane').scrollTop = 0; await wait(); })()`) ?? await click('.history tbody tr')];
// 履歴を出して進めても、送るのは欄の中だけで、ページは動かない。いまの行は、見えている
for (const [w, h] of [[1440, 900], [390, 844]]) { await page.size(w, h); await fresh(); out[`履歴を出して 60 件進める ${w}×${h}: ページの送り（前・後）、欄の送り、いまの行が見えるか`] = await page.run(`(async () => { await open_('flat-1'); await press('履歴'); document.querySelector('.values').scrollIntoView({ block: 'center' }); await wait(); const y = scrollY; for (let i = 0; i < 60; i += 1) await press('Step ▶'); const pane = document.querySelector('.values .scroll-pane'), [a, b] = [document.querySelector('.history [aria-current]'), pane].map((e) => e.getBoundingClientRect()); return [y, scrollY, Math.round(pane.scrollTop), a.top >= b.top && a.bottom <= b.bottom + 1]; })()`); }
await page.size(1440, 900);
}
if (what === 'keys') {
// キーボードだけで: 不足まで進め、足して続け、つまみを動かす
await fresh(); const order = []; for (let i = 0; i < 40; i += 1) { await key('Tab'); const now = await page.run('focused()'); if (now === 'BODY' || (i > 0 && now === order[0])) break; order.push(now); }
out['Tab の順'] = order.join(' → ');
const until = async (name) => { for (let i = 0; i < 60; i += 1) { if ((await page.run('focused()')) === name) return; await key('Tab'); } throw new Error(`Tab で着けない: ${name}`); };
await until('Step ▶'); for (let i = 0; i < 12; i += 1) await key(i % 2 ? ' ' : 'Enter'); const stopped = [await page.run('heading()'), await page.run('focused()')]; await until('12 を元手に足して続ける'); await key('Enter'); await page.run('wait()'); stopped.push(await page.run('heading()'), await page.run('focused()'));
await until('growth'); await key('ArrowRight'); stopped.push(await page.run(`knob('growth').value / 10000`)); out['キーボードで: Step を 12 回、足して続ける、伸びを右へ'] = stopped;

// 履歴: Tab で入るのは、いまの行だけ。上下の矢印と Home で選び、Enter で移る。移った後も、その行にいる
await fresh(); for (const name of ['履歴']) { await until(name); await key('Enter'); } await until('Step ▶'); for (let i = 0; i < 6; i += 1) await key('Enter'); const seen = [await page.run('heading()')]; await until(await page.run(`document.querySelector('.history [aria-current] button').getAttribute('aria-label')`)); seen.push(await page.run('focused()'));
for (const each of ['ArrowUp', 'ArrowUp', 'ArrowDown']) await key(each); seen.push(await page.run('focused()'), await page.run('heading()')); await key('Enter'); await page.run('wait()'); seen.push(await page.run('focused()'), await page.run('heading()')); await key('Home'); await key(' '); await page.run('wait()'); seen.push(await page.run('focused()'), await page.run('heading()'));
out['履歴をキーボードで: 6 件進む、いまの行へ、上・上・下、Enter、Home とスペース'] = seen;

// Run: 1 秒に 2 回、1 件ずつ。止まった所と、かかった時間
await fresh(); out['Run（1 件ずつ、1 秒に 2 回）が止まった所と秒（1 つ目はすぐ。残り 9 回で 4.5 秒のはず）'] = await page.run(`(async () => { [...document.querySelectorAll('[role=group] button')].find((b) => b.textContent === '2').click(); await wait(); const t = performance.now(); await press('▶ Run'); while (heading() !== '3 か月目・不足') await wait(10); return [heading(), Math.round(performance.now() - t) / 1000]; })()`);
}
if (what === 'time') {
// 描き替えの時間: 入力を 1 つ届けてから、React が画面を直し、並べ終わるまで。色を塗る時間は入らない。もう 1 つは、次に描き終わるまで
const TIME = `async (n, before, act) => { const all = [[], []]; for (let i = 0; i < n; i += 1) { await before(i); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); const old = document.querySelector('.stage svg').outerHTML, a = performance.now(); act(i); await null; document.body.getBoundingClientRect(); all[0].push(performance.now() - a); await new Promise((ok) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); })); all[1].push(performance.now() - a); if (old === document.querySelector('.stage svg').outerHTML) throw new Error('描き替わっていない ' + i); } return all.map((each) => { each.sort((a, b) => a - b); return [each[n >> 1], each[Math.floor(n * 0.95)], each[n - 1]].map((x) => Math.round(x * 10) / 10); }); }`;
for (const span of [6, 36]) {
  await fresh(); const start = `await open_('growing-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '${span}').click(); await wait();`;
  out[`範囲 ${span}: 伸びを 1 つ動かす（ミリ秒。並べ終わるまでと、描き終わるまでの、中央値・95%・最大）`] = await page.run(`(async () => { ${start} return (${TIME})(100, () => {}, (i) => set(knob('growth'), ((i * 7) % 50) * 10000)); })()`);
  await fresh(); out[`範囲 ${span}: 原価の割合を 1 つ動かす（伸びの上限も計算し直す）`] = await page.run(`(async () => { ${start} return (${TIME})(45, () => {}, (i) => set(knob('costRate'), 50 + ((i * 7 + 1) % 46))); })()`);
}
await fresh(); out['範囲 36: 36 か月の終わりからの Step Back'] = await page.run(`(async () => { await open_('flat-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); while (document.querySelector('[data-part=clock]').textContent !== '36 / 36 か月目' || !heading().includes('原価の支払い')) await press('Step ▶'); const last = knob('history').max; return (${TIME})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click()); })()`);
await fresh(); out['範囲 36、取引の流れと履歴を出して: 36 か月の終わりからの Step Back'] = await page.run(`(async () => { await open_('flat-1'); [...document.querySelectorAll('.figure [role=group] button')].find((b) => b.firstChild?.textContent === '36').click(); await press('取引の流れ'); await press('履歴'); while (document.querySelector('[data-part=clock]').textContent !== '36 / 36 か月目' || !heading().includes('原価の支払い')) await press('Step ▶'); const last = knob('history').max; return (${TIME})(100, async () => { set(knob('history'), last); await wait(); }, () => [...document.querySelectorAll('button')].find((b) => b.firstChild?.textContent === '◀ Step Back').click()); })()`);
}
console.log(JSON.stringify(out, null, 1)); console.log('例外', page.errors, '通信した先', [...page.sites]); await page.close();
